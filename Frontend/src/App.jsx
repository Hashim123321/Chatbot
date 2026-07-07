import { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import WelcomeScreen from './components/WelcomeScreen';
import './App.css';

const API_BASE = '/api';

export default function App() {
  // State
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedModel, setSelectedModel] = useState('qwen3-vl:4b');
  const abortControllerRef = useRef(null);
  
  // Custom fixed model list as requested
  const CUSTOM_MODELS = ['qwen2.5:3b', 'qwen3-vl:4b', 'llama3.2:3b', 'gemma3:4b'];

  // Load conversations list on mount
  useEffect(() => {
    fetchConversations();
    fetchModels();
  }, []);

  const handleModelChange = async (newModel) => {
    const prevModel = selectedModel;
    setSelectedModel(newModel);
    
    // If the user changes the model mid-chat, start a new chat automatically
    if (activeConversationId && messages.length > 0) {
      try {
        const res = await fetch(`${API_BASE}/conversations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: newModel }),
        });
        const data = await res.json();
        setActiveConversationId(data.id);
        setMessages([]);
        await fetchConversations();
      } catch (err) {
        console.error('Failed to create new chat:', err);
      }
    }

    try {
      await fetch(`${API_BASE}/models/unload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: prevModel }),
      });
    } catch (err) {
      console.error('Failed to unload model:', err);
    }
  };

  const fetchConversations = async () => {
    try {
      const res = await fetch(`${API_BASE}/conversations`);
      const data = await res.json();
      setConversations(data);
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    }
  };

  const fetchModels = async () => {
    // We are now using a hardcoded list of vision/preferred models
    // as requested by the user.
  };

  const loadConversation = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/conversations/${id}`);
      const data = await res.json();
      setActiveConversationId(id);
      setMessages(data.messages || []);
      setSelectedModel(data.model || 'qwen3-vl:4b');
    } catch (err) {
      console.error('Failed to load conversation:', err);
    }
  };

  const createNewChat = async () => {
    try {
      const res = await fetch(`${API_BASE}/conversations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: selectedModel }),
      });
      const data = await res.json();
      setActiveConversationId(data.id);
      setMessages([]);
      await fetchConversations();
    } catch (err) {
      console.error('Failed to create conversation:', err);
    }
  };

  const deleteConversation = async (id) => {
    try {
      await fetch(`${API_BASE}/conversations/${id}`, { method: 'DELETE' });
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
      await fetch(`${API_BASE}/conversations/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      await fetchConversations();
    } catch (err) {
      console.error('Failed to rename conversation:', err);
    }
  };

  const sendMessage = useCallback(async (text, images = []) => {
    if (!text.trim() && images.length === 0 || isStreaming) return;

    let convId = activeConversationId;

    // Auto-create conversation if none active
    if (!convId) {
      try {
        const res = await fetch(`${API_BASE}/conversations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: selectedModel }),
        });
        const data = await res.json();
        convId = data.id;
        setActiveConversationId(convId);
        await fetchConversations();
      } catch (err) {
        console.error('Failed to create conversation:', err);
        return;
      }
    }

    // Add user message to UI
    const userMessage = { 
      role: 'user', 
      content: text, 
      images: images.length > 0 ? images : undefined,
      timestamp: new Date().toISOString() 
    };
    setMessages(prev => [...prev, userMessage]);

    // Add placeholder for assistant
    const assistantMessage = { role: 'assistant', content: '', timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, assistantMessage]);
    setIsStreaming(true);

    try {
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      const response = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          conversationId: convId, 
          message: text, 
          images: images.length > 0 ? images : undefined,
          model: selectedModel 
        }),
        signal: abortController.signal,
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';
      let isDone = false;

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
                // Refresh conversations to show new title
                fetchConversations();
              }
              
              if (data.content) {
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
      // Fetch conversations to get any asynchronously generated titles
      fetchConversations();
    }
  }, [activeConversationId, isStreaming, selectedModel]);

  const stopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const handleSelectSuggestion = (text) => {
    sendMessage(text);
  };

  return (
    <div className="app">
      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={loadConversation}
        onNewChat={createNewChat}
        onDeleteConversation={deleteConversation}
        onRenameConversation={renameConversation}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />
      <main className={`main-content ${sidebarOpen ? '' : 'sidebar-collapsed'}`}>
        <header className="main-header">
          {!sidebarOpen && (
            <button className="menu-btn" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="6" x2="21" y2="6"/>
                <line x1="3" y1="12" x2="21" y2="12"/>
                <line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            </button>
          )}
          
          <div className="header-model-selector">
            <span className="header-title">
              {conversations.find(c => c.id === activeConversationId)?.title || 'NexusAI'}
            </span>
            <select 
              className="model-dropdown"
              value={selectedModel}
              onChange={(e) => handleModelChange(e.target.value)}
            >
              {CUSTOM_MODELS.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
        </header>
        {activeConversationId ? (
          <ChatArea
            messages={messages}
            isStreaming={isStreaming}
            onSendMessage={sendMessage}
            onStopStreaming={stopStreaming}
          />
        ) : (
          <WelcomeScreen
            onSendMessage={handleSelectSuggestion}
          />
        )}
      </main>
    </div>
  );
}
