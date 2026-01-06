
import React, { useState, useEffect, useRef } from 'react';
import firebase from 'firebase/compat/app';
import { 
  LayoutDashboard, 
  Home, 
  Calendar, 
  Mail, 
  CreditCard, 
  User as UserIcon, 
  Settings, 
  LogOut, 
  TrendingUp, 
  Users, 
  Star, 
  Sparkles,
  Search,
  Plus,
  ArrowUpRight,
  MoreHorizontal,
  Bell,
  ChevronRight,
  IndianRupee,
  Clock,
  Menu,
  ShieldCheck,
  Loader2
} from 'lucide-react';
import { auth } from '../../firebase';
import { getPropertiesByHost, Property } from '../../services/propertyService';
import { UserProfile } from '../../services/userService';
import InboxPage from '../Inbox/InboxPage';
import ListingWizard from './ListingWizard';
import AvailabilityCalendar from './AvailabilityCalendar';

type HostTab = 'overview' | 'listings' | 'calendar' | 'bookings' | 'inbox' | 'payments' | 'settings';

interface HostDashboardProps {
  user: firebase.User;
  userProfile?: UserProfile | null;
  onSwitchToGuest: () => void;
  onNavigateInbox: () => void;
  onNavigateProfile: () => void;
}

const HeaderAvatar = ({ src, alt }: { src: string; alt: string }) => {
  const [isLoading, setIsLoading] = useState(true);
  return (
    <div className="w-9 h-9 rounded-full bg-accent/20 border-2 border-accent/20 overflow-hidden shrink-0 shadow-inner relative">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-surface/50 z-10">
          <Loader2 className="w-3 h-3 text-accent animate-spin" />
        </div>
      )}
      <img 
        src={src} 
        alt={alt} 
        onLoad={() => setIsLoading(false)}
        className={`w-full h-full object-cover transition-opacity duration-300 ${isLoading ? 'opacity-0' : 'opacity-100'}`} 
      />
    </div>
  );
};

const LogoIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    className={className} 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="1.5" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    <path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V11z" />
    <path d="M12 17.5c-1.8 0-3.2-1.4-3.2-3.2 0-2.5 3.2-6.3 3.2-6.3s3.2 3.8 3.2 6.3c0 1.8-1.4 3.2-3.2 3.2z" />
    <circle cx="12" cy="14.3" r="0.6" fill="currentColor" />
  </svg>
);

const HostDashboard: React.FC<HostDashboardProps> = ({ user, userProfile, onSwitchToGuest, onNavigateInbox, onNavigateProfile }) => {
  const [activeTab, setActiveTab] = useState<HostTab>('overview');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isListingWizardOpen, setIsListingWizardOpen] = useState(false);
  const [propertyToEdit, setPropertyToEdit] = useState<Property | undefined>(undefined);
  const [myProperties, setMyProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [calendarTargetId, setCalendarTargetId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadHostData();
  }, [user.uid]);

  const loadHostData = async () => {
    setLoading(true);
    try {
      const hostProps = await getPropertiesByHost(user.uid);
      setMyProperties(hostProps);
    } catch (err) {
      console.error("Error loading host data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await auth.signOut();
    } catch (err) {
      console.error("Logout failed", err);
    }
  };

  const openWizardForCreate = () => {
    setPropertyToEdit(undefined);
    setIsListingWizardOpen(true);
  };

  const openWizardForEdit = (prop: Property) => {
    setPropertyToEdit(prop);
    setIsListingWizardOpen(true);
  };

  const openCalendarForProperty = (propId: string) => {
    setCalendarTargetId(propId);
    setActiveTab('calendar');
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'listings', label: 'Listings', icon: Home },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'bookings', label: 'Bookings', icon: Users },
    { id: 'inbox', label: 'Inbox', icon: Mail },
    { id: 'payments', label: 'Payments', icon: CreditCard },
  ];

  const renderContent = () => {
    if (loading) return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-accent animate-spin" />
      </div>
    );

    switch (activeTab) {
      case 'overview':
        return <OverviewView properties={myProperties} user={user} userProfile={userProfile} onCreateListing={openWizardForCreate} />;
      case 'listings':
        return <ListingsView properties={myProperties} onCreateListing={openWizardForCreate} onEditListing={openWizardForEdit} onOpenCalendar={openCalendarForProperty} />;
      case 'inbox':
        return (
          <div className="h-full">
            <InboxPage 
              user={user} 
              onBack={() => setActiveTab('overview')} 
              onNavigateProfile={onNavigateProfile} 
            />
          </div>
        );
      case 'calendar':
        return <AvailabilityCalendar user={user} hostProperties={myProperties} initialPropertyId={calendarTargetId || undefined} />;
      case 'bookings':
        return <PlaceholderView title="Guest Bookings" icon={Users} description="View and manage all upcoming and past reservations." />;
      case 'payments':
        return <PlaceholderView title="Payments & Payouts" icon={IndianRupee} description="Track your earnings and historical payouts in INR." />;
      default:
        return (
          <div className="flex flex-col items-center justify-center h-full text-text-secondary opacity-50">
            <Sparkles size={48} className="mb-4" />
            <p className="font-bold uppercase tracking-widest text-xs">Section Under AI Calibration</p>
          </div>
        );
    }
  };

  const displayName = userProfile?.displayName || user.displayName || 'Host';
  const photoURL = userProfile?.photoURL || user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`;

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-white/5 px-6 md:px-12 h-20 flex items-center justify-between gap-6 shadow-sm shrink-0">
        <div className="flex items-center gap-3 group cursor-default">
           <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-background shadow-lg shadow-accent/20 transition-transform hover:rotate-6">
             <LogoIcon className="w-6 h-6" />
           </div>
           <div className="flex flex-col">
             <span className="font-bold text-xl tracking-tighter text-text-primary leading-tight">Ai BNB</span>
             <span className="text-[9px] font-black text-accent uppercase tracking-[0.2em] mt-0.5">Host Central</span>
           </div>
        </div>

        <div className="hidden lg:block flex-1 max-w-2xl px-4">
          <div className="relative group">
            <Search size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-text-secondary/40 group-focus-within:text-accent transition-colors" />
            <input 
              type="text" 
              placeholder="Search listings, bookings, or guest names..." 
              className="w-full bg-surface/50 border border-white/10 rounded-full py-3.5 pl-14 pr-6 text-sm focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all text-text-primary placeholder:text-text-secondary/30 shadow-inner"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1 bg-surface/30 p-1 rounded-full border border-white/5">
            <button className="p-2.5 text-text-secondary hover:text-accent hover:bg-white/5 rounded-full transition-all relative">
              <Bell size={20} />
              <span className="absolute top-2 right-2.5 w-2 h-2 bg-accent rounded-full border-2 border-background"></span>
            </button>
            <button 
              onClick={() => setActiveTab('inbox')}
              className={`p-2.5 text-text-secondary hover:text-accent hover:bg-white/5 rounded-full transition-all ${activeTab === 'inbox' ? 'text-accent bg-white/5' : ''}`}
            >
              <Mail size={20} />
            </button>
          </div>

          <div className="relative" ref={menuRef}>
            <button 
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              className={`flex items-center gap-4 bg-surface/50 p-1.5 pl-6 pr-1.5 rounded-full border border-white/10 hover:border-accent/40 transition-all duration-300 shadow-lg group ${isUserMenuOpen ? 'ring-2 ring-accent/20 bg-surface' : ''}`}
            >
               <div className="flex flex-col items-end mr-2">
                 <span className="text-[13px] font-bold text-text-primary leading-tight">{displayName}</span>
                 <span className="text-[9px] text-accent uppercase tracking-widest font-black opacity-80">Management</span>
               </div>
               <div className="flex items-center gap-3">
                  <Menu size={20} className={`text-text-secondary group-hover:text-text-primary transition-all duration-300 ${isUserMenuOpen ? 'rotate-90' : ''}`} />
                  <HeaderAvatar src={photoURL} alt={displayName} />
               </div>
            </button>

            {isUserMenuOpen && (
              <div className="absolute right-0 mt-3 w-72 bg-surface/95 backdrop-blur-2xl border border-white/10 rounded-[28px] shadow-[0_40px_100px_rgba(0,0,0,0.8)] overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300 z-50">
                <div className="p-5 border-b border-white/5">
                  <button 
                    onClick={() => { setIsUserMenuOpen(false); onSwitchToGuest(); }}
                    className="w-full text-left px-3 py-3 text-sm font-bold text-accent bg-accent/5 rounded-xl flex items-center gap-3 shadow-inner border border-accent/20 group mb-4"
                  >
                    <TrendingUp size={18} className="group-hover:rotate-[-45deg] transition-transform" />
                    Switch to Guest Mode
                  </button>

                  <p className="text-[10px] uppercase tracking-[0.2em] text-text-secondary font-black px-2 mb-3">Hosting Management</p>
                  <div className="space-y-1">
                    {navItems.map((item) => (
                      <button 
                        key={item.id}
                        onClick={() => { setActiveTab(item.id as HostTab); setIsUserMenuOpen(false); }}
                        className={`w-full text-left px-3 py-3 text-sm font-semibold rounded-xl transition-all flex items-center gap-3 group ${
                          activeTab === item.id 
                            ? 'bg-white/5 text-text-primary' 
                            : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
                        }`}
                      >
                        <item.icon size={18} className={activeTab === item.id ? 'text-accent' : ''} />
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="p-5 border-b border-white/5">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-text-secondary font-black px-2 mb-3">Host Account</p>
                  <div className="space-y-1">
                    <button 
                      onClick={() => { onNavigateProfile(); setIsUserMenuOpen(false); }}
                      className="w-full text-left px-3 py-3 text-sm font-semibold text-text-secondary hover:text-text-primary hover:bg-white/5 rounded-xl transition-all flex items-center gap-3"
                    >
                      <UserIcon size={18} />
                      Public Profile
                    </button>
                  </div>
                </div>

                <div className="p-4 bg-error/5">
                  <button 
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-3 text-sm text-error hover:bg-error/10 rounded-xl transition-all flex items-center gap-3 font-bold"
                  >
                    <LogOut size={18} />
                    Log Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-hidden relative">
        <div className={`h-full flex flex-col ${activeTab === 'inbox' ? 'overflow-y-auto no-scrollbar' : 'overflow-y-auto no-scrollbar p-6 md:p-12 pt-12'}`}>
          {renderContent()}
        </div>
      </main>

      {isListingWizardOpen && (
        <ListingWizard 
          user={user} 
          propertyToEdit={propertyToEdit}
          onClose={() => setIsListingWizardOpen(false)} 
          onSuccess={() => {
            setIsListingWizardOpen(false);
            loadHostData();
            setActiveTab('listings');
          }}
        />
      )}
    </div>
  );
};

const PlaceholderView: React.FC<{ title: string; icon: any; description: string }> = ({ title, icon: Icon, description }) => (
  <div className="h-full flex flex-col items-center justify-center space-y-4 animate-in fade-in zoom-in-95 duration-500">
    <div className="w-20 h-20 rounded-3xl bg-surface flex items-center justify-center text-accent border border-white/5 shadow-2xl">
      <Icon size={32} />
    </div>
    <div className="text-center px-6">
      <h3 className="text-xl font-black mb-2">{title}</h3>
      <p className="text-sm text-text-secondary max-w-xs mx-auto leading-relaxed">{description}</p>
    </div>
    <button className="px-6 py-2.5 bg-accent/10 text-accent border border-accent/20 rounded-full text-xs font-black uppercase tracking-widest hover:bg-accent hover:text-background transition-all">
      Initialize Module
    </button>
  </div>
);

const OverviewView: React.FC<{ properties: Property[]; user: firebase.User; userProfile?: UserProfile | null; onCreateListing: () => void }> = ({ properties, user, userProfile, onCreateListing }) => {
  const totalRating = properties.reduce((acc, p) => acc + p.rating, 0);
  const avgRating = properties.length > 0 ? (totalRating / properties.length).toFixed(2) : '0.00';
  const displayName = userProfile?.displayName || user.displayName || 'Host';

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-black text-accent uppercase tracking-widest mb-2">Host Intelligence Matrix</p>
          <h1 className="text-5xl font-black text-text-primary tracking-tight leading-tight">Welcome back, {displayName.split(' ')[0]}</h1>
        </div>
        <div className="flex gap-3">
          <button className="px-6 py-3 bg-white/5 border border-white/10 rounded-xl text-sm font-bold hover:bg-white/10 transition-all flex items-center gap-2">
            Monthly Report
          </button>
          <button 
            onClick={onCreateListing}
            className="px-6 py-3 bg-accent text-background rounded-xl text-sm font-black flex items-center gap-2 hover:scale-105 active:scale-95 transition-all shadow-xl shadow-accent/10"
          >
            <Plus size={18} /> Create Listing
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Total Revenue', value: '₹0', change: '0%', icon: IndianRupee, color: 'text-accent' },
          { label: 'Occupancy Rate', value: '0%', change: '0%', icon: TrendingUp, color: 'text-success' },
          { label: 'New Bookings', value: '0', change: '0', icon: Users, color: 'text-magic' },
          { label: 'Platform Trust', value: avgRating, change: properties.length > 0 ? 'Verified' : 'New', icon: Star, color: 'text-magic' },
        ].map((stat, i) => (
          <div key={i} className="bg-surface/50 border border-white/5 p-6 rounded-[28px] hover:bg-surface transition-all group cursor-pointer">
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-2xl bg-white/5 ${stat.color} group-hover:scale-110 transition-transform`}>
                <stat.icon size={20} />
              </div>
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${stat.change.startsWith('+') ? 'bg-success/10 text-success' : 'bg-white/10 text-text-secondary'}`}>
                {stat.change}
              </span>
            </div>
            <p className="text-[10px] font-black uppercase tracking-widest text-text-secondary mb-1 opacity-60">{stat.label}</p>
            <h3 className="text-2xl font-black text-text-primary">{stat.value}</h3>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-gradient-to-br from-magic/10 to-accent/5 border border-white/10 p-8 rounded-[32px] relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-64 h-64 bg-accent/10 blur-[100px] rounded-full -mr-20 -mt-20 group-hover:bg-accent/20 transition-all duration-1000"></div>
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-6">
              <Sparkles className="text-accent" size={20} />
              <h3 className="text-lg font-black tracking-tight">AI Revenue Optimization</h3>
            </div>
            <div className="space-y-6">
              {properties.length > 0 ? (
                <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl hover:border-accent/40 transition-all cursor-pointer group/item">
                  <h4 className="font-bold text-sm mb-1 flex items-center justify-between">
                    Pricing Analysis for {properties[0].title}
                    <ArrowUpRight size={14} className="text-accent group-hover/item:translate-x-1 group-hover/item:-translate-y-1 transition-transform" />
                  </h4>
                  <p className="text-xs text-text-secondary leading-relaxed font-medium">AI is currently analyzing local market trends for your properties. Recommendations will appear here once scanning is complete.</p>
                </div>
              ) : (
                <div className="p-10 border-2 border-dashed border-white/5 rounded-2xl text-center opacity-30">
                  <p className="text-sm font-bold">List your first property to enable AI Optimization</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-surface/50 border border-white/5 p-8 rounded-[32px]">
          <h3 className="text-lg font-black mb-6">Check-in Pipeline</h3>
          <div className="space-y-6">
            <div className="flex flex-col items-center justify-center py-10 opacity-30">
              <Clock size={32} className="mb-2" />
              <p className="text-xs font-bold uppercase tracking-widest text-center">No upcoming check-ins</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ListingsView: React.FC<{ properties: Property[]; onCreateListing: () => void; onEditListing: (prop: Property) => void; onOpenCalendar: (id: string) => void }> = ({ properties, onCreateListing, onEditListing, onOpenCalendar }) => (
  <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500 max-w-7xl mx-auto pb-20">
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
      {properties.map((prop) => {
        const displayPrice = prop.price && typeof prop.price === 'object' 
          ? (prop.price.weekday ?? 0) 
          : (typeof prop.price === 'number' ? prop.price : 0);
          
        const guestCount = prop.stats?.guests?.max ?? (typeof prop.stats?.guests === 'number' ? prop.stats.guests : 0);

        return (
          <div key={prop.id} className="bg-surface/50 border border-white/5 rounded-[32px] overflow-hidden group hover:border-accent/20 transition-all flex flex-col">
            <div className="h-56 relative overflow-hidden">
              <img src={prop.images[0]} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" alt="" />
              <div className="absolute top-4 left-4 px-3 py-1 bg-black/60 backdrop-blur-md border border-white/10 rounded-full text-[10px] font-black text-white uppercase tracking-widest flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse"></div>
                Active
              </div>
            </div>
            <div className="p-8 flex-1 flex flex-col">
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1 min-w-0">
                  <h3 className="font-black text-lg mb-1 truncate">{prop.title}</h3>
                  <p className="text-xs text-text-secondary font-medium">{prop.location}</p>
                </div>
                <div className="text-right ml-4">
                  <p className="text-xl font-black text-accent">₹{displayPrice.toLocaleString('en-IN')}</p>
                  <p className="text-[10px] text-text-secondary font-black uppercase opacity-40">base rate</p>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4 border-y border-white/5 py-6 mb-8 mt-auto">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1">
                     <Star size={12} fill="currentColor" className="text-warning mb-0.5" />
                     <p className="text-lg font-black">{prop.rating}</p>
                  </div>
                  <p className="text-[9px] font-black uppercase tracking-widest text-text-secondary opacity-40">Rating</p>
                </div>
                <div className="text-center border-x border-white/5">
                  <p className="text-lg font-black">{prop.reviewCount}</p>
                  <p className="text-[9px] font-black uppercase tracking-widest text-text-secondary opacity-40">Reviews</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-black">{guestCount}</p>
                  <p className="text-[9px] font-black uppercase tracking-widest text-text-secondary opacity-40">Guests</p>
                </div>
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={() => onEditListing(prop)}
                  className="flex-1 py-3 bg-white/5 border border-white/10 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-white/10 hover:text-text-primary transition-all"
                >
                  Edit Listing
                </button>
                <button 
                  onClick={() => onOpenCalendar(prop.id)}
                  className="p-3 bg-white/5 border border-white/10 rounded-xl hover:text-accent transition-all hover:bg-accent/10 active:scale-90"
                >
                  <Calendar size={18} />
                </button>
              </div>
            </div>
          </div>
        );
      })}
      
      <button 
        onClick={onCreateListing}
        className="border-2 border-dashed border-white/10 rounded-[32px] flex flex-col items-center justify-center p-12 hover:border-accent/40 hover:bg-accent/5 transition-all group min-h-[400px]"
      >
        <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center text-text-secondary group-hover:text-accent group-hover:scale-110 transition-all mb-4">
          <Plus size={32} />
        </div>
        <p className="font-black text-sm uppercase tracking-widest text-text-secondary group-hover:text-text-primary">List a new property</p>
        <p className="text-[10px] font-bold text-text-secondary/40 mt-2 uppercase tracking-widest">India Region Only</p>
      </button>
    </div>
  </div>
);

export default HostDashboard;
