import React, { useState, useEffect } from 'react';
import { ChevronLeft, SlidersHorizontal, Search, Loader2 } from 'lucide-react';
import { Conversation, chatService } from '../../services/chatService';

interface InboxSidebarProps {
  userId: string;
  activeId: string | null;
  onSelect: (id: string) => void;
  onBack: () => void;
}

export const InboxSidebar: React.FC<InboxSidebarProps> = ({ userId, activeId, onSelect, onBack }) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [filter, setFilter] = useState<'all' | 'inquiry' | 'booked'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Real-time listener
    const unsubscribe = chatService.subscribeToInbox(userId, (data) => {
      setConversations(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [userId]);

  const filtered = conversations.filter(c => filter === 'all' || c.context.status === filter);

  return (
    <div className="w-full md:w-[380px] h-full border-r border-white/5 flex flex-col bg-background z-10">
      {/* Header */}
      <div className="p-6 pb-2">
        <div className="flex items-center justify-between mb-8">
           <div className="flex items-center gap-3">
             <button onClick={onBack} className="p-2 -ml-2 hover:bg-white/5 rounded-full transition-colors text-text-secondary">
               <ChevronLeft size={24} />
             </button>
             <h1 className="text-2xl font-black text-text-primary tracking-tight">Inbox</h1>
           </div>
           <button className="p-2 hover:bg-white/5 rounded-full transition-colors text-text-primary border border-white/10">
             <SlidersHorizontal size={20} />
           </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar">
          {['All', 'Inquiry', 'Booked'].map((tab) => (
            <button 
              key={tab}
              onClick={() => setFilter(tab.toLowerCase() as any)}
              className={`px-5 py-2.5 rounded-full text-[13px] font-bold transition-all whitespace-nowrap ${
                filter === tab.toLowerCase() 
                ? 'bg-accent text-background' 
                : 'bg-surface border border-white/10 text-text-secondary hover:border-white/20'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary/40" />
          <input 
            type="text" 
            placeholder="Search messages" 
            className="w-full bg-surface/50 border border-white/5 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 transition-all text-text-primary placeholder:text-text-secondary/30"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto no-scrollbar">
        {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-accent" /></div>
        ) : (
            filtered.map((conv) => {
                // Determine other participant (Host or Guest)
                const isMeHost = conv.metadata.hostId === userId;
                // You would typically fetch the OTHER user's name/avatar here. 
                // For MVP, we use data stored in conversation or placeholders.
                const title = isMeHost ? "Guest" : "Host"; 
                
                return (
                    <div 
                      key={conv.id} 
                      onClick={() => onSelect(conv.id)}
                      className={`px-6 py-5 flex items-start gap-4 cursor-pointer transition-all border-l-4 ${
                        activeId === conv.id 
                        ? 'bg-surface border-accent' 
                        : 'border-transparent hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="relative">
                        <div className="w-14 h-14 rounded-full overflow-hidden bg-white/5 border border-white/10 shrink-0">
                          {/* Placeholder Avatar until we link User Profiles */}
                          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${conv.id}`} alt="" className="w-full h-full object-cover" />
                        </div>
                        {conv.lastMessage.unread && conv.lastMessage.senderId !== userId && (
                            <div className="absolute top-0 right-0 w-3.5 h-3.5 bg-accent rounded-full border-2 border-background"></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center mb-1">
                          <h4 className={`font-bold truncate ${conv.lastMessage.unread ? 'text-text-primary' : 'text-text-secondary'}`}>
                             {conv.context.propertyTitle || "New Inquiry"}
                          </h4>
                          <span className="text-[10px] text-text-secondary opacity-60 font-medium">
                            {conv.lastMessage.timestamp?.toDate().toLocaleDateString()}
                          </span>
                        </div>
                        <p className={`text-xs truncate mb-2 ${conv.lastMessage.unread ? 'text-text-primary font-medium' : 'text-text-secondary opacity-60'}`}>
                          {conv.lastMessage.senderId === userId ? 'You: ' : ''}{conv.lastMessage.content}
                        </p>
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-black uppercase tracking-wider text-text-secondary bg-white/5 px-2 py-0.5 rounded border border-white/5">
                            {conv.context.status}
                          </span>
                        </div>
                      </div>
                    </div>
                );
            })
        )}
      </div>
    </div>
  );
};