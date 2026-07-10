import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import remarkGfm from 'remark-gfm';
import { Sparkles, Loader2 } from 'lucide-react';

export default function MessageBubble({ message, isStreaming, isLast }) {
  const isUser = message.role === 'user';

  return (
    <div className={`w-full py-4 px-4 md:px-0 flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      {isUser ? (
        <div className="max-w-[80%] md:max-w-2xl bg-[#2A2A2A] text-gray-100 rounded-3xl px-5 py-3 shadow-md break-words">
          {message.images && message.images.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {message.images.map((imgBase64, idx) => (
                <img 
                  key={idx}
                  src={`data:image/png;base64,${imgBase64}`}
                  alt="upload"
                  className="max-w-full sm:max-w-xs max-h-64 object-contain rounded-xl border border-gray-600"
                />
              ))}
            </div>
          )}
          <div className="whitespace-pre-wrap leading-relaxed">{message.content}</div>
        </div>
      ) : (
        <div className="max-w-[100%] md:max-w-3xl w-full">
          <div className="prose prose-invert max-w-none text-gray-200 leading-relaxed break-words">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({node, inline, className, children, ...props}) {
                  const match = /language-(\w+)/.exec(className || '')
                  return !inline && match ? (
                    <div className="rounded-xl overflow-hidden my-4 border border-gray-700 shadow-sm">
                      <div className="bg-[#1A1A1A] px-4 py-2 text-xs text-gray-400 border-b border-gray-700 flex justify-between items-center font-mono">
                        <span>{match[1]}</span>
                      </div>
                      <SyntaxHighlighter
                        children={String(children).replace(/\n$/, '')}
                        style={vscDarkPlus}
                        language={match[1]}
                        PreTag="div"
                        customStyle={{ margin: 0, padding: '1rem', background: '#0D0D0D', fontSize: '0.875rem' }}
                        {...props}
                      />
                    </div>
                  ) : (
                    <code className="bg-[#2A2A2A] px-1.5 py-0.5 rounded-md text-sm text-purple-300 font-mono" {...props}>
                      {children}
                    </code>
                  )
                }
              }}
            >
              {message.content}
            </ReactMarkdown>
            
            {isLast && isStreaming && (
              <div className="flex items-center gap-2 text-gray-500 mt-3">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-xs font-medium">Generating...</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
