import React, { useState, useRef, useEffect } from 'react';
import { Paperclip, Send, Square, X, ChevronDown, Sparkles } from 'lucide-react';

export default function InputBar({ onSendMessage, isStreaming, onStopStreaming, selectedModel, availableModels, onModelChange }) {
  const [text, setText] = useState('');
  const [images, setImages] = useState([]);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = Math.min(el.scrollHeight, 200) + 'px';
    }
  }, [text]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result.split(',')[1];
        setImages(prev => [...prev, { url: reader.result, base64: base64String }]);
      };
      reader.readAsDataURL(file);
    });
    
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    const files = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        files.push(items[i].getAsFile());
      }
    }

    if (files.length > 0) {
      files.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64String = reader.result.split(',')[1];
          setImages(prev => [...prev, { url: reader.result, base64: base64String }]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    if ((text.trim() || images.length > 0) && !isStreaming) {
      onSendMessage(text, images.map(img => img.base64));
      setText('');
      setImages([]);
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="w-full max-w-3xl mx-auto px-4 pb-6 pt-2">
      {/* Removed overflow-hidden here to allow the dropdown menu to pop out without being clipped */}
      <div className="relative flex flex-col bg-[#1A1A1A] border border-gray-700/60 rounded-2xl shadow-2xl transition-all focus-within:border-gray-500/80 focus-within:bg-[#1E1E1E]">
        
        {/* Uploaded Images */}
        {images.length > 0 && (
          <div className="flex gap-2 overflow-x-auto p-3 pb-1">
            {images.map((img, idx) => (
              <div key={idx} className="relative group shrink-0">
                <img src={img.url} alt="upload" className="w-16 h-16 object-cover rounded-xl border border-gray-600" />
                <button 
                  className="absolute -top-2 -right-2 bg-gray-800 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 shadow-md z-10"
                  onClick={() => removeImage(idx)}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        
        {/* Input Area */}
        <div className="flex items-end p-2 gap-2">
          
          {/* Custom Premium Dropdown (Moved next to paperclip) */}
          <div className="relative mb-0.5" ref={dropdownRef}>
            <button 
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-1.5 px-3 py-2.5 bg-black/40 hover:bg-black/60 border border-gray-700/50 rounded-xl text-sm font-medium text-gray-300 hover:text-white transition-all shadow-sm"
              title="Select AI Model"
            >
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span className="max-w-[100px] truncate">{selectedModel}</span>
              <ChevronDown className={`w-3 h-3 text-gray-500 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isDropdownOpen && (
              <div className="absolute bottom-[calc(100%+8px)] left-0 w-56 bg-[#1A1A1A] border border-gray-700 rounded-xl shadow-2xl z-[100] py-1">
                <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Available Models</div>
                <div className="max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-600">
                  {availableModels?.map(m => (
                    <button
                      key={m}
                      onClick={() => {
                        onModelChange(m);
                        setIsDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2.5 text-sm flex items-center justify-between transition-colors ${selectedModel === m ? 'bg-purple-500/10 text-purple-400' : 'text-gray-300 hover:bg-gray-800 hover:text-white'}`}
                    >
                      <span className="truncate pr-2">{m}</span>
                      {selectedModel === m && <div className="w-1.5 h-1.5 rounded-full bg-purple-400 shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button 
            className="p-2.5 mb-0.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-colors disabled:opacity-50"
            onClick={() => fileInputRef.current?.click()}
            disabled={isStreaming}
            title="Attach Image"
          >
            <Paperclip className="w-5 h-5" />
          </button>
          
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            multiple 
            className="hidden" 
          />
          
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder="Message NexusAI..."
            rows={1}
            disabled={isStreaming}
            className="flex-1 max-h-48 min-h-[44px] bg-transparent text-white resize-none outline-none py-3 px-1 placeholder-gray-500 scrollbar-thin scrollbar-thumb-gray-600 leading-relaxed"
          />
          
          {isStreaming ? (
            <button 
              className="p-2.5 mb-0.5 bg-gray-100 text-black rounded-xl hover:bg-gray-300 transition-colors shadow-md"
              onClick={onStopStreaming}
            >
              <Square className="w-5 h-5 fill-current" />
            </button>
          ) : (
            <button 
              className="p-2.5 mb-0.5 bg-white text-black rounded-xl hover:bg-gray-200 transition-colors disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed shadow-md"
              onClick={handleSubmit}
              disabled={!text.trim() && images.length === 0}
            >
              <Send className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
      <div className="text-center mt-3 text-xs text-gray-500">
        NexusAI can make mistakes. Consider verifying important information.
      </div>
    </div>
  );
}
