import { useState, useEffect, useCallback, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import WelcomeScreen from './components/WelcomeScreen';
import InputBar from './components/InputBar';
import Login from './components/Login';
import Register from './components/Register';
import api from './services/api';
import './index.css';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Check initial auth state
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    
    if (token && savedUser) {
      setIsAuthenticated(true);
      setUser(JSON.parse(savedUser));
    }

    // Listen for forced logouts from the API interceptor
    const handleAuthChange = () => {
      if (!localStorage.getItem('token')) {
        setIsAuthenticated(false);
        setUser(null);
      }
    };

    window.addEventListener('auth-change', handleAuthChange);
    return () => window.removeEventListener('auth-change', handleAuthChange);
  }, []);

  const setAuth = (status, userData) => {
    setIsAuthenticated(status);
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setAuth(false, null);
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={
          isAuthenticated ? <Navigate to="/" /> : <Login setAuth={setAuth} />
        } />
        <Route path="/register" element={
          isAuthenticated ? <Navigate to="/" /> : <Register setAuth={setAuth} />
        } />
        <Route path="/*" element={
          isAuthenticated ? (
            <MainChatApp user={user} onLogout={handleLogout} />
          ) : (
            <Navigate to="/login" />
          )
        } />
      </Routes>
    </BrowserRouter>
  );
}

function MainChatApp({ user, onLogout }) {
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedModel, setSelectedModel] = useState('qwen3-vl:4b');
  const [availableModels, setAvailableModels] = useState(['qwen3-vl:4b', 'qwen2.5:3b', 'llama3.2:3b', 'gemma3:4b']);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    fetchConversations();
    fetchModels();
  }, []);

  const fetchConversations = async () => {
    try {
      const res = await api.get('/conversations');
      setConversations(res.data);
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    }
  };

  const fetchModels = async () => {
    try {
      const res = await api.get('/models');
      if (res.data.models && res.data.models.length > 0) {
        setAvailableModels(res.data.models.map(m => m.name));
      }
    } catch (err) {
      console.error('Failed to fetch models:', err);
    }
  };

  const handleModelChange = async (newModel) => {
    const prevModel = selectedModel;
    setSelectedModel(newModel);
    
    if (activeConversationId && messages.length > 0) {
      try {
        const res = await api.post('/conversations', { model: newModel });
        setActiveConversationId(res.data._id);
        setMessages([]);
        await fetchConversations();
      } catch (err) {
        console.error('Failed to create new chat:', err);
      }
    }

    try {
      await api.post('/models/unload', { model: prevModel });
    } catch (err) {
      console.error('Failed to unload model:', err);
    }
  };

  const loadConversation = async (id) => {
    if (activeConversationId && activeConversationId !== id && messages.length === 0) {
      try {
        await api.delete(`/conversations/${activeConversationId}`);
        await fetchConversations(); // Update sidebar to remove the empty chat
      } catch (e) {
        console.error('Failed to clean up empty conversation');
      }
    }

    try {
      const res = await api.get(`/conversations/${id}`);
      setActiveConversationId(id);
      setMessages(res.data.messages || []);
      setSelectedModel(res.data.model || 'qwen3-vl:4b');
    } catch (err) {
      console.error('Failed to load conversation:', err);
    }
  };

  const createNewChat = async () => {
    if (activeConversationId && messages.length === 0) {
      try {
        await api.delete(`/conversations/${activeConversationId}`);
      } catch (e) {
        console.error('Failed to clean up empty conversation');
      }
    }

    try {
      const res = await api.post('/conversations', { model: selectedModel });
      setActiveConversationId(res.data._id);
      setMessages([]);
      await fetchConversations();
    } catch (err) {
      console.error('Failed to create conversation:', err);
    }
  };

  const deleteConversation = async (id) => {
    try {
      await api.delete(`/conversations/${id}`);
      if (activeConversationId === id) {
        setActiveConversationId(null);
        setMessages([]);
      }
      await fetchConversations();
    } catch (err) {
      console.error('Failed to delete conversation:', err);
    }
  };

  const renameConversation = async (id, title) => {
    try {
      await api.put(`/conversations/${id}`, { title });
      await fetchConversations();
    } catch (err) {
      console.error('Failed to rename conversation:', err);
    }
  };

  const sendMessage = useCallback(async (text, images = []) => {
    if ((!text.trim() && images.length === 0) || isStreaming) return;

    let convId = activeConversationId;

    if (!convId) {
      try {
        const res = await api.post('/conversations', { model: selectedModel });
        convId = res.data._id;
        setActiveConversationId(convId);
        await fetchConversations();
      } catch (err) {
        console.error('Failed to create conversation:', err);
        return;
      }
    }

    const userMessage = { 
      role: 'user', 
      content: text, 
      images: images.length > 0 ? images : undefined,
      timestamp: new Date().toISOString() 
    };
    setMessages(prev => [...prev, userMessage]);

    const assistantMessage = { role: 'assistant', content: '', timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, assistantMessage]);
    setIsStreaming(true);

    try {
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      // Because SSE doesn't easily support setting Authorization headers natively using standard EventSource,
      // we use fetch with the token from localStorage
      const token = localStorage.getItem('token');
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          conversationId: convId, 
          message: text, 
          images: images.length > 0 ? images : undefined,
          model: selectedModel 
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        if (response.status === 401) {
           window.dispatchEvent(new Event('auth-change'));
           return;
        }
        throw new Error('Network response was not ok');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';
      let isDone = false;
      let hasFetchedUpdatedTitle = false;

      while (!isDone) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              
              if (data.error) {
                fullContent = `⚠️ ${data.error}`;
                setMessages(prev => {
                  const updated = [...prev];
                  updated[updated.length - 1] = { ...updated[updated.length - 1], content: fullContent };
                  return updated;
                });
                isDone = true;
                break;
              }
              
              if (data.titleUpdate) {
                fetchConversations();
              }
              
              if (data.content) {
                // Instantly fetch the new auto-generated title on the first word of the AI's response
                if (!hasFetchedUpdatedTitle) {
                  fetchConversations();
                  hasFetchedUpdatedTitle = true;
                }
                
                fullContent += data.content;
                setMessages(prev => {
                  const updated = [...prev];
                  updated[updated.length - 1] = { ...updated[updated.length - 1], content: fullContent };
                  return updated;
                });
              }
              
              if (data.done) {
                isDone = true;
                break;
              }
            } catch (e) {
              // Skip malformed JSON
            }
          }
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Streaming error:', err);
        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content: '⚠️ Failed to get response. Make sure the backend server and Ollama are running.'
          };
          return updated;
        });
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
      fetchConversations();
    }
  }, [activeConversationId, isStreaming, selectedModel]);

  const stopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  return (
    <div className="flex h-screen bg-[#000000] text-gray-100 overflow-hidden font-sans">
      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={loadConversation}
        onNewChat={createNewChat}
        onDeleteConversation={deleteConversation}
        onRenameConversation={renameConversation}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        user={user}
        onLogout={onLogout}
      />
      <main className={`flex-1 flex flex-col relative transition-all duration-300 ${sidebarOpen ? 'ml-0' : '-ml-0'}`}>
        <header className="flex items-center justify-between p-4 bg-transparent absolute top-0 w-full z-10">
          {!sidebarOpen && (
            <button className="text-gray-400 hover:text-white transition-colors" onClick={() => setSidebarOpen(true)}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6"/>
                <line x1="3" y1="12" x2="21" y2="12"/>
                <line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            </button>
          )}
          
          <div className="flex items-center gap-4 mx-auto md:mx-0 md:ml-auto bg-[#1a1a1a]/80 backdrop-blur-md rounded-full border border-gray-800 px-4 py-2">
            <span className="font-medium text-sm text-gray-300 hidden md:block">
              {conversations.find(c => c._id === activeConversationId)?.title || 'NexusAI'}
            </span>
          </div>
        </header>
        
        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="flex-1 overflow-y-auto">
            {activeConversationId ? (
              <ChatArea
                messages={messages}
                isStreaming={isStreaming}
              />
            ) : (
              <WelcomeScreen
                onSendMessage={(text) => sendMessage(text)}
              />
            )}
          </div>
          <div className="w-full bg-gradient-to-t from-[#000000] via-[#000000] to-transparent">
            <InputBar 
              onSendMessage={sendMessage} 
              isStreaming={isStreaming} 
              onStopStreaming={stopStreaming} 
              selectedModel={selectedModel}
              availableModels={availableModels}
              onModelChange={handleModelChange}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
