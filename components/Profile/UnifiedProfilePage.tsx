
import React, { useState, useEffect, useRef } from 'react';
import firebase from 'firebase/compat/app';
import { 
  UserProfile, 
  getUserProfile, 
  updateUserProfile,
  getUserReviews, 
  getUserTrips,
  getReviewsGivenByUser,
  UserReview,
  UserTrip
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
  MessageSquare, 
  Loader2, 
  EyeOff,
  Camera,
  Edit3,
  ChevronLeft,
  Calendar,
  History,
  LayoutGrid,
  User as UserIcon,
  Quote,
  AlertTriangle,
  Sparkles,
  Image as ImageIcon
} from 'lucide-react';

interface UnifiedProfilePageProps {
  user: firebase.User;
  targetUid: string;
  onBack: () => void;
  onNavigateInbox: () => void;
  onSelectProperty?: (id: string) => void;
  onSwitchToHost?: () => void;
}

/**
 * Optimized Avatar component that handles loading states 
 * and fallback icons to prevent layout shift and "blank hole" syndrome.
 */
const ProfileAvatar = ({ src, alt, className = "" }: { src: string; alt: string; className?: string }) => {
  const [isImgLoading, setIsImgLoading] = useState(true);
  const [error, setError] = useState(false);

  return (
    <div className={`relative bg-white/5 overflow-hidden ${className}`}>
      {isImgLoading && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-surface/50 backdrop-blur-sm z-10">
          <Loader2 className="w-6 h-6 text-accent animate-spin" />
        </div>
      )}
      {error ? (
        <div className="absolute inset-0 flex items-center justify-center text-text-secondary/20">
          <UserIcon size={40} />
        </div>
      ) : (
        <img 
          src={src} 
          alt={alt} 
          onLoad={() => setIsImgLoading(false)}
          onError={() => { setError(true); setIsImgLoading(false); }}
          className={`w-full h-full object-cover transition-opacity duration-500 ${isImgLoading ? 'opacity-0' : 'opacity-100'}`}
        />
      )}
    </div>
  );
};

const UnifiedProfilePage: React.FC<UnifiedProfilePageProps> = ({ user, targetUid, onBack, onNavigateInbox, onSelectProperty }) => {
  const isOwnProfile = targetUid === user.uid;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [perspective, setPerspective] = useState<'guest' | 'host'>('guest');
  const [listings, setListings] = useState<Property[]>([]);
  const [reviewsReceived, setReviewsReceived] = useState<UserReview[]>([]);
  const [reviewsGiven, setReviewsGiven] = useState<UserReview[]>([]);
  const [trips, setTrips] = useState<UserTrip[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editedData, setEditedData] = useState<Partial<UserProfile>>({});
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchData();
  }, [targetUid]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const profileData = await getUserProfile(targetUid);
      
      if (!profileData) {
        setError("Unable to sync profile data. Please ensure Firestore rules allow public reads.");
      }

      const [l, r, g, t] = await Promise.all([
        getPropertiesByHost(targetUid),
        getUserReviews(targetUid),
        getReviewsGivenByUser(targetUid),
        getUserTrips(targetUid)
      ]);

      setProfile(profileData);
      setListings(l);
      setReviewsReceived(r);
      setReviewsGiven(g);
      setTrips(t);
      setEditedData(profileData || {});
      
      if (l.length > 0 && t.length === 0) {
        setPerspective('host');
      }
    } catch (err: any) {
      console.error("Fetch error:", err);
      setError(err.message || "Matrix synchronization error.");
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isOwnProfile) return;
    const file = e.target.files?.[0];
    if (!file) return;

    // STEP 1: Instant UI update with local Blob URL
    // This removes the perceived delay entirely for the user.
    const localPreviewUrl = URL.createObjectURL(file);
    setProfile(prev => prev ? { ...prev, photoURL: localPreviewUrl } : null);
    setEditedData(prev => ({ ...prev, photoURL: localPreviewUrl }));
    
    setUploading(true);
    try {
      // STEP 2: Background upload to Storage
      const remoteUrl = await uploadProfileImage(user.uid, file);
      
      // STEP 3: Update with the permanent permanent link
      setProfile(prev => prev ? { ...prev, photoURL: remoteUrl } : null);
      setEditedData(prev => ({ ...prev, photoURL: remoteUrl }));
      
      // Ensure the database is synced immediately
      await updateUserProfile(user.uid, { photoURL: remoteUrl });
    } catch (err) {
      console.error("Upload failed", err);
      // Optional: Revert to previous URL if upload fails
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

  if (loading && !profile && !error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-12 h-12 text-accent animate-spin mb-4" />
        <p className="text-text-secondary font-bold animate-pulse">Syncing Matrix Identity...</p>
      </div>
    );
  }

  const hostName = editing ? (editedData.displayName || 'Member') : (profile?.displayName || (error ? 'Unknown User' : 'Member'));
  const guestReviewsReceived = reviewsReceived.filter(r => r.authorRole === 'Host');
  const aggregatedPropertyReviews = listings.flatMap(prop => 
    (prop.reviews || []).map(r => ({
      id: `${prop.id}-${r.authorName}`,
      targetUid: targetUid,
      authorName: r.authorName,
      authorRole: 'Guest',
      content: r.content,
      date: r.date,
      rating: r.rating
    }))
  );
  
  const finalHostReviews = [...reviewsReceived.filter(r => r.authorRole === 'Guest'), ...aggregatedPropertyReviews].sort((a,b) => (b.date > a.date ? 1 : -1));
  const averageRating = reviewsReceived.length > 0 
    ? (reviewsReceived.reduce((acc, r) => acc + (r.rating || 5), 0) / reviewsReceived.length).toFixed(1)
    : 'New';

  const currentPhotoURL = (editing && editedData.photoURL) 
    ? editedData.photoURL 
    : (profile?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${targetUid}`);

  return (
    <div className="animate-in fade-in duration-700 max-w-7xl mx-auto pb-40 px-6 pt-10">
      <div className="flex items-center justify-between mb-12">
        <button onClick={onBack} className="flex items-center gap-2 group text-text-secondary hover:text-text-primary transition-all">
          <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          <span className="font-bold text-sm tracking-tight">Explore</span>
        </button>
      </div>

      {error && !isOwnProfile && (
        <div className="mb-8 p-4 bg-error/10 border border-error/20 rounded-[32px] flex flex-col gap-2 text-error text-sm font-bold shadow-lg animate-in slide-in-from-top-4">
          <div className="flex items-center gap-3">
             <AlertTriangle size={18} />
             <h3 className="font-black uppercase tracking-tight">Sync Access Denied</h3>
          </div>
          <p className="opacity-80 leading-relaxed font-medium">
            {error}
            <br />
            <span className="text-[10px] mt-1 block opacity-50">Please update Firestore rules in the Firebase Console to allow public reads for 'users'.</span>
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-4">
          <div className="bg-surface rounded-[48px] p-10 border border-white/5 shadow-2xl flex flex-col items-center text-center sticky top-24">
            <div className="relative mb-8 group">
              <div 
                className={`w-44 h-44 rounded-full ring-4 ring-background shadow-2xl overflow-hidden relative transition-transform duration-500 hover:scale-[1.02] ${isOwnProfile ? 'cursor-pointer' : ''}`}
                onClick={() => isOwnProfile && fileInputRef.current?.click()}
              >
                <ProfileAvatar 
                  src={currentPhotoURL} 
                  alt={hostName} 
                  className="w-full h-full"
                />
                {uploading && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-[2px] z-20">
                    <Loader2 className="animate-spin text-white w-8 h-8" />
                  </div>
                )}
                {isOwnProfile && (
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity z-10">
                    <Camera size={32} className="text-white" />
                  </div>
                )}
              </div>
              
              {isOwnProfile && (
                <div 
                  className="absolute bottom-2 right-2 w-11 h-11 bg-accent text-background rounded-full border-4 border-surface flex items-center justify-center shadow-xl z-30 cursor-pointer hover:scale-110 active:scale-95 transition-transform"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Camera size={18} strokeWidth={2.5} />
                </div>
              )}
              <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
            </div>

            {editing ? (
              <div className="w-full space-y-4 mb-8">
                <input 
                  className="w-full bg-background border border-white/10 rounded-2xl px-6 py-3.5 text-xl font-black text-center focus:ring-2 focus:ring-accent/40 outline-none text-text-primary"
                  value={editedData.displayName}
                  onChange={e => setEditedData({...editedData, displayName: e.target.value})}
                  placeholder="Your Name"
                />
              </div>
            ) : (
              <div className="mb-8">
                <h2 className="text-4xl font-black text-text-primary mb-2 tracking-tight">{hostName}</h2>
                <p className="text-sm font-bold text-text-secondary flex items-center justify-center gap-2 opacity-60">
                  <MapPin size={14} className="text-accent" /> {profile?.location || 'Digital Nomad'}
                </p>
              </div>
            )}

            <div className="w-full grid grid-cols-3 gap-1 py-8 border-y border-white/5 mb-8">
              <div className="flex flex-col items-center">
                <span className="text-2xl font-black text-text-primary">{reviewsReceived.length}</span>
                <span className="text-[10px] font-black uppercase tracking-widest text-text-secondary opacity-40">Reviews</span>
              </div>
              <div className="flex flex-col items-center border-x border-white/5">
                <span className="text-2xl font-black text-text-primary flex items-center gap-1">
                  {averageRating} <Star size={16} fill="currentColor" className="text-warning mb-1" />
                </span>
                <span className="text-[10px] font-black uppercase tracking-widest text-text-secondary opacity-40">Rating</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-2xl font-black text-text-primary">{trips.length}</span>
                <span className="text-[10px] font-black uppercase tracking-widest text-text-secondary opacity-40">Trips</span>
              </div>
            </div>

            <div className="w-full space-y-6 mb-10 text-left px-2">
              <div className="flex items-center gap-4">
                <div className="w-7 h-7 rounded-lg bg-success/10 flex items-center justify-center text-success border border-success/20">
                  <Check size={16} strokeWidth={4} />
                </div>
                <span className="text-sm font-black text-text-primary tracking-tight">Identity Verified</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-7 h-7 rounded-lg bg-accent/10 flex items-center justify-center text-accent border border-accent/20">
                  <Calendar size={16} strokeWidth={2.5} />
                </div>
                <span className="text-sm font-black text-text-primary tracking-tight">Member since {profile?.travelerSince ? new Date(profile.travelerSince.seconds * 1000).getFullYear() : '2026'}</span>
              </div>
            </div>

            <div className="w-full space-y-3">
              {isOwnProfile ? (
                editing ? (
                  <button onClick={handleSave} className="w-full bg-accent text-background py-5 rounded-[24px] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 hover:opacity-90 transition-all shadow-2xl shadow-accent/20">
                    <Check size={20} /> Save Changes
                  </button>
                ) : (
                  <button 
                    onClick={() => setEditing(true)} 
                    className="w-full bg-white/5 text-text-primary border border-white/10 py-4 rounded-[18px] font-bold text-sm uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-white/10 transition-all shadow-sm"
                  >
                    <Edit3 size={18} /> Edit Profile
                  </button>
                )
              ) : (
                <button 
                  onClick={onNavigateInbox}
                  className="w-full py-5 bg-accent text-background border border-accent/20 rounded-[24px] font-black text-sm uppercase tracking-widest hover:opacity-90 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-accent/20"
                >
                  <MessageSquare size={20} /> Message
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-8">
          <div className="flex justify-center mb-16">
            <div className="inline-flex p-1.5 bg-surface/80 backdrop-blur-xl border border-white/5 rounded-3xl shadow-2xl overflow-hidden">
               <button 
                 onClick={() => setPerspective('guest')}
                 className={`flex items-center gap-3 px-8 py-3.5 rounded-2xl text-sm font-black uppercase tracking-widest transition-all duration-500 ${perspective === 'guest' ? 'bg-accent text-background shadow-lg' : 'text-text-secondary hover:text-text-primary'}`}
               >
                 <UserIcon size={18} /> Guest mode
               </button>
               <button 
                 onClick={() => setPerspective('host')}
                 className={`flex items-center gap-3 px-8 py-3.5 rounded-2xl text-sm font-black uppercase tracking-widest transition-all duration-500 ${perspective === 'host' ? 'bg-interactive text-background shadow-lg' : 'text-text-secondary hover:text-text-primary'}`}
               >
                 <LayoutGrid size={18} /> Host mode
               </button>
            </div>
          </div>

          <section className="mb-16 animate-in slide-in-from-bottom-4 duration-700">
            <h1 className="text-4xl font-black text-text-primary mb-8 tracking-tighter">Genesis & Philosophy</h1>
            <div className="bg-surface/30 p-1.5 rounded-[32px] border border-white/5">
              {editing && isOwnProfile ? (
                <textarea 
                  className="w-full bg-surface border-none rounded-[28px] p-8 text-lg font-medium focus:ring-0 outline-none h-48 text-text-primary resize-none shadow-inner leading-relaxed"
                  value={editedData.bio}
                  onChange={e => setEditedData({...editedData, bio: e.target.value})}
                  placeholder="Narrate your journey..."
                />
              ) : (
                <p className="text-xl text-text-secondary leading-relaxed font-medium bg-surface rounded-[28px] p-8 italic">
                  "{profile?.bio || `This traveler hasn't shared their story yet. They are likely too busy exploring the intelligent dimensions of the world.`}"
                </p>
              )}
            </div>
          </section>

          <div className="animate-in fade-in slide-in-from-bottom-6 duration-1000">
            {perspective === 'guest' ? (
              <div className="space-y-16">
                 <section>
                    <div className="flex items-center justify-between mb-10">
                      <h2 className="text-3xl font-black text-text-primary tracking-tight flex items-center gap-4">
                        <History size={24} className="text-accent" /> Expeditions
                      </h2>
                      <span className="text-xs font-black text-text-secondary uppercase tracking-widest opacity-40">{trips.length} Visited</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                       {trips.length > 0 ? trips.map(trip => (
                         <div key={trip.id} className="bg-surface/50 rounded-[40px] overflow-hidden group border border-white/5 hover:border-accent/20 transition-all duration-500 shadow-xl cursor-pointer" onClick={() => onSelectProperty?.(trip.id || '')}>
                            <div className="h-56 relative overflow-hidden">
                              <img src={trip.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" alt="" />
                              <div className="absolute top-4 left-4 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full text-[10px] font-black text-white uppercase tracking-widest">
                                {trip.date}
                              </div>
                            </div>
                            <div className="p-8">
                               <h3 className="font-black text-xl mb-1 text-text-primary group-hover:text-accent transition-colors">{trip.propertyTitle}</h3>
                               <p className="text-sm text-text-secondary font-medium flex items-center gap-1.5 opacity-60">
                                 <MapPin size={14} /> {trip.location}
                               </p>
                            </div>
                         </div>
                       )) : (
                         <div className="col-span-2 p-16 border-2 border-dashed border-white/5 rounded-[48px] text-center bg-white/[0.01]">
                            <History size={48} className="mx-auto mb-6 text-text-secondary opacity-20" />
                            <p className="text-lg font-black text-text-secondary opacity-40">No expeditions logged in the matrix yet.</p>
                         </div>
                       )}
                    </div>
                 </section>

                 <section>
                    <h2 className="text-3xl font-black text-text-primary mb-10 tracking-tight flex items-center gap-4">
                      <Star size={24} className="text-warning" /> Feedback for Guest
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                       {guestReviewsReceived.length > 0 ? guestReviewsReceived.map(rev => (
                         <div key={rev.id} className="space-y-5 animate-in fade-in duration-500">
                            <div className="flex items-center gap-4">
                              <div className="w-14 h-14 rounded-2xl bg-white/5 overflow-hidden border border-white/10 shadow-lg">
                                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${rev.authorName}`} alt="" className="w-full h-full object-cover" />
                              </div>
                              <div>
                                <h4 className="font-black text-base text-text-primary">{rev.authorName}</h4>
                                <p className="text-[10px] font-black uppercase tracking-widest text-text-secondary opacity-50">{rev.authorRole} • Reviewer</p>
                              </div>
                            </div>
                            <p className="text-lg text-text-secondary leading-relaxed font-medium italic opacity-80">
                              "{rev.content}"
                            </p>
                         </div>
                       )) : (
                        <p className="text-text-secondary text-lg font-medium opacity-30 italic col-span-2 text-center">No host feedback shared for this guest profile yet.</p>
                       )}
                    </div>
                 </section>
              </div>
            ) : (
              <div className="space-y-16">
                 <section>
                    <div className="flex items-center justify-between mb-10">
                      <h2 className="text-3xl font-black text-text-primary tracking-tight flex items-center gap-4">
                        <LayoutGrid size={24} className="text-interactive" /> Listed properties
                      </h2>
                      <span className="text-xs font-black text-text-secondary uppercase tracking-widest opacity-40">{listings.length} Listings</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                       {listings.length > 0 ? listings.map(prop => (
                         <div key={prop.id} className="bg-surface/50 rounded-[40px] overflow-hidden group border border-white/5 hover:border-interactive/20 transition-all duration-500 shadow-xl cursor-pointer" onClick={() => onSelectProperty?.(prop.id)}>
                            <div className="h-56 relative overflow-hidden">
                              <img src={prop.images[0]} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" alt="" />
                              <div className="absolute top-4 right-4 bg-interactive text-background px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-xl">
                                Active
                              </div>
                            </div>
                            <div className="p-8">
                               <div className="flex justify-between items-start mb-2">
                                  <h3 className="font-black text-xl text-text-primary group-hover:text-interactive transition-colors">{prop.title}</h3>
                                  <div className="flex items-center gap-1 font-black text-sm">
                                    <Star size={14} fill="currentColor" className="text-warning" />
                                    {prop.rating}
                                  </div>
                               </div>
                               <p className="text-sm text-text-secondary font-medium opacity-60">{prop.type} in {prop.location}</p>
                            </div>
                         </div>
                       )) : (
                        <div className="col-span-2 p-16 border-2 border-dashed border-white/5 rounded-[48px] text-center bg-white/[0.01]">
                          <Sparkles size={48} className="mx-auto mb-6 text-text-secondary opacity-20" />
                          <p className="text-lg font-black text-text-secondary opacity-40">No properties currently hosted under this ID.</p>
                        </div>
                       )}
                    </div>
                 </section>

                 <section>
                    <h2 className="text-3xl font-black text-text-primary mb-10 tracking-tight flex items-center gap-4">
                      <Star size={24} className="text-warning" /> Hospitality Feedback
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                       {finalHostReviews.length > 0 ? finalHostReviews.map(rev => (
                         <div key={rev.id || Math.random()} className="space-y-5 animate-in fade-in duration-500">
                            <div className="flex items-center gap-4">
                              <div className="w-14 h-14 rounded-2xl bg-white/5 overflow-hidden border border-white/10 shadow-lg">
                                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${rev.authorName}`} alt="" className="w-full h-full object-cover" />
                              </div>
                              <div>
                                <h4 className="font-black text-base text-text-primary">{rev.authorName}</h4>
                                <p className="text-[10px] font-black uppercase tracking-widest text-text-secondary opacity-50">Guest Review</p>
                              </div>
                            </div>
                            <div className="flex gap-0.5">
                               {[...Array(5)].map((_, i) => <Star key={i} size={12} fill={i < (rev.rating || 5) ? 'currentColor' : 'none'} className={i < (rev.rating || 5) ? 'text-warning' : 'text-white/10'} />)}
                            </div>
                            <p className="text-lg text-text-secondary leading-relaxed font-medium italic opacity-80">
                              "{rev.content}"
                            </p>
                         </div>
                       )) : (
                        <p className="text-text-secondary text-lg font-medium opacity-30 italic col-span-2 text-center">No hospitality feedback recorded for this host in this epoch.</p>
                       )}
                    </div>
                 </section>
              </div>
            )}
          </div>
        </div>
      </div>
      
      <div className="mt-40 pt-16 border-t border-white/5 flex flex-col items-center gap-6 opacity-30 hover:opacity-100 transition-opacity">
         <button className="flex items-center gap-3 text-xs font-black uppercase tracking-[0.4em] text-text-secondary hover:text-error transition-colors">
            <EyeOff size={16} /> Secure Anonymization Protocol
         </button>
         <div className="w-32 h-1 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-accent w-1/3 animate-pulse"></div>
         </div>
      </div>
    </div>
  );
};

export default UnifiedProfilePage;
