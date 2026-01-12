
import React, { useState, useEffect } from 'react';
import firebase from 'firebase/compat/app';
import { auth } from './firebase';
import { ensureUserProfile, getUserProfile, UserProfile } from './services/userService';
import AuthContainer from './components/Auth/AuthContainer';
import GuestExplorePage from './components/Dashboard/GuestExplorePage';
import HostDashboard from './components/Dashboard/HostDashboard';
import InboxPage from './components/Inbox/InboxPage';
import PropertyDetailsPage from './components/Property/PropertyDetailsPage';
import UnifiedProfilePage from './components/Profile/UnifiedProfilePage';
import { Loader2 } from 'lucide-react';

type Page = 'explore' | 'profile' | 'inbox' | 'details' | 'host-dashboard';
type ViewMode = 'guest' | 'host';

const App: React.FC = () => {
  const [user, setUser] = useState<firebase.User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('guest');
  const [currentPage, setCurrentPage] = useState<Page>('explore');
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      if (currentUser) {
        try {
          // Ensure profile exists
          await ensureUserProfile(currentUser);
          // Fetch the full profile data
          const profile = await getUserProfile(currentUser.uid);
          setUserProfile(profile);
        } catch (err) {
          console.error("User Profile initialization failed:", err);
        }
      } else {
        setUserProfile(null);
      }
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Effect to re-sync profile data when returning to main pages or switching modes
  useEffect(() => {
    if (user && (currentPage === 'explore' || currentPage === 'host-dashboard')) {
      getUserProfile(user.uid).then(setUserProfile);
    }
  }, [currentPage, user]);

  const handleSwitchMode = (mode: ViewMode) => {
    setViewMode(mode);
    if (mode === 'host') {
      setCurrentPage('host-dashboard');
    } else {
      setCurrentPage('explore');
    }
  };

  const navigateTo = (page: Page, params?: any) => {
    if (params?.propertyId) setSelectedPropertyId(params.propertyId);
    if (params?.uid) setSelectedUid(params.uid);
    // Capture the conversation ID if passed
    if (params?.conversationId) setSelectedConversationId(params.conversationId);
    
    setCurrentPage(page);
    window.scrollTo(0, 0);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-10 h-10 text-accent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-text-primary selection:bg-accent/20">
      {!user ? (
        <AuthContainer />
      ) : (
        <>
          {viewMode === 'guest' ? (
            <>
              {currentPage === 'explore' && (
                <GuestExplorePage 
                  user={user} 
                  userProfile={userProfile}
                  onNavigateProfile={() => navigateTo('profile', { uid: user.uid })} 
                  onNavigateInbox={() => navigateTo('inbox')}
                  onSelectProperty={(id) => navigateTo('details', { propertyId: id })}
                  onSwitchToHost={() => handleSwitchMode('host')}
                />
              )}
              {currentPage === 'profile' && selectedUid && (
                <UnifiedProfilePage 
                  user={user} 
                  targetUid={selectedUid}
                  onBack={() => navigateTo('explore')} 
                  onNavigateInbox={() => navigateTo('inbox')}
                  onSelectProperty={(id) => navigateTo('details', { propertyId: id })}
                  onSwitchToHost={() => handleSwitchMode('host')}
                />
              )}
              {currentPage === 'inbox' && (
                <div className="h-screen">
                  <InboxPage 
                    user={user} 
                    onBack={() => navigateTo('explore')}
                    onNavigateProfile={() => navigateTo('profile', { uid: user.uid })}
                    initialConversationId={selectedConversationId} // <--- PASS IT HERE
                  />
                </div>
              )}
              {currentPage === 'details' && selectedPropertyId && (
                <PropertyDetailsPage 
                  user={user}
                  propertyId={selectedPropertyId}
                  onBack={() => navigateTo('explore')}
                  // Allow it to pass a conversationId
                  onNavigateInbox={(convId) => navigateTo('inbox', { conversationId: convId })} 
                  onViewHostProfile={(uid) => navigateTo('profile', { uid })}
                />
              )}
            </>
          ) : (
            <>
              {currentPage === 'host-dashboard' && (
                <HostDashboard 
                  user={user} 
                  userProfile={userProfile}
                  onSwitchToGuest={() => handleSwitchMode('guest')}
                  onNavigateInbox={() => navigateTo('inbox')}
                  onNavigateProfile={() => navigateTo('profile', { uid: user.uid })}
                />
              )}
              {currentPage === 'profile' && selectedUid && (
                <UnifiedProfilePage 
                  user={user} 
                  targetUid={selectedUid}
                  onBack={() => navigateTo('host-dashboard')} 
                  onNavigateInbox={() => navigateTo('inbox')}
                  onSelectProperty={(id) => navigateTo('details', { propertyId: id })}
                  onSwitchToHost={() => handleSwitchMode('host')}
                />
              )}
              {currentPage === 'inbox' && (
                <div className="h-screen">
                  <InboxPage 
                    user={user} 
                    onBack={() => navigateTo('host-dashboard')}
                    onNavigateProfile={() => navigateTo('profile', { uid: user.uid })}
                  />
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};

export default App;
