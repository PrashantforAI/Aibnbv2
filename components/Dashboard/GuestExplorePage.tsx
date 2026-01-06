
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import firebase from 'firebase/compat/app';
import { auth, db } from '../../firebase';
import AIChat from './AIChat';
import { getPropertiesPaginated, Property, getPropertyAvailability, checkPropertyAvailabilityRange } from '../../services/propertyService';
import { UserProfile } from '../../services/userService';
import { 
  LogOut, 
  Home, 
  Heart, 
  User as UserIcon, 
  Star, 
  Sparkles,
  Menu,
  X,
  Bell,
  Mail,
  ShieldCheck,
  Search,
  Plus,
  Minus,
  MessageSquare,
  Loader2,
  TrendingUp,
  MapPin,
  ChevronLeft,
  ChevronRight,
  AlertCircle
} from 'lucide-react';

interface GuestExplorePageProps {
  user: firebase.User;
  userProfile?: UserProfile | null;
  onNavigateProfile?: () => void;
  onNavigateInbox?: () => void;
  onSelectProperty?: (id: string) => void;
  onSwitchToHost?: () => void;
}

const LOCATIONS = [
  { name: 'Lonavala', region: 'Maharashtra' },
  { name: 'Khandala', region: 'Maharashtra' },
  { name: 'Pune City', region: 'Maharashtra' },
  { name: 'Bandra West', region: 'Mumbai, Maharashtra' },
  { name: 'Alibaug', region: 'Maharashtra' },
  { name: 'Goa', region: 'North/South Goa' },
  { name: 'Kyoto', region: 'Japan' }
];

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

const CalendarModal = ({ 
  startDate, 
  endDate, 
  onSelectDate 
}: { 
  startDate: Date | null; 
  endDate: Date | null; 
  onSelectDate: (date: Date) => void 
}) => {
  // Always open search calendar in 2026 as per app's timeline
  const [viewDate, setViewDate] = useState(new Date(2026, 0, 1));
  
  const renderMonth = (monthOffset: number) => {
    const date = new Date(viewDate.getFullYear(), viewDate.getMonth() + monthOffset, 1);
    const monthName = date.toLocaleString('default', { month: 'long', year: 'numeric' });
    const firstDay = new Date(date.getFullYear(), date.getMonth(), 1).getDay();
    const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(new Date(date.getFullYear(), date.getMonth(), i));

    return (
      <div className="flex-1">
        <h3 className="text-center font-bold text-sm mb-4 text-text-primary">{monthName}</h3>
        <div className="grid grid-cols-7 gap-1">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => (
            <div key={d} className="text-center text-[10px] font-black text-text-secondary opacity-40 py-1">{d}</div>
          ))}
          {days.map((day, i) => {
            if (!day) return <div key={i} />;
            const isStart = startDate && day.toDateString() === startDate.toDateString();
            const isEnd = endDate && day.toDateString() === endDate.toDateString();
            const isInRange = startDate && endDate && day > startDate && day < endDate;
            const isPast = day < new Date(new Date().setHours(0,0,0,0));

            return (
              <button
                key={i}
                disabled={isPast}
                onClick={() => onSelectDate(day)}
                className={`
                  aspect-square rounded-full flex items-center justify-center text-xs font-bold transition-all relative
                  ${isPast ? 'text-text-secondary/20 cursor-not-allowed' : 'text-text-primary hover:bg-white/5'}
                  ${isStart || isEnd ? 'bg-accent text-background scale-90' : ''}
                  ${isInRange ? 'bg-accent/10 rounded-none' : ''}
                `}
              >
                {day.getDate()}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="absolute top-full mt-3 left-1/2 -translate-x-1/2 w-[700px] bg-surface/95 backdrop-blur-3xl border border-white/10 rounded-[40px] shadow-[0_40px_100px_rgba(0,0,0,0.8)] p-10 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
      <div className="flex gap-12">
        {renderMonth(0)}
        {renderMonth(1)}
      </div>
      <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-end">
        <div className="flex gap-2">
          <button onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1))} className="p-2 hover:bg-white/5 rounded-full"><ChevronLeft size={16} /></button>
          <button onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1))} className="p-2 hover:bg-white/5 rounded-full"><ChevronRight size={16} /></button>
        </div>
      </div>
    </div>
  );
};

const SearchBar: React.FC<{ 
  onSearch: (where: string, guests: any, dates: { start: Date | null, end: Date | null }) => void;
  initialWhere?: string;
}> = ({ onSearch, initialWhere = '' }) => {
  const [activeTab, setActiveTab] = useState<'where' | 'when' | 'who' | null>(null);
  const [where, setWhere] = useState(initialWhere);
  // Default search range for January 2026 to help user discover availability bugfix
  const [startDate, setStartDate] = useState<Date | null>(new Date(2026, 0, 20));
  const [endDate, setEndDate] = useState<Date | null>(new Date(2026, 0, 22));
  const [guests, setGuests] = useState({ adults: 1, children: 0, infants: 0, pets: 0 });
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setActiveTab(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const totalGuests = guests.adults + guests.children;

  const handleSelectDate = (date: Date) => {
    if (!startDate || (startDate && endDate)) {
      setStartDate(date);
      setEndDate(null);
    } else if (date <= startDate) {
      setStartDate(date);
      setEndDate(null);
    } else {
      setEndDate(date);
      setActiveTab('who');
    }
  };

  const handleSearchClick = () => {
    onSearch(where, guests, { start: startDate, end: endDate });
    setActiveTab(null);
  };

  const formatDateRange = () => {
    if (!startDate) return 'Add dates';
    if (!endDate) return startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  };

  return (
    <div className="relative w-full max-w-4xl mx-auto" ref={dropdownRef}>
      <div className={`flex items-center glass-effect p-1.5 rounded-full shadow-2xl border transition-all duration-500 ${activeTab ? 'bg-surface border-accent/40 ring-4 ring-accent/5' : 'hover:border-accent/30 border-white/10'}`}>
        <div 
          onClick={() => setActiveTab('where')}
          className={`flex-1 flex flex-col items-start px-8 py-3 rounded-full transition-all cursor-pointer group ${activeTab === 'where' ? 'bg-surface shadow-xl ring-1 ring-white/5' : 'hover:bg-white/5'}`}
        >
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-text-primary group-hover:text-accent transition-colors">Where</span>
          <input 
            type="text" 
            value={where}
            onChange={(e) => setWhere(e.target.value)}
            placeholder="Search destinations" 
            className="bg-transparent border-none p-0 focus:ring-0 text-sm text-text-secondary placeholder:text-text-secondary/40 w-full font-bold"
          />
        </div>

        <div className="w-px h-10 bg-white/5"></div>

        <button 
          onClick={() => setActiveTab('when')}
          className={`flex-1 flex flex-col items-start px-8 py-3 rounded-full transition-all text-left group ${activeTab === 'when' ? 'bg-surface shadow-xl ring-1 ring-white/5' : 'hover:bg-white/5'}`}
        >
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-text-primary group-hover:text-accent transition-colors">When</span>
          <span className={`text-sm font-bold whitespace-nowrap ${startDate ? 'text-text-primary' : 'text-text-secondary/40'}`}>
            {formatDateRange()}
          </span>
        </button>

        <div className="w-px h-10 bg-white/5"></div>

        <button 
          onClick={() => setActiveTab('who')}
          className={`flex-1 flex flex-col items-start px-8 py-3 rounded-full transition-all text-left group ${activeTab === 'who' ? 'bg-surface shadow-xl ring-1 ring-white/5' : 'hover:bg-white/5'}`}
        >
          <span className="text-[10px] font-black uppercase tracking-widest text-text-primary group-hover:text-accent transition-colors">Who</span>
          <span className={`text-sm font-bold whitespace-nowrap ${totalGuests > 0 ? 'text-text-primary' : 'text-text-secondary/40'}`}>
            {totalGuests > 0 ? `${totalGuests} guest${totalGuests > 1 ? 's' : ''}${guests.pets > 0 ? `, ${guests.pets} pet${guests.pets > 1 ? 's' : ''}` : ''}` : 'Add guests'}
          </span>
        </button>

        <button 
          onClick={handleSearchClick}
          className="bg-accent p-5 rounded-full text-background hover:scale-105 active:scale-95 transition-all shadow-xl shadow-accent/30 ml-2"
        >
          <Search size={22} strokeWidth={3} />
        </button>
      </div>

      {activeTab === 'where' && (
        <div className="absolute top-full mt-3 left-0 w-96 bg-surface/95 backdrop-blur-3xl border border-white/10 rounded-[32px] shadow-2xl p-6 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
          <p className="text-[10px] font-black uppercase tracking-widest text-text-secondary opacity-40 mb-4 px-2">Popular dimensions</p>
          <div className="space-y-1">
            {LOCATIONS.filter(l => l.name.toLowerCase().includes(where.toLowerCase())).map(loc => (
              <button 
                key={loc.name}
                onClick={() => { setWhere(loc.name); setActiveTab('when'); }}
                className="w-full flex items-center gap-4 p-3 rounded-2xl hover:bg-white/5 transition-all group text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-text-secondary group-hover:text-accent group-hover:bg-accent/10 transition-all">
                  <MapPin size={18} />
                </div>
                <div>
                  <p className="text-sm font-black text-text-primary">{loc.name}</p>
                  <p className="text-[10px] text-text-secondary opacity-60 font-bold">{loc.region}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'when' && (
        <CalendarModal 
          startDate={startDate} 
          endDate={endDate} 
          onSelectDate={handleSelectDate} 
        />
      )}

      {activeTab === 'who' && (
        <div className="absolute top-full mt-3 right-0 w-96 bg-surface/95 backdrop-blur-3xl border border-white/10 rounded-[32px] shadow-[0_40px_100px_rgba(0,0,0,0.8)] p-8 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="space-y-8">
            {[
              { id: 'adults', title: 'Adults', desc: 'Ages 13 or above', min: 1 },
              { id: 'children', title: 'Children', desc: 'Ages 2–12', min: 0 },
              { id: 'infants', title: 'Infants', desc: 'Under 2', min: 0 },
              { id: 'pets', title: 'Pets', desc: 'Bringing a service animal?', min: 0 },
            ].map(type => (
              <div key={type.id} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-black text-text-primary">{type.title}</p>
                  <p className="text-[11px] text-text-secondary font-medium opacity-60">{type.desc}</p>
                </div>
                <div className="flex items-center gap-5">
                  <button 
                    onClick={() => setGuests({ ...guests, [type.id]: Math.max(type.min, (guests as any)[type.id] - 1) })}
                    disabled={(guests as any)[type.id] <= type.min}
                    className="w-9 h-9 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 transition-all disabled:opacity-20"
                  >
                    <Minus size={14} strokeWidth={3} />
                  </button>
                  <span className="text-sm font-black w-4 text-center">{(guests as any)[type.id]}</span>
                  <button 
                    onClick={() => setGuests({ ...guests, [type.id]: (guests as any)[type.id] + 1 })}
                    className="w-9 h-9 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 transition-all"
                  >
                    <Plus size={14} strokeWidth={3} />
                  </button>
                </div>
              </div>
            ))}
            <button onClick={handleSearchClick} className="w-full py-4 bg-accent text-background font-black rounded-2xl text-xs uppercase tracking-[0.2em] hover:opacity-90 transition-all shadow-xl shadow-accent/10">
              Apply Filter
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const AccommodationCard: React.FC<{ property: Property; onClick?: (id: string) => void; isUnavailable?: boolean }> = ({ property, onClick, isUnavailable }) => {
  const [imgLoaded, setImgLoaded] = useState(false);
  const displayPrice = property.price && typeof property.price === 'object' 
    ? (property.price.weekday ?? 0) 
    : (typeof property.price === 'number' ? property.price : 0);

  return (
    <div onClick={() => onClick?.(property.id)} className={`group flex flex-col gap-4 cursor-pointer animate-in fade-in duration-700 ${isUnavailable ? 'opacity-70 grayscale-[0.5]' : ''}`}>
      <div className="aspect-square rounded-[32px] overflow-hidden relative shadow-2xl bg-surface border border-white/5">
        {!imgLoaded && <div className="absolute inset-0 shimmer-bg z-10" />}
        <img 
          src={property.images[0]} 
          alt={property.title} 
          onLoad={() => setImgLoaded(true)}
          className={`w-full h-full object-cover transition-all duration-1000 ease-out ${imgLoaded ? 'opacity-100 scale-100 group-hover:scale-110' : 'opacity-0 scale-105'}`} 
        />
        
        {isUnavailable && (
          <div className="absolute inset-0 bg-background/60 backdrop-blur-[2px] flex items-center justify-center z-30">
            <div className="bg-error/90 px-4 py-2 rounded-xl text-[10px] font-black text-white uppercase tracking-widest shadow-2xl flex items-center gap-2">
              <AlertCircle size={14} />
              Unavailable for these dates
            </div>
          </div>
        )}

        {property.host.isSuperhost && !isUnavailable && (
          <div className="absolute top-4 left-4 flex items-center gap-2 px-4 py-2 bg-accent rounded-full shadow-2xl border border-white/20 z-20">
            <ShieldCheck size={14} className="text-background" strokeWidth={3} />
            <span className="text-[10px] font-black text-background uppercase tracking-widest">TOP CHOICE</span>
          </div>
        )}
        <button onClick={(e) => e.stopPropagation()} className="absolute top-4 right-4 p-2.5 rounded-full bg-black/20 backdrop-blur-md border border-white/10 text-white hover:bg-white/20 transition-all z-20">
          <Heart size={20} className="group-hover:scale-110 transition-transform" />
        </button>
        <div className="absolute bottom-4 right-4 px-3 py-1.5 bg-black/60 backdrop-blur-md rounded-xl flex items-center gap-1.5 text-xs font-black text-white border border-white/10 z-20">
          <Star size={12} className="text-warning fill-warning" />
          {property.rating}
        </div>
      </div>
      <div className="px-1">
        <div className="flex justify-between items-start">
          <h4 className="font-black text-lg text-text-primary truncate group-hover:text-accent transition-colors tracking-tight">{property.title}</h4>
        </div>
        <p className="text-text-secondary text-sm font-medium opacity-60">{property.location}</p>
        <div className="mt-3">
          <span className="font-black text-text-primary text-2xl">₹{displayPrice.toLocaleString('en-IN')}</span>
          <span className="text-text-secondary text-xs font-bold ml-1 uppercase tracking-widest opacity-40">night</span>
        </div>
      </div>
    </div>
  );
};

const GuestExplorePage: React.FC<GuestExplorePageProps> = ({ user, userProfile, onNavigateProfile, onNavigateInbox, onSelectProperty, onSwitchToHost }) => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [displayProperties, setDisplayProperties] = useState<Property[]>([]);
  const [unavailablePropertyIds, setUnavailablePropertyIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  
  // Initialize search state with January 2026 dates to fix logic visibility
  const [filters, setFilters] = useState<any>({ 
    where: 'Lonavala', 
    guests: { adults: 1, children: 0, pets: 0 }, 
    dates: { start: new Date(2026, 0, 20), end: new Date(2026, 0, 22) } 
  });

  const fetchInitialProperties = useCallback(async () => {
    setLoading(true);
    try {
      const { properties: initialProps } = await getPropertiesPaginated(50, null);
      setProperties(initialProps);
      setDisplayProperties(initialProps);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInitialProperties();
  }, [fetchInitialProperties]);

  const handleSearch = async (where: string, guests: any, dates: { start: Date | null, end: Date | null }) => {
    setFilters({ where, guests, dates });
  };

  useEffect(() => {
    const applyFilters = async () => {
      setIsSearching(true);
      
      let filtered = properties.filter(p => {
        const matchesWhere = !filters.where || 
          p.location.toLowerCase().includes(filters.where.toLowerCase()) || 
          p.title.toLowerCase().includes(filters.where.toLowerCase());
        
        const totalNeeded = (filters.guests.adults || 1) + (filters.guests.children || 0);
        const matchesGuests = p.stats.guests.max >= totalNeeded;
        const matchesPets = filters.guests.pets > 0 ? p.services?.petFriendly?.available === true : true;

        return matchesWhere && matchesGuests && matchesPets;
      });

      if (filters.dates.start && filters.dates.end) {
        const availabilityResults = await Promise.all(
          filtered.map(async (p) => {
            const isAvailable = await checkPropertyAvailabilityRange(
              p.id, 
              filters.dates.start!, 
              filters.dates.end!
            );
            return { id: p.id, isAvailable };
          })
        );

        const availableIds = new Set(availabilityResults.filter(r => r.isAvailable).map(r => r.id));
        const unavailableIds = new Set(availabilityResults.filter(r => !r.isAvailable).map(r => r.id));
        
        if (filters.where) {
          setDisplayProperties(filtered);
          setUnavailablePropertyIds(unavailableIds);
        } else {
          setDisplayProperties(filtered.filter(p => availableIds.has(p.id)));
          setUnavailablePropertyIds(new Set());
        }
      } else {
        setDisplayProperties(filtered);
        setUnavailablePropertyIds(new Set());
      }

      setIsSearching(false);
    };

    if (properties.length > 0) {
      applyFilters();
    }
  }, [properties, filters]);

  const handleLogout = async () => {
    try {
      await auth.signOut();
    } catch (err) {
      console.error("Logout failed", err);
    }
  };

  const displayName = userProfile?.displayName || user.displayName || 'Traveler';
  const photoURL = userProfile?.photoURL || user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`;

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden selection:bg-accent/30 selection:text-white">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-white/5 px-6 md:px-12 h-24 flex items-center justify-between gap-6 shrink-0">
        <div className="flex items-center gap-3 group cursor-pointer" onClick={() => window.location.reload()}>
           <div className="w-12 h-12 rounded-2xl bg-accent flex items-center justify-center text-background shadow-2xl shadow-accent/20 group-hover:rotate-6 transition-transform">
             <LogoIcon className="w-7 h-7" />
           </div>
           <span className="font-black text-2xl tracking-tighter text-text-primary">Ai BNB</span>
        </div>

        <div className="hidden lg:block flex-1 max-w-4xl px-4">
          <SearchBar onSearch={handleSearch} initialWhere={filters.where} />
        </div>

        <div className="flex items-center gap-5">
          <div className="hidden sm:flex items-center gap-2 bg-surface/30 p-1.5 rounded-full border border-white/5 shadow-inner">
            <button className="p-3 text-text-secondary hover:text-accent hover:bg-white/5 rounded-full transition-all relative">
              <Bell size={20} />
              <span className="absolute top-2.5 right-3 w-2 h-2 bg-error rounded-full border-2 border-background"></span>
            </button>
            <button onClick={() => onNavigateInbox?.()} className="p-3 text-text-secondary hover:text-accent hover:bg-white/5 rounded-full transition-all">
              <Mail size={20} />
            </button>
          </div>

          <div className="relative">
            <button 
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              className="flex items-center gap-4 bg-surface/50 p-2 pl-6 pr-2 rounded-full border border-white/10 hover:border-accent/40 transition-all duration-300 shadow-xl group"
            >
               <div className="flex flex-col items-end mr-1">
                 <span className="text-sm font-black text-text-primary tracking-tight leading-tight">{displayName}</span>
                 <span className="text-[9px] text-accent uppercase tracking-[0.2em] font-black opacity-80">Elite Member</span>
               </div>
               <div className="flex items-center gap-3">
                  <Menu size={20} className="text-text-secondary group-hover:text-text-primary transition-colors" />
                  <HeaderAvatar src={photoURL} alt={displayName} />
               </div>
            </button>
            {isUserMenuOpen && (
              <div className="absolute right-0 mt-4 w-72 bg-surface/95 backdrop-blur-2xl border border-white/10 rounded-[32px] shadow-[0_40px_100px_rgba(0,0,0,0.8)] overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300 z-50">
                <div className="p-6 border-b border-white/5">
                  <button onClick={() => onSwitchToHost?.()} className="w-full text-left px-4 py-4 text-sm font-black text-accent bg-accent/5 rounded-2xl flex items-center gap-3 border border-accent/20 group mb-6">
                    <TrendingUp size={18} className="group-hover:rotate-45 transition-transform" />
                    Switch to Hosting
                  </button>
                  <div className="space-y-1">
                    <button onClick={onNavigateProfile} className="w-full text-left px-4 py-3 text-sm font-bold text-text-secondary hover:text-text-primary hover:bg-white/5 rounded-xl flex items-center gap-3 transition-all"><UserIcon size={18} /> Profile</button>
                    <button onClick={onNavigateInbox} className="w-full text-left px-4 py-3 text-sm font-bold text-text-secondary hover:text-text-primary hover:bg-white/5 rounded-xl flex items-center gap-3 transition-all"><Mail size={18} /> Inbox</button>
                    <button className="w-full text-left px-4 py-3 text-sm font-bold text-text-secondary hover:text-text-primary hover:bg-white/5 rounded-xl flex items-center gap-3 transition-all"><Home size={18} /> My Bookings</button>
                  </div>
                </div>
                <div className="p-4 bg-error/5">
                  <button onClick={handleLogout} className="w-full text-left px-6 py-3 text-sm text-error hover:bg-error/10 rounded-2xl transition-all flex items-center gap-3 font-black uppercase tracking-widest"><LogOut size={18} /> Log Out</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto no-scrollbar relative p-8 md:p-16">
        <div className="max-w-7xl mx-auto">
          <div className="mb-20">
            <h1 className="text-6xl font-black text-text-primary tracking-tighter leading-[1.1]">
              Welcome, {displayName.split(' ')[0]}
            </h1>
            <p className="text-text-secondary mt-6 font-medium text-2xl max-w-2xl opacity-60 leading-relaxed">
              Discover unique sanctuary stays {filters.where ? `in ${filters.where}` : 'handpicked by our intelligence matrix'}.
            </p>
          </div>

          {isSearching ? (
            <div className="flex flex-col items-center justify-center py-40">
              <Loader2 className="w-16 h-16 text-accent animate-spin mb-6" />
              <p className="text-xl font-black text-accent uppercase tracking-[0.3em] animate-pulse">Syncing Matrix Dimensions...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-10 gap-y-16">
              {displayProperties.length > 0 ? (
                displayProperties.map(prop => (
                  <AccommodationCard 
                    key={prop.id}
                    property={prop}
                    onClick={onSelectProperty}
                    isUnavailable={unavailablePropertyIds.has(prop.id)}
                  />
                ))
              ) : (
                <div className="col-span-full py-40 flex flex-col items-center justify-center text-center">
                  <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center text-text-secondary opacity-20 mb-8">
                    <Search size={48} />
                  </div>
                  <h3 className="text-3xl font-black text-text-primary mb-4 tracking-tight">No Matching Dimensions</h3>
                  <p className="text-text-secondary text-lg max-w-md mx-auto opacity-60">We couldn't find any sanctuaries matching your current search parameters in the matrix.</p>
                  <button 
                    onClick={() => setFilters({ where: '', guests: { adults: 1, children: 0, pets: 0 }, dates: { start: null, end: null } })}
                    className="mt-10 px-8 py-3 bg-accent text-background rounded-2xl text-xs font-black uppercase tracking-[0.2em] hover:scale-105 transition-all shadow-xl shadow-accent/20"
                  >
                    Reset Universal Filter
                  </button>
                </div>
              )}
            </div>
          )}

          {!isSearching && displayProperties.length > 0 && (
            <div className="mt-32 text-center border-t border-white/5 pt-20 pb-40">
              <p className="text-text-secondary text-[10px] font-black mb-6 uppercase tracking-[0.6em] opacity-30">End of Matrix Selection</p>
              <p className="text-text-primary font-black text-xl tracking-tight">You've explored all currently listed dimensions.</p>
            </div>
          )}
        </div>
      </main>

      <button 
        onClick={() => setIsChatOpen(true)}
        className="fixed bottom-10 right-10 w-16 h-16 rounded-full flex items-center justify-center transition-all duration-500 hover:scale-110 active:scale-90 shadow-2xl bg-accent text-background z-50"
      >
        <MessageSquare size={28} strokeWidth={2.5} />
      </button>

      {isChatOpen && <AIChat onClose={() => setIsChatOpen(false)} />}
    </div>
  );
};

export default GuestExplorePage;
