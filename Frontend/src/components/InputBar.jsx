import React, { useState, useRef, useEffect } from 'react';
import './InputBar.css';

export default function InputBar({ onSendMessage, isStreaming, onStopStreaming }) {
  const [text, setText] = useState('');
  const [images, setImages] = useState([]);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  // Auto-resize textarea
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
        // Get the base64 string without the data:image prefix
        const base64String = reader.result.split(',')[1];
        setImages(prev => [...prev, { url: reader.result, base64: base64String }]);
      };
      reader.readAsDataURL(file);
    });
    
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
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
      // Don't prevent default completely, just handle the files.
      // If we prevent default, pasting text at the same time might be blocked.
      // Actually, standard behavior is to allow text to paste natively, but we handle the file.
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
      // Pass text and the array of base64 strings
      onSendMessage(text, images.map(img => img.base64));
      setText('');
      setImages([]);
      // Reset height
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  return (
    <div className="input-container">
      <div className="input-wrapper">
        {images.length > 0 && (
          <div className="image-preview-container">
            {images.map((img, idx) => (
              <div key={idx} className="image-preview-item">
                <img src={img.url} alt="upload preview" />
                <button className="remove-image-btn" onClick={() => removeImage(idx)} title="Remove image">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
        
        <div className="input-row">
          <button 
            className="attach-btn" 
            onClick={() => fileInputRef.current?.click()}
            disabled={isStreaming}
            title="Attach image"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            multiple 
            style={{ display: 'none' }} 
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
          />
          
          {isStreaming ? (
            <button 
              className="action-btn stop-btn" 
              onClick={onStopStreaming}
              title="Stop generating"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="6" width="12" height="12" rx="2"></rect>
              </svg>
            </button>
          ) : (
            <button 
              className="action-btn send-btn" 
              onClick={handleSubmit}
              disabled={!text.trim() && images.length === 0}
              title="Send message"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="19" x2="12" y2="5"></line>
                <polyline points="5 12 12 5 19 12"></polyline>
              </svg>
            </button>
          )}
        </div>
      </div>
      <div className="input-disclaimer">
        NexusAI can make mistakes. Consider verifying important information.
      </div>
    </div>
  );
}
