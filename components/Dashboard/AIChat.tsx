import React, { useState, useRef, useEffect } from 'react';
import { getGeminiResponse } from '../../services/geminiService';
import { X, Send, Sparkles, Loader2, Bot, User, Stars } from 'lucide-react';

interface Message {
  role: 'user' | 'ai';
  content: string;
}

interface AIChatProps {
  onClose: () => void;
}

const AIChat: React.FC<AIChatProps> = ({ onClose }) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'ai', content: "Greetings! I am your Ai BNB Concierge. How may I elevate your travel experience today?" }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsTyping(true);

    try {
      const response = await getGeminiResponse(userMessage);
      setMessages(prev => [...prev, { role: 'ai', content: response || "I apologize, but I encountered an error. How else can I help?" }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'ai', content: "My intelligence matrix is briefly offline. Please try again." }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-surface w-full max-w-lg h-[600px] max-h-[85vh] rounded-[32px] border border-white/10 flex flex-col shadow-[0_30px_100px_rgba(0,0,0,0.6)] overflow-hidden animate-in zoom-in-95 duration-300">
        
        {/* Header */}
        <div className="p-5 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center shadow-lg shadow-accent/20">
              <Sparkles size={20} className="text-background" />
            </div>
            <div>
              <h3 className="font-bold text-text-primary">Ai BNB Concierge</h3>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse"></div>
                <span className="text-[10px] text-text-secondary uppercase tracking-widest font-black">Intelligent Matrix Online</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-text-secondary hover:text-text-primary">
            <X size={20} />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 no-scrollbar" ref={scrollRef}>
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm ${msg.role === 'ai' ? 'bg-accent/20 text-accent' : 'bg-white/[0.05] text-text-secondary'}`}>
                {msg.role === 'ai' ? <Bot size={18} /> : <User size={18} />}
              </div>
              <div className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed ${msg.role === 'user' ? 'bg-accent text-background font-bold rounded-tr-none' : 'bg-white/[0.03] text-text-primary rounded-tl-none border border-white/5 shadow-inner'}`}>
                {msg.content}
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-accent/20 text-accent flex items-center justify-center shrink-0">
                <Bot size={18} />
              </div>
              <div className="bg-white/[0.03] p-4 rounded-2xl rounded-tl-none border border-white/5">
                <Loader2 className="animate-spin text-accent" size={18} />
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="p-5 bg-white/[0.02] border-t border-white/5">
          <form onSubmit={handleSend} className="relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Inquire about travel, stays, or amenities..."
              className="w-full bg-background border border-white/5 rounded-2xl py-4 pl-5 pr-14 text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 transition-all text-text-primary placeholder:text-text-secondary/30 shadow-inner"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="absolute right-2 top-2 p-2.5 rounded-xl bg-accent text-background disabled:opacity-50 disabled:bg-surface transition-all hover:scale-105 active:scale-95 shadow-lg shadow-accent/10"
            >
              <Send size={18} />
            </button>
          </form>
          <div className="mt-4 flex items-center justify-center gap-2">
            <span className="h-px w-8 bg-white/5"></span>
            <p className="text-[10px] text-text-secondary/40 uppercase tracking-[0.2em] font-black">
              Gemini Pro Intelligence
            </p>
            <span className="h-px w-8 bg-white/5"></span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIChat;