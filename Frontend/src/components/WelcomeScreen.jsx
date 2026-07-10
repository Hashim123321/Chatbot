import React from 'react';
import { Sparkles, PenTool, Lightbulb, Compass, Zap } from 'lucide-react';

export default function WelcomeScreen({ onSendMessage }) {
  const suggestions = [
    { icon: <Compass className="w-5 h-5 text-blue-400" />, text: "Plan a trip", prompt: "Can you help me plan a 5-day itinerary to Tokyo focusing on food and culture?" },
    { icon: <PenTool className="w-5 h-5 text-purple-400" />, text: "Write an email", prompt: "Write a professional email to my boss asking for a deadline extension on the Q3 project." },
    { icon: <Lightbulb className="w-5 h-5 text-green-400" />, text: "Brainstorm ideas", prompt: "Brainstorm 5 creative names for a new tech startup focused on AI productivity." },
    { icon: <Zap className="w-5 h-5 text-yellow-400" />, text: "Explain a concept", prompt: "Explain quantum computing to me like I am 5 years old." },
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-transparent">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center mb-6 shadow-lg shadow-purple-500/20">
        <Sparkles className="w-8 h-8 text-white" />
      </div>
      
      <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">
        Welcome to NexusAI
      </h1>
      <p className="text-gray-400 mb-12 max-w-md text-lg">
        Your personal, private AI assistant. Upload images, ask questions, or write code.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl w-full">
        {suggestions.map((item, idx) => (
          <button
            key={idx}
            onClick={() => onSendMessage(item.prompt)}
            className="flex items-center gap-4 p-4 rounded-xl border border-gray-800 bg-[#1A1A1A] hover:bg-[#222222] hover:border-gray-700 transition-all text-left group"
          >
            <div className="p-3 rounded-lg bg-black group-hover:scale-110 transition-transform">
              {item.icon}
            </div>
            <div>
              <div className="font-medium text-gray-200">{item.text}</div>
              <div className="text-sm text-gray-500 line-clamp-1">{item.prompt}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
