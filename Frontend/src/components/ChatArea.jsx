import React, { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import InputBar from './InputBar';
import './ChatArea.css';

export default function ChatArea({ messages, isStreaming, onSendMessage, onStopStreaming }) {
  const containerRef = useRef(null);
  const autoScrollEnabled = useRef(true);

  const handleScroll = () => {
    const el = containerRef.current;
    if (el) {
      const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      // Disable auto-scroll if user scrolled up more than 50px from bottom
      autoScrollEnabled.current = distanceFromBottom <= 50;
    }
  };

  // Auto-scroll to bottom when messages change, if not manually scrolled up
  useEffect(() => {
    if (autoScrollEnabled.current && containerRef.current) {
      // Use instant scroll instead of smooth, because smooth animation 
      // blocks user scrolling when triggered 20x a second during streaming
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages, isStreaming]);

  return (
    <div className="chat-area">
      <div 
        className="messages-container" 
        ref={containerRef} 
        onScroll={handleScroll}
      >
        <div className="messages-wrapper">
          {messages.map((msg, idx) => (
            <MessageBubble 
              key={idx} 
              message={msg} 
              isStreaming={isStreaming} 
              isLast={idx === messages.length - 1} 
            />
          ))}
        </div>
      </div>
      
      <div className="input-section">
        <InputBar 
          onSendMessage={onSendMessage} 
          isStreaming={isStreaming} 
          onStopStreaming={onStopStreaming} 
        />
      </div>
    </div>
  );
}
