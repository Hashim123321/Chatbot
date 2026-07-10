import React, { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import InputBar from './InputBar';

export default function ChatArea({ messages, isStreaming, onSendMessage, onStopStreaming }) {
  const containerRef = useRef(null);
  const autoScrollEnabled = useRef(true);

  const handleScroll = () => {
    const el = containerRef.current;
    if (el) {
      const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      autoScrollEnabled.current = distanceFromBottom <= 50;
    }
  };

  useEffect(() => {
    if (autoScrollEnabled.current && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages, isStreaming]);

  return (
    <div className="flex-1 flex flex-col h-full bg-transparent pt-16">
      <div 
        className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-800"
        ref={containerRef} 
        onScroll={handleScroll}
      >
        <div className="w-full max-w-3xl mx-auto flex flex-col pb-4">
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
    </div>
  );
}
