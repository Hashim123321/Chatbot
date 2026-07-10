import React, { useState } from 'react';
import { Plus, MessageSquare, Trash2, Edit2, Check, X, PanelLeftClose, LogOut, User as UserIcon } from 'lucide-react';

export default function Sidebar({ 
  conversations, 
  activeConversationId, 
  onSelectConversation, 
  onNewChat, 
  onDeleteConversation, 
  onRenameConversation,
  isOpen,
  onToggle,
  user,
  onLogout
}) {
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');

  const handleEditClick = (id, currentTitle) => {
    setEditingId(id);
    setEditTitle(currentTitle);
  };

  const handleEditSave = (id) => {
    if (editTitle.trim()) {
      onRenameConversation(id, editTitle.trim());
    }
    setEditingId(null);
  };

  const handleEditCancel = () => {
    setEditingId(null);
  };

  return (
    <div 
      className={`fixed md:relative z-20 h-full flex flex-col bg-[#09090b] border-r border-gray-800 transition-all duration-300 ease-in-out ${
        isOpen ? 'w-64 translate-x-0' : 'w-0 -translate-x-full overflow-hidden border-r-0'
      }`}
    >
      <div className="p-3 flex items-center justify-between">
        <button 
          onClick={onNewChat}
          className="flex-1 flex items-center gap-2 px-3 py-2 bg-[#1a1a1a] hover:bg-[#27272a] text-white rounded-lg transition-colors border border-gray-800"
        >
          <Plus className="w-4 h-4" />
          <span className="font-medium text-sm">New Chat</span>
        </button>
        <button 
          onClick={onToggle}
          className="ml-2 p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition-colors hidden md:block"
          title="Close sidebar"
        >
          <PanelLeftClose className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden p-2 scrollbar-thin scrollbar-thumb-gray-800">
        <div className="space-y-1">
          {conversations.length === 0 ? (
            <div className="text-gray-500 text-sm p-3 text-center">No chats yet</div>
          ) : (
            conversations.map(conv => (
              <div 
                key={conv._id} 
                className={`group relative flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                  activeConversationId === conv._id ? 'bg-[#27272a] text-white' : 'text-gray-400 hover:bg-[#1a1a1a] hover:text-gray-200'
                }`}
                onClick={() => {
                  if (editingId !== conv._id) {
                    onSelectConversation(conv._id);
                  }
                }}
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                
                {editingId === conv._id ? (
                  <div className="flex-1 flex items-center gap-1" onClick={e => e.stopPropagation()}>
                    <input 
                      type="text" 
                      className="flex-1 bg-black text-white px-2 py-1 rounded border border-blue-500 outline-none text-sm w-full"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleEditSave(conv._id);
                        if (e.key === 'Escape') handleEditCancel();
                      }}
                      autoFocus
                    />
                    <button onClick={() => handleEditSave(conv._id)} className="p-1 hover:text-green-400 text-gray-400">
                      <Check className="w-4 h-4" />
                    </button>
                    <button onClick={handleEditCancel} className="p-1 hover:text-red-400 text-gray-400">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="flex-1 truncate text-sm select-none">{conv.title}</span>
                    
                    {activeConversationId === conv._id && (
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          className="p-1 text-gray-400 hover:text-white transition-colors"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditClick(conv._id, conv.title);
                          }}
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          className="p-1 text-gray-400 hover:text-red-400 transition-colors"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteConversation(conv._id);
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {user && (
        <div className="p-4 border-t border-gray-800 bg-[#09090b]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center shrink-0">
                <UserIcon className="w-4 h-4 text-white" />
              </div>
              <div className="flex flex-col truncate">
                <span className="text-sm font-medium text-white truncate">{user.name}</span>
                <span className="text-xs text-gray-500 truncate">{user.email}</span>
              </div>
            </div>
            <button 
              onClick={onLogout}
              className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors shrink-0"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
