
import React, { useState } from 'react';
import firebase from 'firebase/compat/app';
import { 
  ChevronLeft, 
  Search, 
  SlidersHorizontal, 
  Send, 
  Plus, 
  Image as ImageIcon, 
  Info, 
  IndianRupee,
  ShieldCheck,
  CheckCircle2,
  MoreVertical,
  Bell
} from 'lucide-react';

type User = firebase.User;

interface InboxPageProps {
  user: User;
  onBack: () => void;
  onNavigateProfile: () => void;
}

interface Conversation {
  id: string;
  name: string;
  avatar: string;
  lastMessage: string;
  time: string;
  type: 'hosting' | 'travelling' | 'support';
  status?: 'Inquiry' | 'Trip Upcoming' | 'Past Guest';
  unread?: boolean;
  active?: boolean;
}

const CONVERSATIONS: Conversation[] = [
  {
    id: '1',
    name: 'Aditi Rao',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aditi',
    lastMessage: 'Is the WiFi fast enough for video calls?',
    time: '10:30 AM',
    type: 'hosting',
    status: 'Inquiry',
    active: true,
    unread: true
  },
  {
    id: '2',
    name: 'Suresh Patel',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Suresh',
    lastMessage: 'Your check-in is confirmed for Goa villa. See...',
    time: 'Yesterday',
    type: 'travelling',
    status: 'Trip Upcoming'
  },
  {
    id: '3',
    name: 'Airbnb Support',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Support',
    lastMessage: 'Update regarding your refund request #928...',
    time: 'Oct 24',
    type: 'support',
    unread: true
  },
  {
    id: '4',
    name: 'Vikram Singh',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Vikram',
    lastMessage: 'Thanks for the great stay! We loved the...',
    time: 'Oct 20',
    type: 'hosting',
    status: 'Past Guest'
  }
];

const InboxPage: React.FC<InboxPageProps> = ({ user, onBack, onNavigateProfile }) => {
  const [filter, setFilter] = useState<'all' | 'hosting' | 'travelling' | 'support'>('all');
  const [message, setMessage] = useState('');

  return (
    <div className="flex h-full bg-background overflow-hidden">
      {/* Sidebar */}
      <div className="w-full max-w-[380px] border-r border-white/5 flex flex-col bg-background z-10">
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

          <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar">
            {['All', 'Hosting', 'Travelling', 'Support'].map((tab) => (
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

          <div className="relative mb-4">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary/40" />
            <input 
              type="text" 
              placeholder="Search conversations" 
              className="w-full bg-surface/50 border border-white/5 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 transition-all text-text-primary placeholder:text-text-secondary/30"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar">
          {CONVERSATIONS.filter(c => filter === 'all' || c.type === filter).map((conv) => (
            <div 
              key={conv.id} 
              className={`px-6 py-5 flex items-start gap-4 cursor-pointer transition-all border-l-4 ${
                conv.active 
                ? 'bg-surface border-accent' 
                : 'border-transparent hover:bg-white/[0.02]'
              }`}
            >
              <div className="relative">
                <div className="w-14 h-14 rounded-full overflow-hidden bg-white/5 border border-white/10 shrink-0">
                  <img src={conv.avatar} alt={conv.name} className="w-full h-full object-cover" />
                </div>
                {conv.unread && <div className="absolute top-0 right-0 w-3.5 h-3.5 bg-accent rounded-full border-2 border-background"></div>}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center mb-1">
                  <h4 className={`font-bold truncate ${conv.unread ? 'text-text-primary' : 'text-text-secondary'}`}>
                    {conv.name}
                  </h4>
                  <span className="text-[10px] text-text-secondary opacity-60 font-medium">{conv.time}</span>
                </div>
                <p className={`text-xs truncate mb-2 ${conv.unread ? 'text-text-primary font-medium' : 'text-text-secondary opacity-60'}`}>
                  {conv.lastMessage}
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-black uppercase tracking-wider text-text-secondary bg-white/5 px-2 py-0.5 rounded border border-white/5">
                    {conv.type}
                  </span>
                  {conv.status && (
                    <span className={`text-[9px] font-black uppercase tracking-wider ${
                      conv.status === 'Inquiry' ? 'text-accent' : 'text-warning'
                    }`}>
                      {conv.status}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-[#161616] relative">
        {/* Chat Header */}
        <header className="px-8 py-5 border-b border-white/5 flex items-center justify-between bg-background/50 backdrop-blur-xl">
           <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full overflow-hidden border border-accent/30 p-0.5">
                <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Aditi" className="w-full h-full rounded-full bg-surface" alt="Aditi" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-black text-lg text-text-primary">Aditi Rao</h2>
                  <CheckCircle2 size={16} className="text-success fill-success/20" />
                </div>
                <p className="text-[11px] text-text-secondary font-medium flex items-center gap-1.5">
                   Hosting • Oct 12 – 14 • 2 Guests • <span className="text-text-primary">Cozy Flat in Bandra West</span>
                </p>
              </div>
           </div>

           <div className="flex items-center gap-4">
              <button className="flex items-center gap-2 bg-surface/80 border border-white/10 px-4 py-2.5 rounded-xl text-sm font-bold text-text-primary hover:bg-white/5 transition-all">
                <IndianRupee size={16} />
                Special Offer
              </button>
              <button className="p-2.5 hover:bg-white/5 rounded-full transition-colors text-text-secondary border border-white/10">
                <Info size={20} />
              </button>
           </div>
        </header>

        {/* Message Container */}
        <div className="flex-1 overflow-y-auto p-8 space-y-10 no-scrollbar">
           <div className="flex justify-center">
             <span className="px-4 py-1.5 bg-white/5 rounded-full text-[10px] font-black text-text-secondary/60 uppercase tracking-widest">Today</span>
           </div>

           <div className="flex justify-center">
             <div className="flex items-center gap-3 text-text-secondary/40 text-xs">
                <div className="w-4 h-4 rounded-full bg-accent/20 flex items-center justify-center">
                  <Plus size={10} className="text-accent" />
                </div>
                Inquiry for Oct 12 - 14, 2023.
             </div>
           </div>

           {/* Received Message */}
           <div className="flex gap-4 max-w-2xl">
              <div className="w-10 h-10 rounded-full bg-white/5 shrink-0 overflow-hidden border border-white/10 mt-1">
                <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Aditi" className="w-full h-full object-cover" alt="" />
              </div>
              <div className="space-y-2">
                <div className="bg-surface/80 p-5 rounded-[24px] rounded-tl-none border border-white/5 shadow-sm text-text-primary text-[15px] leading-relaxed">
                  Hi there! 👋 I'm planning a quick work trip to Mumbai next week. Your place looks absolutely stunning and perfect for my needs.
                </div>
                <div className="bg-surface/80 p-5 rounded-[24px] rounded-tl-none border border-white/5 shadow-sm text-text-primary text-[15px] leading-relaxed">
                  Just one quick question - since I'll be taking a few Zoom calls, is the WiFi stable and fast enough? I'd really appreciate a speed test if possible. Thanks!
                </div>
                <span className="text-[10px] text-text-secondary font-black ml-1 opacity-50 uppercase tracking-widest">10:30 AM</span>
              </div>
           </div>

           {/* Context Card (Right) */}
           <div className="flex justify-end">
              <div className="w-full max-w-[280px] bg-surface border border-white/10 rounded-[28px] overflow-hidden shadow-2xl group cursor-pointer transition-transform hover:scale-[1.02]">
                <div className="h-44 relative">
                   <img src="https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&q=80&w=600" className="w-full h-full object-cover" alt="" />
                   <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                   <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                      <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-background">
                        <MapPinIcon size={16} />
                      </div>
                   </div>
                </div>
                <div className="p-4">
                  <h4 className="font-bold text-sm text-text-primary mb-1">Cozy Flat in Bandra West</h4>
                  <p className="text-[10px] text-text-secondary">Near Pali Hill, Mumbai</p>
                </div>
              </div>
           </div>
        </div>

        {/* Input Area */}
        <div className="p-8 pt-0">
          <div className="flex items-center gap-3 mb-6 overflow-x-auto no-scrollbar pb-1">
            {['Yes, WiFi is 100mbps', 'Check-in time is flexible', 'Location guide', 'Special discount'].map(hint => (
              <button 
                key={hint}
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
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write a message..."
              className="w-full bg-surface border border-white/10 rounded-[32px] py-6 pl-28 pr-20 text-[15px] focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all text-text-primary placeholder:text-text-secondary/20 shadow-inner"
            />
            <button className="absolute right-3 top-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-[#f37c44] text-white flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-xl shadow-orange-500/20">
              <Send size={24} className="ml-1" />
            </button>
          </div>
          <p className="mt-4 text-[10px] text-text-secondary/30 text-center font-bold uppercase tracking-[0.2em]">
            Enter to send • Shift + Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
};

const MapPinIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);

export default InboxPage;
