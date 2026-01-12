import React, { useState, useEffect } from 'react';
import firebase from 'firebase/compat/app';
import { InboxSidebar } from './InboxSidebar';
import { ChatWindow } from './ChatWindow';
import { Conversation } from '../../services/chatService';

interface InboxPageProps {
  user: firebase.User;
  onBack: () => void;
  onNavigateProfile: () => void;
  initialConversationId?: string | null; // <--- ADD THIS PROP
}

const InboxPage: React.FC<InboxPageProps> = ({ user, onBack, onNavigateProfile, initialConversationId }) => {
  // Initialize with the prop if provided
  const [activeId, setActiveId] = useState<string | null>(initialConversationId || null);
  const [activeConv, setActiveConv] = useState<Conversation | undefined>(undefined);
  
  // Optional: If you want to load the active conversation details to pass to ChatWindow
  // This is a quick fetch or a find from a list.
  useEffect(() => {
     if (activeId) {
         // In a real app, you might want to fetch this specific doc if not in the list
         // For now, we assume the sidebar handles the list, but we can fetch context here too
     }
  }, [activeId]);

  return (
    <div className="flex h-full bg-background overflow-hidden selection:bg-accent/30">
      <InboxSidebar 
        userId={user.uid} 
        activeId={activeId} 
        onSelect={(id) => setActiveId(id)} 
        onBack={onBack}
      />
      
      {/* On Mobile, you might hide this if sidebar is active */}
      <div className={`${!activeId ? 'hidden md:flex' : 'flex'} flex-1 h-full`}>
         <ChatWindow conversationId={activeId || ''} userId={user.uid} activeConversation={activeConv} />
      </div>
    </div>
  );
};

export default InboxPage;