import React from 'react';
import InputBar from './InputBar';
import './WelcomeScreen.css';

export default function WelcomeScreen({ onSendMessage }) {
  const suggestions = [
    {
      text: "Explain quantum computing in simple terms",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18h6"></path><path d="M10 22h4"></path><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1.45.62 2.84 1.5 3.5.76.75 1.23 1.51 1.41 2.5"></path>
        </svg>
      )
    },
    {
      text: "Write a Python function to sort a list",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline>
        </svg>
      )
    },
    {
      text: "What are the best practices for React?",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"></path>
        </svg>
      )
    },
    {
      text: "Help me debug this error message",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="8" y="14" width="8" height="4" rx="2"></rect><path d="M12 2v4"></path><path d="M12 22v-4"></path><path d="M5 10H2"></path><path d="M22 10h-3"></path><path d="M19 14h3"></path><path d="M2 14h3"></path>
        </svg>
      )
    }
  ];

  return (
    <div className="welcome-screen">
      <div className="hero-section">
        <h1 className="hero-title">NexusAI</h1>
        <p className="hero-subtitle">Your Private AI Assistant</p>
        <p className="hero-tagline">Powered by Ollama — running locally on your machine</p>
        
        <div className="suggestions-grid">
          {suggestions.map((s, i) => (
            <div 
              key={i} 
              className="suggestion-card"
              onClick={() => onSendMessage(s.text)}
            >
              <div className="suggestion-icon">{s.icon}</div>
              <div className="suggestion-text">{s.text}</div>
            </div>
          ))}
        </div>
      </div>
      
      <div className="welcome-input-section">
        <InputBar 
          onSendMessage={onSendMessage} 
          isStreaming={false} 
          onStopStreaming={() => {}} 
        />
      </div>
    </div>
  );
}
