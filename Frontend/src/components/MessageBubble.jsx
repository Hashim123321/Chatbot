import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import './MessageBubble.css';

export default function MessageBubble({ message, isStreaming, isLast }) {
  const isUser = message.role === 'user';
  
  // Custom renderer for code blocks
  const renderers = {
    code({ node, inline, className, children, ...props }) {
      const match = /language-(\w+)/.exec(className || '');
      
      const copyToClipboard = () => {
        navigator.clipboard.writeText(String(children).replace(/\n$/, ''));
        // Could add a toast notification here
      };

      return !inline && match ? (
        <div className="code-block-container">
          <div className="code-block-header">
            <span className="code-lang">{match[1]}</span>
            <button className="copy-btn" onClick={copyToClipboard} title="Copy code">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
              </svg>
              Copy
            </button>
          </div>
          <SyntaxHighlighter
            style={vscDarkPlus}
            language={match[1]}
            PreTag="div"
            customStyle={{ margin: 0, borderRadius: '0 0 8px 8px' }}
            {...props}
          >
            {String(children).replace(/\n$/, '')}
          </SyntaxHighlighter>
        </div>
      ) : (
        <code className={`inline-code ${className || ''}`} {...props}>
          {children}
        </code>
      );
    }
  };

  return (
    <div className={`message-wrapper ${isUser ? 'user' : 'assistant'}`}>

      <div className="message-content">
        {isUser ? (
          <div className="user-content-wrapper">
            {message.images && message.images.length > 0 && (
              <div className="message-images-container">
                {message.images.map((imgBase64, idx) => (
                  <img 
                    key={idx} 
                    src={`data:image/jpeg;base64,${imgBase64}`} 
                    alt="user upload" 
                    className="message-image"
                  />
                ))}
              </div>
            )}
            {message.content && <div className="user-text">{message.content}</div>}
          </div>
        ) : (
          <div className="assistant-content-wrapper">
            <div className="assistant-avatar">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="#ec4899" stroke="none">
                <path d="M12 3c-3.866 0-7 3.134-7 7 0 1.54.496 2.964 1.336 4.126C5.526 15.342 5 16.604 5 18c0 1.657 1.343 3 3 3 1.258 0 2.336-.77 2.8-1.874.39.048.79.074 1.2.074s.81-.026 1.2-.074C13.664 20.23 14.742 21 16 21c1.657 0 3-1.343 3-3 0-1.396-.526-2.658-1.336-3.874C18.504 12.964 19 11.54 19 10c0-3.866-3.134-7-7-7z" />
              </svg>
            </div>
            <div className="markdown-body">
              {message.content ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={renderers}>
                  {message.content}
                </ReactMarkdown>
              ) : (
                isStreaming && isLast && (
                  <div className="simple-loading">
                    Loading...
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
