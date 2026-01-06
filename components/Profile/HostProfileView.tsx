
import React, { useState, useEffect, useRef } from 'react';
import firebase from 'firebase/compat/app';
import { 
  UserProfile, 
  getUserProfile, 
  updateUserProfile,
  getUserReviews, 
  UserReview 
} from '../../services/userService';
import { 
  getPropertiesByHost, 
  Property 
} from '../../services/propertyService';
import { uploadProfileImage } from '../../services/storageService';
import { 
  MapPin, 
  Star, 
  Check, 
  ShieldCheck, 
  Clock, 
  MessageSquare, 
  Languages, 
  Briefcase, 
  Loader2, 
  Heart,
  ChevronRight,
  TrendingUp,
  EyeOff,
  Camera,
  Edit3,
  Mail,
  Phone,
  Sparkles,
  ExternalLink,
  ChevronLeft
} from 'lucide-react';

interface HostProfileViewProps {
  user: firebase.User;
  viewUid?: string; // UID of the user profile to view
  onBack: () => void;
  onNavigateInbox: () => void;
  onSelectProperty?: (id: string) => void;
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

const HostProfileView: React.FC<HostProfileViewProps> = ({ user, viewUid, onBack, onNavigateInbox, onSelectProperty }) => {
  const targetUid = viewUid || user.uid;
  const isOwnProfile = targetUid === user.uid;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [listings, setListings] = useState<Property[]>([]);
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editedData, setEditedData] = useState<Partial<UserProfile>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchData();
  }, [targetUid]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [p, l, r] = await Promise.all([
        getUserProfile(targetUid),
        getPropertiesByHost(targetUid),
        getUserReviews(targetUid)
      ]);
      setProfile(p);
      setListings(l);
      setReviews(r);
      setEditedData(p || {});
    } catch (error) {
      console.error("Error loading host profile data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isOwnProfile) return;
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
    if (!profile || !isOwnProfile) return;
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
    if (!isOwnProfile) return;
    const currentInterests = editedData.interests || [];
    const newInterests = currentInterests.includes(id)
      ? currentInterests.filter(i => i !== id)
      : [...currentInterests, id];
    setEditedData({ ...editedData, interests: newInterests });
  };

  if (loading && !profile) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-10 h-10 text-accent animate-spin" />
      </div>
    );
  }

  // Ensure hostName uses real data from Firestore with a sensible fallback that isn't 'Premium Host'
  const hostName = editing ? editedData.displayName : (profile?.displayName || profile?.email?.split('@')[0] || 'Host');
  const firstName = hostName?.split(' ')[0];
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

  const yearsSinceJoin = () => {
    const joinYear = getJoiningYear();
    const currentYear = new Date().getFullYear();
    const diff = currentYear - Number(joinYear);
    return diff <= 0 ? 1 : diff;
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 max-w-7xl mx-auto pb-40 px-6">
      <button onClick={onBack} className="flex items-center gap-2 mb-10 group text-text-secondary hover:text-text-primary transition-all">
        <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
        <span className="font-bold text-sm tracking-tight">Back</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        
        {/* LEFT SIDEBAR - Profile Card */}
        <div className="lg:col-span-4">
          <div className="bg-surface rounded-[32px] p-8 border border-white/5 shadow-2xl flex flex-col items-center text-center sticky top-24">
            <div className="relative mb-6">
              <div className="w-40 h-40 rounded-full overflow-hidden ring-4 ring-background shadow-2xl bg-white/5 relative">
                <img 
                  src={profile?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${targetUid}`} 
                  className="w-full h-full object-cover"
                  alt={hostName}
                />
                {uploading && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm">
                    <Loader2 className="animate-spin text-accent w-6 h-6" />
                  </div>
                )}
              </div>
              {editing && isOwnProfile && (
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-1 right-2 w-10 h-10 bg-accent text-background rounded-full border-4 border-surface flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-xl animate-in zoom-in-50 duration-200"
                >
                  <Camera size={18} />
                </button>
              )}
              <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
              {profile?.isSuperhost && (
                <div className="absolute top-1/2 -right-4 translate-y-4">
                  <div className="bg-accent text-background p-1.5 rounded-full border-4 border-surface shadow-lg">
                    <ShieldCheck size={20} fill="currentColor" />
                  </div>
                </div>
              )}
            </div>

            {editing && isOwnProfile ? (
              <input 
                className="w-full bg-background border border-white/10 rounded-xl px-4 py-2 text-xl font-black text-center mb-2 focus:ring-1 focus:ring-accent outline-none text-text-primary"
                value={editedData.displayName}
                onChange={e => setEditedData({...editedData, displayName: e.target.value})}
                placeholder="Display Name"
              />
            ) : (
              <h2 className="text-3xl font-black text-text-primary mb-1">{hostName}</h2>
            )}

            <div className="flex flex-col items-center mb-6 w-full">
              {editing && isOwnProfile ? (
                <div className="relative w-full">
                  <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-accent" />
                  <input 
                    className="bg-background border border-white/10 rounded-xl pl-9 pr-4 py-2 text-sm font-bold text-center focus:ring-1 focus:ring-accent outline-none w-full text-text-primary"
                    value={editedData.location}
                    onChange={e => setEditedData({...editedData, location: e.target.value})}
                    placeholder="Location"
                  />
                </div>
              ) : (
                <p className="text-sm font-bold text-text-secondary flex items-center gap-2">
                  <MapPin size={14} className="text-accent" /> {profile?.location || 'Location not set'}
                </p>
              )}
              <p className="text-[10px] text-text-secondary uppercase tracking-widest font-black opacity-40 mt-1">
                {profile?.isSuperhost ? 'Superhost • ' : ''}Joined in {getJoiningYear()}
              </p>
            </div>

            <div className="w-full grid grid-cols-3 gap-1 py-6 border-y border-white/5 mb-8">
              <div className="flex flex-col items-center">
                <span className="text-xl font-black text-text-primary">{reviews.length}</span>
                <span className="text-[9px] font-black uppercase tracking-widest text-text-secondary opacity-50">Reviews</span>
              </div>
              <div className="flex flex-col items-center border-x border-white/5">
                <span className="text-xl font-black text-text-primary flex items-center gap-1">
                  {averageRating} <Star size={14} fill="currentColor" className="text-warning mb-1" />
                </span>
                <span className="text-[9px] font-black uppercase tracking-widest text-text-secondary opacity-50">Rating</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xl font-black text-text-primary">{yearsSinceJoin()}</span>
                <span className="text-[9px] font-black uppercase tracking-widest text-text-secondary opacity-50">Years</span>
              </div>
            </div>

            <div className="w-full space-y-4 mb-8 text-left">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center text-success">
                  <Check size={14} strokeWidth={3} />
                </div>
                <span className="text-sm font-bold text-text-primary">Identity Verified</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center text-success">
                  <Check size={14} strokeWidth={3} />
                </div>
                <span className="text-sm font-bold text-text-primary">Response rate: 100%</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center text-success">
                  <Check size={14} strokeWidth={3} />
                </div>
                <span className="text-sm font-bold text-text-primary">Response time: &lt; 1hr</span>
              </div>
            </div>

            {isOwnProfile && (
              <>
                {editing ? (
                  <button onClick={handleSave} className="w-full bg-accent text-background py-4 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-xl shadow-accent/10 mb-3">
                    <Check size={18} /> Save Profile
                  </button>
                ) : (
                  <button onClick={() => setEditing(true)} className="w-full bg-background text-text-primary border border-white/10 py-4 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-white/5 transition-all mb-3">
                    <Edit3 size={18} /> Edit Profile
                  </button>
                )}
              </>
            )}

            {!isOwnProfile && (
              <button 
                onClick={onNavigateInbox}
                className="w-full py-4 bg-accent text-background border border-accent/20 rounded-2xl font-black text-sm uppercase tracking-widest hover:opacity-90 transition-all mb-3 flex items-center justify-center gap-2"
              >
                <MessageSquare size={18} /> Message {firstName}
              </button>
            )}

            <div className="w-full space-y-5 text-left border-t border-white/5 pt-8">
               <div className="flex items-center gap-3 text-text-secondary">
                 <Languages size={18} />
                 {editing && isOwnProfile ? (
                   <input 
                      className="bg-background border border-white/10 rounded-lg px-3 py-1 text-xs focus:ring-1 focus:ring-accent outline-none text-text-primary w-full"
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
                 {editing && isOwnProfile ? (
                   <input 
                      className="bg-background border border-white/10 rounded-lg px-3 py-1 text-xs focus:ring-1 focus:ring-accent outline-none text-text-primary w-full"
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

          {/* CONFIRMED INFO SECTION */}
          <div className="bg-surface rounded-[32px] p-8 mt-8 border border-white/5 shadow-xl">
            <h3 className="text-lg font-bold mb-6 text-text-primary">{firstName}'s Confirmed Info</h3>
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
                {editing && isOwnProfile && (
                  <div className="relative pl-9">
                    <Mail size={12} className="absolute left-10 top-1/2 -translate-y-1/2 text-text-secondary" />
                    <input 
                      className="w-full bg-background border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs focus:ring-1 focus:ring-accent outline-none text-text-primary"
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
                {editing && isOwnProfile && (
                  <div className="relative pl-9">
                    <Phone size={12} className="absolute left-10 top-1/2 -translate-y-1/2 text-text-secondary" />
                    <input 
                      className="w-full bg-background border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs focus:ring-1 focus:ring-accent outline-none text-text-primary"
                      value={editedData.phone}
                      onChange={e => setEditedData({...editedData, phone: e.target.value})}
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* MAIN CONTENT AREA */}
        <div className="lg:col-span-8">
          {/* ABOUT SECTION */}
          <section className="mb-16">
            <h1 className="text-4xl font-black text-text-primary mb-8 tracking-tight">About {firstName}</h1>
            <div className="bg-surface/40 p-1 rounded-2xl">
              {editing && isOwnProfile ? (
                <textarea 
                  className="w-full bg-surface border border-white/10 rounded-2xl p-6 text-base font-medium focus:ring-1 focus:ring-accent outline-none h-40 text-text-primary resize-none"
                  value={editedData.bio}
                  onChange={e => setEditedData({...editedData, bio: e.target.value})}
                  placeholder="Share your hosting philosophy..."
                />
              ) : (
                <p className="text-lg text-text-secondary leading-relaxed font-medium bg-surface rounded-2xl p-6">
                  {profile?.bio || `Add a bio to tell your story to the community.`}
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
              
              {editing && isOwnProfile ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 bg-surface p-6 rounded-3xl border border-white/5 animate-in slide-in-from-top-2 duration-300">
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
                    <div key={cat.id} className="flex items-center gap-2 px-4 py-2 bg-surface border border-white/10 rounded-full text-xs font-bold text-text-secondary hover:text-text-primary transition-all cursor-default">
                      <span>{cat.icon}</span>
                      {cat.label}
                    </div>
                  ))}
                  {userInterests.length === 0 && <span className="text-sm text-text-secondary opacity-40 italic">No interests selected.</span>}
                </div>
              )}
            </div>
          </section>

          {/* LISTINGS SECTION */}
          <section className="mb-16">
            <div className="flex items-center justify-between mb-10">
              <h2 className="text-2xl font-black text-text-primary tracking-tight">{firstName}'s listings</h2>
              <button className="text-sm font-black text-accent hover:underline flex items-center gap-1 uppercase tracking-widest">
                View all ({listings.length}) <ChevronRight size={16} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              {listings.map((prop) => (
                <div key={prop.id} onClick={() => onSelectProperty?.(prop.id)} className="group cursor-pointer">
                  <div className="aspect-[4/3] rounded-[24px] overflow-hidden relative mb-4 shadow-lg bg-surface">
                    <img src={prop.images[0]} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={prop.title} />
                    <button className="absolute top-4 right-4 p-2.5 rounded-full bg-black/20 backdrop-blur-md text-white border border-white/10 hover:bg-white/20 transition-all">
                      <Heart size={18} />
                    </button>
                  </div>
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-text-primary group-hover:text-accent transition-colors">{prop.title}</h3>
                      <p className="text-sm text-text-secondary font-medium">{prop.type}</p>
                      <p className="mt-2 text-text-primary font-bold">
                        ₹{(prop.price.weekday || 5000).toLocaleString('en-IN')} <span className="font-medium text-text-secondary">night</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1 text-sm font-black text-text-primary">
                      <Star size={14} fill="currentColor" className="text-warning mb-0.5" />
                      {prop.rating}
                    </div>
                  </div>
                </div>
              ))}
              {listings.length === 0 && (
                <div className="col-span-2 p-12 border-2 border-dashed border-white/5 rounded-[32px] text-center opacity-40">
                  <Sparkles size={40} className="mx-auto mb-4" />
                  <p className="font-bold">No properties listed yet.</p>
                </div>
              )}
            </div>
          </section>

          {/* REVIEWS SECTION */}
          <section className="border-t border-white/5 pt-16">
            <div className="flex items-center gap-2 text-2xl font-black text-text-primary mb-10 tracking-tight">
              <Star size={24} fill="currentColor" className="text-warning mb-1" />
              <span>{averageRating} Rating • {reviews.length} Reviews</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              {reviews.map((rev) => (
                <div key={rev.id} className="space-y-4 animate-in fade-in duration-500">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-accent/10 border border-white/10">
                      <img 
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${rev.authorName}`} 
                        alt={rev.authorName} 
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-text-primary">{rev.authorName}</h4>
                      <p className="text-[10px] font-black uppercase tracking-widest text-text-secondary opacity-50">
                        {typeof rev.date === 'string' ? rev.date : 'Recently'}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-0.5 text-warning">
                    {[1, 2, 3, 4, 5].map(s => <Star key={s} size={12} fill={s <= (rev as any).rating ? 'currentColor' : 'none'} className={s <= (rev as any).rating ? 'text-warning' : 'text-white/10'} />)}
                  </div>
                  <p className="text-sm text-text-secondary leading-relaxed font-medium italic">
                    "{rev.content}"
                  </p>
                </div>
              ))}
              {reviews.length === 0 && (
                <p className="text-text-secondary font-medium col-span-2 text-center opacity-40 italic">No reviews yet for this host profile.</p>
              )}
            </div>

            {reviews.length > 0 && (
              <button className="mt-16 px-10 py-3.5 border border-white/20 rounded-2xl text-sm font-black uppercase tracking-widest hover:bg-white/5 transition-all text-text-primary">
                Show all {reviews.length} reviews
              </button>
            )}
          </section>
        </div>
      </div>
      
      <div className="mt-20 pt-12 border-t border-white/5 flex items-center justify-center gap-3 text-text-secondary opacity-40 hover:opacity-100 transition-opacity cursor-pointer text-xs font-bold uppercase tracking-widest">
         <EyeOff size={14} /> Report this profile
      </div>
    </div>
  );
};

export default HostProfileView;
