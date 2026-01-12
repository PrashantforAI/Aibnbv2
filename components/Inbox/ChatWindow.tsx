import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle2, IndianRupee, Info, Plus, ImageIcon, Send, MapPin, Loader2 } from 'lucide-react';
import { chatService, Message, Conversation } from '../../services/chatService';

interface ChatWindowProps {
  conversationId: string;
  userId: string;
  activeConversation?: Conversation; // Pass full object for context
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ conversationId, userId, activeConversation }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!conversationId) return;
    const unsubscribe = chatService.subscribeToMessages(conversationId, (msgs) => {
        setMessages(msgs);
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    });
    return () => unsubscribe();
  }, [conversationId]);

  const handleSend = async () => {
    if (!inputText.trim()) return;
    setSending(true);
    try {
        await chatService.sendMessage(conversationId, userId, inputText);
        setInputText('');
    } catch (error: any) {
        alert(error.message); // Triggered by the "Safety Block"
    } finally {
        setSending(false);
    }
  };

  if (!conversationId) {
    return (
        <div className="flex-1 flex flex-col items-center justify-center bg-[#161616] text-text-secondary opacity-40">
            <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-4">
                <Send size={32} />
            </div>
            <p className="font-bold uppercase tracking-widest text-xs">Select a conversation</p>
        </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#161616] relative h-full">
        {/* Header */}
        <header className="px-8 py-5 border-b border-white/5 flex items-center justify-between bg-background/50 backdrop-blur-xl z-20">
           <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full overflow-hidden border border-accent/30 p-0.5">
                 {/* Placeholder for User Avatar */}
                 <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${conversationId}`} className="w-full h-full rounded-full bg-surface" alt="User" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-black text-lg text-text-primary">
                    {/* In real app, fetch name from userId */}
                    User
                  </h2>
                  <CheckCircle2 size={16} className="text-accent fill-accent/20" />
                </div>
                <p className="text-[11px] text-text-secondary font-medium flex items-center gap-1.5">
                   {activeConversation?.context.status} • {activeConversation?.context.propertyTitle}
                </p>
              </div>
           </div>

           <div className="flex items-center gap-4">
              <button className="flex items-center gap-2 bg-surface/80 border border-white/10 px-4 py-2.5 rounded-xl text-sm font-bold text-text-primary hover:bg-white/5 transition-all">
                <IndianRupee size={16} />
                Offer
              </button>
              <button className="p-2.5 hover:bg-white/5 rounded-full transition-colors text-text-secondary border border-white/10">
                <Info size={20} />
              </button>
           </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-8 space-y-6 no-scrollbar">
           {/* Context Card (Property) */}
           {activeConversation && (
               <div className="flex justify-center mb-8">
                  <div className="bg-surface border border-white/10 rounded-[28px] overflow-hidden shadow-2xl p-4 flex gap-4 max-w-md w-full">
                    <div className="w-20 h-20 rounded-2xl bg-white/5 overflow-hidden shrink-0">
                        {activeConversation.context.propertyImage && <img src={activeConversation.context.propertyImage} className="w-full h-full object-cover" alt="" />}
                    </div>
                    <div>
                        <h4 className="font-bold text-sm text-text-primary mb-1">{activeConversation.context.propertyTitle}</h4>
                        <div className="flex items-center gap-1 text-[10px] text-text-secondary mb-2">
                            <MapPin size={12} />
                            <span>Location Name</span>
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-accent bg-accent/10 px-2 py-1 rounded">Inquiry Context</span>
                    </div>
                  </div>
               </div>
           )}

           {messages.map((msg) => {
               const isMe = msg.senderId === userId;
               return (
                   <div key={msg.id} className={`flex gap-4 max-w-2xl ${isMe ? 'ml-auto flex-row-reverse' : ''}`}>
                      <div className="w-10 h-10 rounded-full bg-white/5 shrink-0 overflow-hidden border border-white/10 mt-1">
                         <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${msg.senderId}`} className="w-full h-full object-cover" alt="" />
                      </div>
                      <div className={`space-y-1 ${isMe ? 'items-end flex flex-col' : ''}`}>
                        <div className={`p-5 rounded-[24px] border shadow-sm text-[15px] leading-relaxed max-w-lg ${
                            isMe 
                            ? 'bg-accent text-background rounded-tr-none border-accent' 
                            : 'bg-surface/80 text-text-primary rounded-tl-none border-white/5'
                        }`}>
                          {msg.content}
                        </div>
                        <span className="text-[10px] text-text-secondary font-black opacity-50 uppercase tracking-widest mx-1">
                            {msg.timestamp?.toDate().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </span>
                      </div>
                   </div>
               );
           })}
           <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-8 pt-0">
          <div className="flex items-center gap-3 mb-6 overflow-x-auto no-scrollbar pb-1">
            {['Is the date flexible?', 'Special discount available?', 'Check-in details'].map(hint => (
              <button 
                key={hint}
                onClick={() => setInputText(hint)}
                className="px-4 py-2.5 bg-surface border border-white/10 rounded-full text-[13px] font-bold text-text-secondary hover:text-text-primary hover:border-accent/40 transition-all whitespace-nowrap"
              >
                {hint}
              </button>
            ))}
          </div>

          <div className="relative group">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-3">
              <button className="p-2 hover:bg-white/5 rounded-full transition-colors text-text-secondary">
                <Plus size={20} />
              </button>
              <button className="p-2 hover:bg-white/5 rounded-full transition-colors text-text-secondary">
                <ImageIcon size={20} />
              </button>
            </div>
            <input 
              type="text" 
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Write a message..."
              className="w-full bg-surface border border-white/10 rounded-[32px] py-6 pl-28 pr-20 text-[15px] focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all text-text-primary placeholder:text-text-secondary/20 shadow-inner"
            />
            <button 
                onClick={handleSend}
                disabled={sending}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-accent text-background flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-xl shadow-accent/20 disabled:opacity-50"
            >
              {sending ? <Loader2 size={24} className="animate-spin" /> : <Send size={24} className="ml-1" />}
            </button>
          </div>
        </div>
    </div>
  );
};