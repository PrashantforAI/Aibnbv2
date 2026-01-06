
import React, { useState, useEffect, useRef } from 'react';
import firebase from 'firebase/compat/app';
import { 
  getUserProfile, 
  updateUserProfile, 
  getUserTrips, 
  getUserReviews, 
  UserProfile, 
  UserTrip, 
  UserReview 
} from '../../services/userService';
import { uploadProfileImage } from '../../services/storageService';
import { 
  ChevronLeft, 
  Camera, 
  MapPin, 
  Star, 
  Edit3, 
  Check, 
  Loader2, 
  Sparkles,
  ShieldCheck,
  History,
  MessageSquare,
  User as UserIcon,
  EyeOff,
  ExternalLink,
  Mail,
  Phone,
  TrendingUp,
  Briefcase,
  Languages
} from 'lucide-react';

type User = firebase.User;

interface GuestProfilePageProps {
  user: User;
  onBack: () => void;
  onNavigateInbox?: () => void;
  onSwitchToHost?: () => void;
}

const INTEREST_CATEGORIES = [
  { id: 'heritage', label: 'Heritage', icon: '🏛️' },
  { id: 'cottages', label: 'Cottages', icon: '🏡' },
  { id: 'goa_special', label: 'Goa Special', icon: '🏖️' },
  { id: 'pools', label: 'Amazing Pools', icon: '🏊' },
  { id: 'omg', label: 'OMG!', icon: '😲' },
  { id: 'hill_view', label: 'Hill View', icon: '🏔️' },
  { id: 'forest', label: 'Forest', icon: '🌲' },
  { id: 'himalayas', label: 'Himalayas', icon: '🏔️' },
  { id: 'backwaters', label: 'Backwaters', icon: '🛶' },
];

const GuestProfilePage: React.FC<GuestProfilePageProps> = ({ user, onBack, onNavigateInbox, onSwitchToHost }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [trips, setTrips] = useState<UserTrip[]>([]);
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editedData, setEditedData] = useState<Partial<UserProfile>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadAllData();
  }, [user]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [p, t, r] = await Promise.all([
        getUserProfile(user.uid),
        getUserTrips(user.uid),
        getUserReviews(user.uid)
      ]);
      setProfile(p);
      setTrips(t);
      setReviews(r);
      setEditedData(p || {});
    } catch (err) {
      console.error("Error loading profile data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const url = await uploadProfileImage(user.uid, file);
      await updateUserProfile(user.uid, { photoURL: url });
      setProfile(prev => prev ? { ...prev, photoURL: url } : null);
    } catch (err) {
      console.error("Upload failed", err);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!profile) return;
    setLoading(true);
    try {
      await updateUserProfile(user.uid, editedData);
      setProfile(prev => prev ? { ...prev, ...editedData } : null);
      setEditing(false);
    } catch (err) {
      console.error("Update failed", err);
    } finally {
      setLoading(false);
    }
  };

  const toggleInterest = (id: string) => {
    const currentInterests = editedData.interests || [];
    const newInterests = currentInterests.includes(id)
      ? currentInterests.filter(i => i !== id)
      : [...currentInterests, id];
    setEditedData({ ...editedData, interests: newInterests });
  };

  if (loading && !profile) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#121212]">
        <Loader2 className="w-10 h-10 text-accent animate-spin" />
      </div>
    );
  }

  const userInterests = INTEREST_CATEGORIES.filter(cat => 
    (editing ? editedData.interests : profile?.interests || []).includes(cat.id)
  );

  const getJoiningYear = () => {
    if (!profile?.travelerSince) return '2025';
    const date = profile.travelerSince.toDate ? profile.travelerSince.toDate() : new Date(profile.travelerSince);
    return date.getFullYear();
  };

  const averageRating = reviews.length > 0 
    ? (reviews.reduce((acc, r) => acc + (r as any).rating || 5, 0) / reviews.length).toFixed(1)
    : 'New';

  const yearsJoinedCount = () => {
    const joinYear = getJoiningYear();
    const currentYear = new Date().getFullYear();
    const diff = currentYear - joinYear;
    return diff <= 0 ? 0 : diff;
  };

  return (
    <div className="min-h-screen bg-[#121212] text-text-primary pb-32">
      {/* Navigation */}
      <nav className="border-b border-white/5 bg-[#121212]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={onBack} className="flex items-center gap-2 group text-text-secondary hover:text-text-primary transition-all">
            <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
            <span className="font-bold text-sm">Home / Profile</span>
          </button>
          <div className="flex items-center gap-6 text-sm font-semibold text-text-secondary">
             <button 
               onClick={onSwitchToHost}
               className="flex items-center gap-2 px-4 py-1.5 bg-accent/10 border border-accent/20 rounded-full text-accent hover:bg-accent hover:text-background transition-all"
             >
               <TrendingUp size={14} />
               Switch to Hosting
             </button>
             <span className="hover:text-text-primary cursor-pointer transition-colors">Trips</span>
             <span className="hover:text-text-primary cursor-pointer transition-colors">Wishlist</span>
             <div className="w-8 h-8 rounded-full bg-white/10 overflow-hidden ring-1 ring-white/20 cursor-pointer">
               <img src={profile?.photoURL} alt="" className="w-full h-full object-cover" />
             </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 mt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* LEFT SIDEBAR: Profile Card */}
          <div className="lg:col-span-4">
            <div className="bg-[#1e1e1e] rounded-[32px] p-8 shadow-2xl border border-white/5 flex flex-col items-center">
              <div className="relative group mb-6">
                <div className="w-40 h-40 rounded-full overflow-hidden ring-4 ring-[#121212] shadow-2xl relative bg-white/5">
                  <img 
                    src={profile?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} 
                    className="w-full h-full object-cover"
                    alt={profile?.displayName}
                  />
                  {uploading && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm">
                      <Loader2 className="animate-spin text-accent w-6 h-6" />
                    </div>
                  )}
                </div>
                {editing && (
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute bottom-1 right-2 w-10 h-10 bg-accent text-background rounded-full border-4 border-[#1e1e1e] flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-xl animate-in zoom-in-50 duration-200"
                  >
                    <Camera size={18} />
                  </button>
                )}
                <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
                <div className="absolute top-1/2 -right-4 translate-y-4">
                  <div className="bg-warning text-background p-1.5 rounded-full shadow-lg">
                    <ShieldCheck size={16} fill="currentColor" />
                  </div>
                </div>
              </div>

              {editing ? (
                <input 
                  className="w-full bg-[#121212] border border-white/10 rounded-xl px-4 py-2 text-xl font-black text-center mb-2 focus:ring-1 focus:ring-accent outline-none text-text-primary"
                  value={editedData.displayName}
                  onChange={e => setEditedData({...editedData, displayName: e.target.value})}
                  placeholder="Display Name"
                />
              ) : (
                <h2 className="text-3xl font-black mb-1 text-text-primary">{profile?.displayName}</h2>
              )}

              <div className="flex flex-col items-center mb-6 w-full">
                {editing ? (
                  <div className="relative w-full">
                    <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-accent" />
                    <input 
                      className="bg-[#121212] border border-white/10 rounded-xl pl-9 pr-4 py-2 text-sm font-bold text-center focus:ring-1 focus:ring-accent outline-none w-full text-text-primary"
                      value={editedData.location}
                      onChange={e => setEditedData({...editedData, location: e.target.value})}
                      placeholder="Location"
                    />
                  </div>
                ) : (
                  <span className="text-text-secondary font-medium text-sm flex items-center gap-1.5">
                    <MapPin size={14} className="text-accent" />
                    {profile?.location || "Location not set"}
                  </span>
                )}
                <span className="text-[10px] text-text-secondary uppercase tracking-widest font-black opacity-40 mt-1">Joined in {getJoiningYear()}</span>
              </div>

              <div className="w-full bg-[#121212]/50 rounded-2xl p-4 flex justify-between items-center mb-6">
                <div className="flex flex-col items-center flex-1 border-r border-white/5">
                  <span className="text-xl font-black">{reviews.length}</span>
                  <span className="text-[9px] font-black uppercase tracking-widest text-text-secondary">Reviews</span>
                </div>
                <div className="flex flex-col items-center flex-1 border-r border-white/5">
                  <span className="text-xl font-black flex items-center gap-1">
                    {averageRating} <Star size={16} fill="currentColor" className="text-warning" />
                  </span>
                  <span className="text-[9px] font-black uppercase tracking-widest text-text-secondary">Rating</span>
                </div>
                <div className="flex flex-col items-center flex-1">
                  <span className="text-xl font-black">{yearsJoinedCount()}</span>
                  <span className="text-[9px] font-black uppercase tracking-widest text-text-secondary">Years</span>
                </div>
              </div>

              {editing ? (
                <button onClick={handleSave} className="w-full bg-accent text-background py-4 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-xl shadow-accent/10 mb-3">
                  <Check size={18} /> Save Profile
                </button>
              ) : (
                <button onClick={() => setEditing(true)} className="w-full bg-[#121212] text-text-primary border border-white/10 py-4 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-white/5 transition-all mb-3">
                  <Edit3 size={18} /> Edit Profile
                </button>
              )}
              
              <button 
                onClick={() => onNavigateInbox?.()}
                className="w-full bg-interactive/10 text-interactive border border-interactive/20 py-4 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-interactive/20 transition-all"
              >
                <MessageSquare size={18} /> Contact {profile?.displayName?.split(' ')[0]}
              </button>
            </div>

            {/* CONFIRMED INFO SECTION */}
            <div className="bg-[#1e1e1e] rounded-[32px] p-8 mt-8 border border-white/5">
              <h3 className="text-lg font-bold mb-6 text-text-primary">{profile?.displayName?.split(' ')[0]}'s Confirmed Info</h3>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center text-success">
                    <Check size={14} strokeWidth={3} />
                  </div>
                  <span className="text-sm font-medium text-text-primary">Identity Verified</span>
                </div>
                
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${profile?.email ? 'bg-success/20 text-success' : 'bg-white/5 text-text-secondary'}`}>
                      <Check size={14} strokeWidth={3} />
                    </div>
                    <span className={`text-sm font-medium text-text-primary ${!profile?.email ? 'opacity-60' : ''}`}>Email Address</span>
                  </div>
                  {editing && (
                    <div className="relative pl-9">
                      <Mail size={12} className="absolute left-10 top-1/2 -translate-y-1/2 text-text-secondary" />
                      <input 
                        className="w-full bg-[#121212] border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs focus:ring-1 focus:ring-accent outline-none text-text-primary"
                        value={editedData.email}
                        onChange={e => setEditedData({...editedData, email: e.target.value})}
                        placeholder="your@email.com"
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${profile?.phone ? 'bg-success/20 text-success' : 'bg-white/5 text-text-secondary'}`}>
                      <Check size={14} strokeWidth={3} />
                    </div>
                    <span className={`text-sm font-medium text-text-primary ${!profile?.phone ? 'opacity-60' : ''}`}>Phone Number</span>
                  </div>
                  {editing && (
                    <div className="relative pl-9">
                      <Phone size={12} className="absolute left-10 top-1/2 -translate-y-1/2 text-text-secondary" />
                      <input 
                        className="w-full bg-[#121212] border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs focus:ring-1 focus:ring-accent outline-none text-text-primary"
                        value={editedData.phone}
                        onChange={e => setEditedData({...editedData, phone: e.target.value})}
                        placeholder="+1 (555) 000-0000"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            <div className="bg-[#1e1e1e] rounded-[32px] p-8 mt-8 border border-white/5 space-y-5">
               <div className="flex items-center gap-3 text-text-secondary">
                 <Languages size={18} />
                 {editing ? (
                   <input 
                      className="bg-[#121212] border border-white/10 rounded-lg px-3 py-1 text-xs focus:ring-1 focus:ring-accent outline-none text-text-primary w-full"
                      value={editedData.language}
                      onChange={e => setEditedData({...editedData, language: e.target.value})}
                      placeholder="Languages"
                    />
                 ) : (
                   <span className="text-sm font-medium">Speaks {profile?.language || 'No language set'}</span>
                 )}
               </div>
               <div className="flex items-center gap-3 text-text-secondary">
                 <Briefcase size={18} />
                 {editing ? (
                   <input 
                      className="bg-[#121212] border border-white/10 rounded-lg px-3 py-1 text-xs focus:ring-1 focus:ring-accent outline-none text-text-primary w-full"
                      value={editedData.occupation}
                      onChange={e => setEditedData({...editedData, occupation: e.target.value})}
                      placeholder="Occupation"
                    />
                 ) : (
                   <span className="text-sm font-medium">{profile?.occupation || 'No occupation set'}</span>
                 )}
               </div>
            </div>
          </div>

          {/* MAIN CONTENT AREA */}
          <div className="lg:col-span-8">
            {/* ABOUT SECTION */}
            <div className="mb-12">
              <h1 className="text-3xl font-black mb-6 text-text-primary">About {profile?.displayName?.split(' ')[0]}</h1>
              <div className="bg-[#1e1e1e]/40 p-1 rounded-2xl">
                {editing ? (
                  <textarea 
                    className="w-full bg-[#1e1e1e] border border-white/10 rounded-2xl p-6 text-base font-medium focus:ring-1 focus:ring-accent outline-none h-40 text-text-primary resize-none shadow-inner"
                    value={editedData.bio}
                    onChange={e => setEditedData({...editedData, bio: e.target.value})}
                    placeholder="Share your travel philosophy..."
                  />
                ) : (
                  <p className="text-base text-text-secondary leading-relaxed font-medium bg-[#1e1e1e] rounded-2xl p-6 shadow-sm">
                    {profile?.bio || "No bio added yet."}
                  </p>
                )}
              </div>

              {/* CURATION MATRIX SECTION */}
              <div className="mt-8">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Sparkles size={16} className="text-accent" />
                    <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-text-secondary">Curation Matrix</h3>
                  </div>
                  <span className="text-[9px] font-black text-white/20 uppercase tracking-widest">Preferences</span>
                </div>
                
                {editing ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 bg-[#1e1e1e] p-6 rounded-3xl border border-white/5 animate-in slide-in-from-top-2 duration-300">
                    {INTEREST_CATEGORIES.map(cat => {
                      const isSelected = (editedData.interests || []).includes(cat.id);
                      return (
                        <button 
                          key={cat.id} 
                          onClick={() => toggleInterest(cat.id)}
                          className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border transition-all text-xs font-bold ${
                            isSelected 
                            ? 'bg-accent/10 border-accent/40 text-accent' 
                            : 'bg-white/5 border-white/5 text-text-secondary hover:border-white/20'
                          }`}
                        >
                          <span className="text-lg">{cat.icon}</span>
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {userInterests.map(cat => (
                      <div key={cat.id} className="flex items-center gap-2 px-4 py-2 bg-[#1e1e1e] border border-white/10 rounded-full text-xs font-bold text-text-secondary hover:text-text-primary transition-all cursor-default">
                        <span>{cat.icon}</span>
                        {cat.label}
                      </div>
                    ))}
                    {userInterests.length === 0 && <span className="text-sm text-text-secondary opacity-40 italic">No interests selected.</span>}
                  </div>
                )}
              </div>
            </div>

            {/* RECENT TRIPS */}
            <div className="mb-12">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-black flex items-center gap-3 text-text-primary">
                  <History className="text-accent" /> Recent Trips
                </h2>
                <button className="text-sm font-bold text-accent hover:underline flex items-center gap-1">
                  View all <ExternalLink size={14} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {trips.length > 0 ? trips.map(trip => (
                  <div key={trip.id} className="bg-[#1e1e1e] rounded-[32px] overflow-hidden group border border-white/5 shadow-xl hover:translate-y-[-4px] transition-all duration-300">
                    <div className="h-48 overflow-hidden relative">
                      <img src={trip.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" alt={trip.propertyTitle} />
                      <div className="absolute top-4 left-4 bg-accent text-background text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full shadow-lg">
                        {trip.date.includes('Dec') ? 'Upcoming' : 'Past Trip'}
                      </div>
                    </div>
                    <div className="p-6">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-bold text-lg text-text-primary">{trip.propertyTitle}</h4>
                        <div className="flex items-center gap-1 text-sm font-black text-text-primary">
                          <Star size={14} fill="currentColor" className="text-warning" />
                          {trip.rating}.0
                        </div>
                      </div>
                      <p className="text-text-secondary text-sm flex items-center gap-1 mb-4">
                        <MapPin size={12} /> {trip.location}
                      </p>
                      <p className="text-[10px] text-text-secondary uppercase tracking-[0.2em] font-black opacity-60">{trip.date}</p>
                    </div>
                  </div>
                )) : (
                  <div className="col-span-2 p-12 border-2 border-dashed border-white/5 rounded-[32px] text-center opacity-40">
                    <History size={40} className="mx-auto mb-4" />
                    <p className="font-bold">No trips logged yet.</p>
                  </div>
                )}
              </div>
            </div>

            {/* WHAT HOSTS SAY (REVIEWS) */}
            <div>
              <div className="flex items-center gap-4 mb-8">
                <h2 className="text-2xl font-black flex items-center gap-3 text-text-primary">
                  <MessageSquare className="text-accent" /> What Hosts Say
                </h2>
                <span className="bg-white/5 px-3 py-1 rounded-full text-xs font-bold text-text-secondary border border-white/10">
                  {reviews.length} reviews
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {reviews.length > 0 ? reviews.map(review => (
                  <div key={review.id} className="flex flex-col gap-4 group">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-accent/20 border-2 border-accent/20 overflow-hidden shrink-0">
                         <img 
                           src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${review.authorName}`} 
                           alt={review.authorName} 
                           className="w-full h-full object-cover" 
                         />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-text-primary">{review.authorName}</h4>
                        <p className="text-[10px] text-text-secondary font-black uppercase tracking-widest opacity-60">
                          {review.authorRole} • {review.date.toDate ? review.date.toDate().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Recently'}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-0.5 text-warning mb-1">
                      {[1,2,3,4,5].map(s => <Star key={s} size={12} fill={s <= (review as any).rating ? 'currentColor' : 'none'} className={s <= (review as any).rating ? 'text-warning' : 'text-white/10'} />)}
                    </div>
                    <p className="text-sm text-text-secondary leading-relaxed font-medium italic">
                      "{review.content}"
                    </p>
                  </div>
                )) : (
                  <div className="col-span-2 text-center p-12 opacity-30">
                    <p className="font-bold">Waiting for host feedback.</p>
                  </div>
                )}
              </div>

              {reviews.length > 0 && (
                <button className="mt-12 w-full md:w-auto px-8 py-3 border border-white/20 rounded-xl font-bold text-sm hover:bg-white/5 transition-all text-text-primary">
                  Show all {reviews.length} reviews
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-20 pt-12 border-t border-white/5 flex items-center justify-center gap-3 text-text-secondary opacity-40 hover:opacity-100 transition-opacity cursor-pointer text-xs font-bold uppercase tracking-widest">
           <EyeOff size={14} /> Report this profile
        </div>
      </div>
    </div>
  );
};

export default GuestProfilePage;
