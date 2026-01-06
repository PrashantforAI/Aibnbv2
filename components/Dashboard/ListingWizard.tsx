
import React, { useState, useEffect, useRef } from 'react';
import firebase from 'firebase/compat/app';
import { 
  X, 
  ChevronRight, 
  ChevronLeft, 
  Home, 
  MapPin, 
  Users, 
  Bed, 
  Bath, 
  Wifi, 
  Wind, 
  Utensils, 
  Car, 
  Monitor, 
  Key,
  IndianRupee,
  Sparkles,
  ShieldCheck,
  Check,
  Image as ImageIcon,
  Loader2,
  Plus,
  Minus,
  Navigation,
  Clock,
  Waves,
  Dog,
  Gamepad2,
  Lock,
  Zap,
  Coffee,
  Refrigerator,
  Tv,
  Music,
  Trash2,
  Flame,
  Camera,
  Coins,
  Wand2,
  Bold,
  Italic,
  List,
  Link,
  Target
} from 'lucide-react';
import { createProperty, updateProperty, Property } from '../../services/propertyService';
import { getGeminiResponse } from '../../services/geminiService';
import { uploadPropertyImage } from '../../services/storageService';

interface ListingWizardProps {
  user: firebase.User;
  onClose: () => void;
  onSuccess: () => void;
  propertyToEdit?: Property;
}

const PROPERTY_TYPES = ["Villa", "Apartment", "Homestay", "Farmhouse", "Cottage", "Condo"];

const SERVICE_OPTIONS = [
  { id: 'petFriendly', label: 'Pet Friendly', icon: Dog, options: ['Yes', 'No'] },
  { id: 'pool', label: 'Swimming Pool', icon: Waves, options: ['Private', 'Shared', 'NA'] },
  { id: 'heatedPool', label: 'Heated Pool', icon: Flame, options: ['Yes', 'No'] },
  { id: 'parking', label: 'Parking Available', icon: Car, options: ['Yes', 'No'] },
  { id: 'caretaker', label: 'Caretaker', icon: ShieldCheck, options: ['Yes', 'No'] },
  { id: 'chef', label: 'Chef Available', icon: Utensils, options: ['Yes', 'No'] },
  { id: 'kitchen', label: 'Kitchen Available', icon: Coffee, options: ['Fully equipped', 'Only re-heat', 'NA'] },
  { id: 'meals', label: 'Meals Available', icon: Utensils, options: ['Yes', 'No'] },
  { id: 'turf', label: 'Turf', icon: Zap, options: ['Yes', 'No'] },
  { id: 'theatre', label: 'Private Theatre', icon: Tv, options: ['Yes', 'No'] },
  { id: 'gym', label: 'Gym', icon: Monitor, options: ['Private', 'Shared', 'NA'] },
];

const AMENITY_CATEGORIES = {
  basics: ["Wifi", "TV", "Bluetooth speaker", "Microwave", "Induction cooking", "Water purifier", "Refridgerator", "Air purifier", "AC in living area"],
  dining: ["Crockery", "Kettle", "Toaster", "Dining Table", "Cutlery"],
  bedroom: ["AC in rooms", "King-size beds", "Wardrobe", "Vanity mirror", "Reading lamps", "Heater", "Clothes drying rack", "Iron", "Hangers", "Ceiling fan"],
  bathroom: ["Bath towel", "Shampoo", "Shower soap/gel", "Handwash", "Hand towel", "Bathtub", "Jacuzzi", "Western commode", "Geyser", "Hair dryer"],
  property: ["Gazebo", "Garden area", "Hammock", "Bar area", "Private patio", "Balcony", "Terrace"],
  fun: ["Kid's play area", "Pool table", "Table tennis", "Foosball", "Board games"],
  safety: ["Fire extinguisher", "First aid kit", "CCTV"]
};

const markdownToHtml = (text: string) => {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')
    .replace(/\*(.*?)\*/g, '<i>$1</i>')
    .replace(/__(.*?)__/g, '<b>$1</b>')
    .replace(/_(.*?)_/g, '<i>$1</i>');
};

const RichTextEditor = ({ value, onChange, placeholder }: { value: string, onChange: (val: string) => void, placeholder: string }) => {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const execCommand = (command: string) => {
    document.execCommand(command, false);
    editorRef.current?.focus();
  };

  return (
    <div className="w-full bg-white/[0.02] border border-white/10 rounded-[32px] overflow-hidden flex flex-col focus-within:ring-2 focus-within:ring-accent/40 transition-all shadow-inner relative">
      <div className="flex items-center gap-1 p-3 border-b border-white/5 bg-white/[0.01]">
        <button type="button" onClick={() => execCommand('bold')} className="p-2.5 hover:bg-white/10 rounded-xl text-text-secondary hover:text-accent transition-all active:scale-90" title="Bold"><Bold size={18} /></button>
        <button type="button" onClick={() => execCommand('italic')} className="p-2.5 hover:bg-white/10 rounded-xl text-text-secondary hover:text-accent transition-all active:scale-90" title="Italic"><Italic size={18} /></button>
        <div className="w-px h-5 bg-white/10 mx-1"></div>
        <button type="button" onClick={() => execCommand('insertUnorderedList')} className="p-2.5 hover:bg-white/10 rounded-xl text-text-secondary hover:text-accent transition-all active:scale-90" title="Bullet List"><List size={18} /></button>
      </div>
      <div 
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        className="flex-1 p-8 text-base font-medium min-h-[220px] outline-none text-text-primary overflow-y-auto max-h-[400px]"
        style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
      />
      {(!value || value === '<br>' || value === '') && (
        <div className="absolute top-[84px] left-8 pointer-events-none text-text-secondary/30 text-base font-medium italic">{placeholder}</div>
      )}
    </div>
  );
};

// Fix: Use React.FC to handle reserved 'key' prop and ensure types are explicitly string
const WizardImage: React.FC<{ src: string; onRemove: () => void }> = ({ src, onRemove }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  return (
    <div className="aspect-square rounded-2xl overflow-hidden relative group border border-white/10 bg-white/[0.03]">
      {loading && !error && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="w-5 h-5 text-text-secondary animate-spin" />
        </div>
      )}
      {error ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-text-secondary/20">
          <ImageIcon size={20} />
          <span className="text-[8px] font-black uppercase mt-1">Error</span>
        </div>
      ) : (
        <img 
          src={src} 
          className={`w-full h-full object-cover transition-opacity duration-500 ${loading ? 'opacity-0' : 'opacity-100'}`} 
          alt="Property" 
          onLoad={() => setLoading(false)}
          onError={() => { setError(true); setLoading(false); }}
        />
      )}
      <button 
        onClick={onRemove}
        className="absolute top-2 right-2 p-1.5 bg-error/80 backdrop-blur-md text-white rounded-lg opacity-0 group-hover:opacity-100 transition-all hover:scale-110 active:scale-95"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
};

interface ImageItem {
  url: string;
  file?: File;
}

const ListingWizard: React.FC<ListingWizardProps> = ({ user, onClose, onSuccess, propertyToEdit }) => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [mapsLink, setMapsLink] = useState('');
  const [extractLoading, setExtractLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [imageItems, setImageItems] = useState<ImageItem[]>(
    propertyToEdit?.images
      .filter(url => url && !url.startsWith('blob:'))
      .map(url => ({ url })) || []
  );

  const [formData, setFormData] = useState<any>({
    title: propertyToEdit?.title || '',
    type: propertyToEdit?.type || 'Villa',
    address: propertyToEdit?.address || { street: '', city: '', state: '', county: 'India', pinCode: '', gps: null },
    price: propertyToEdit?.price || { weekday: 5000, weekend: 7500, securityDeposit: 2000, cleaningFee: 500 },
    stats: propertyToEdit?.stats || { guests: { base: 2, max: 4 }, bedrooms: 1, beds: 1, baths: 1 },
    services: propertyToEdit?.services || SERVICE_OPTIONS.reduce((acc, s) => ({ ...acc, [s.id]: { available: false, type: s.options[0], isChargeable: false, chargeAmount: 0 } }), {}),
    amenities: propertyToEdit?.amenities || { basics: [], dining: [], bedroom: [], bathroom: [], property: [], fun: [], safety: [] },
    policies: propertyToEdit?.policies || {
      checkIn: '14:00',
      checkOut: '11:00',
      cancellation: 'Flexible',
      smoking: false,
      parties: false,
      quiteHours: { from: '22:00', to: '08:00' },
      poolTimings: { from: '08:00', to: '20:00' },
      depositRefund: 'During check-out'
    },
    description: propertyToEdit?.description || ''
  });

  const nextStep = () => setStep(s => Math.min(s + 1, 7));
  const prevStep = () => setStep(s => Math.max(s - 1, 1));

  /**
   * Automatically extracts coordinates from a Google Maps URL
   * Handles patterns like @lat,lng found in the search string
   */
  const handleExtractCoordinates = () => {
    if (!mapsLink.trim()) return;
    setExtractLoading(true);
    
    // Simulate extraction processing
    setTimeout(() => {
      // Regex to find @lat,lng sequence
      const coordRegex = /@(-?\d+\.\d+),(-?\d+\.\d+)/;
      const match = mapsLink.match(coordRegex);

      if (match && match.length >= 3) {
        const lat = parseFloat(match[1]);
        const lng = parseFloat(match[2]);
        setFormData((prev: any) => ({
          ...prev,
          address: { ...prev.address, gps: { lat, lng } }
        }));
        setMapsLink(''); // Clear link after successful extraction
      } else {
        alert("Unable to detect coordinates in this link. Please ensure you share the full browser URL from Google Maps (including the @ symbol).");
      }
      setExtractLoading(false);
    }, 1200);
  };

  const generateAIDescription = async () => {
    setIsGenerating(true);
    try {
      const amenitiesList = Object.values(formData.amenities).flat().join(', ');
      const servicesList = Object.entries(formData.services).filter(([_, s]: [any, any]) => s.available).map(([id, _]) => id).join(', ');
      const prompt = `Generate a high-end, premium, and SEO-optimized property description for a ${formData.type} listing named "${formData.title}" located in ${formData.address.city}, ${formData.address.state}. 
      Key Features: ${amenitiesList}, ${servicesList}. Layout: ${formData.stats.bedrooms} bedrooms, ${formData.stats.beds} beds, ${formData.stats.baths} bathrooms. Guests: up to ${formData.stats.guests.max}.
      Instructions: Use HTML tags for formatting: wrap key names in <b> tags and emotional highlights in <i> tags. If you use markdown syntax like **, please convert it to HTML <b>.`;
      const aiResponse = await getGeminiResponse(prompt);
      const formattedResponse = markdownToHtml(aiResponse);
      setFormData((prev: any) => ({ ...prev, description: formattedResponse }));
    } catch (error) {
      console.error("AI Generation failed:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      // Fix: Cast f to File to ensure URL.createObjectURL accepts it as a Blob
      const newItems = Array.from(files).map((f: File) => ({
        url: URL.createObjectURL(f),
        file: f
      }));
      setImageItems(prev => [...prev, ...newItems]);
    }
  };

  const removeImage = (index: number) => {
    setImageItems(prev => prev.filter((_, i) => i !== index));
  };

  const toggleAmenity = (category: string, item: string) => {
    setFormData((prev: any) => {
      const current = prev.amenities[category] || [];
      const updated = current.includes(item) ? current.filter((i: string) => i !== item) : [...current, item];
      return { ...prev, amenities: { ...prev.amenities, [category]: updated } };
    });
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const finalPropertyId = propertyToEdit?.id || `prop-${Date.now()}`;
      const uploadedUrls: string[] = [];

      for (const item of imageItems) {
        if (item.file) {
          const remoteUrl = await uploadPropertyImage(finalPropertyId, item.file);
          uploadedUrls.push(remoteUrl);
        } else {
          uploadedUrls.push(item.url);
        }
      }

      const payload = {
        ...formData,
        id: finalPropertyId,
        images: uploadedUrls,
        location: `${formData.address.city}, ${formData.address.state}`,
        host: {
          uid: user.uid,
          name: user.displayName || 'Premium Host',
          avatar: user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`,
          description: propertyToEdit?.host?.description || "",
          isSuperhost: propertyToEdit?.host?.isSuperhost || false
        }
      };

      if (propertyToEdit) {
        await updateProperty(propertyToEdit.id, payload);
      } else {
        await createProperty(payload);
      }
      onSuccess();
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getStepTitle = () => {
    switch (step) {
      case 1: return "Identity & Location";
      case 2: return "Space & Capacity";
      case 3: return "Services & Amenities";
      case 4: return "Financials & Rates";
      case 5: return "Rules & Protocols";
      case 6: return "Inventory Checklist";
      case 7: return "Narration & Media";
      default: return "";
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-background/90 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-surface w-full max-w-5xl h-[850px] rounded-[48px] border border-white/10 shadow-[0_80px_160px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col relative animate-in zoom-in-95 duration-500">
        <div className="absolute top-0 left-0 right-0 h-2 bg-white/5 z-10">
          <div className="h-full bg-gradient-to-r from-accent to-magic transition-all duration-1000 ease-out shadow-[0_0_30px_rgba(79,195,247,0.6)]" style={{ width: `${(step / 7) * 100}%` }} />
        </div>
        <div className="px-12 py-10 flex items-center justify-between border-b border-white/5 shrink-0 bg-white/[0.01]">
          <div>
            <h2 className="text-3xl font-black text-text-primary tracking-tighter">{propertyToEdit ? "Edit " : "Launch "}{getStepTitle()}</h2>
            <p className="text-[10px] text-accent font-black uppercase tracking-[0.4em] mt-2">Matrix Phase {step} / 7</p>
          </div>
          <button onClick={onClose} className="w-12 h-12 flex items-center justify-center bg-white/5 hover:bg-error/20 hover:text-error rounded-2xl transition-all"><X size={24} /></button>
        </div>
        <div className="flex-1 overflow-y-auto no-scrollbar p-12">
          {step === 1 && (
            <div className="space-y-12 animate-in slide-in-from-right-8 duration-700">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-4">
                  <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary">Property Type</label>
                  <div className="grid grid-cols-2 gap-3">
                    {PROPERTY_TYPES.map(t => (
                      <button key={t} onClick={() => setFormData({...formData, type: t})} className={`py-4 rounded-2xl border font-bold text-sm transition-all ${formData.type === t ? 'bg-accent/10 border-accent text-accent shadow-lg shadow-accent/5' : 'bg-white/5 border-white/5 text-text-secondary hover:border-white/20'}`}>{t}</button>
                    ))}
                  </div>
                </div>
                <div className="space-y-4">
                  <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary">Public Listing Name</label>
                  <input type="text" placeholder="e.g. The Silver Oak Villa" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl py-5 px-6 text-sm focus:ring-2 focus:ring-accent/40 outline-none text-text-primary font-bold transition-all" />
                </div>
              </div>
              <div className="bg-white/[0.02] border border-white/5 rounded-[32px] p-8 space-y-6">
                 <h3 className="text-lg font-black flex items-center gap-3"><MapPin className="text-accent" /> Geographical Data</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <input placeholder="Street Address" value={formData.address.street} onChange={e => setFormData({...formData, address: {...formData.address, street: e.target.value}})} className="bg-white/5 border border-white/10 rounded-xl p-4 text-sm" />
                    <input placeholder="City" value={formData.address.city} onChange={e => setFormData({...formData, address: {...formData.address, city: e.target.value}})} className="bg-white/5 border border-white/10 rounded-xl p-4 text-sm" />
                    <input placeholder="State" value={formData.address.state} onChange={e => setFormData({...formData, address: {...formData.address, state: e.target.value}})} className="bg-white/5 border border-white/10 rounded-xl p-4 text-sm" />
                    <input placeholder="India" disabled className="bg-white/5 border border-white/10 rounded-xl p-4 text-sm opacity-50" />
                    <input placeholder="Pin Code" value={formData.address.pinCode} onChange={e => setFormData({...formData, address: {...formData.address, pinCode: e.target.value}})} className="bg-white/5 border border-white/10 rounded-xl p-4 text-sm" />
                    
                    {/* Maps Integration Area */}
                    <div className="flex flex-col gap-3">
                       <div className="relative group">
                          <Link size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary/40 group-focus-within:text-accent" />
                          <input 
                            type="text"
                            placeholder="Paste Google Maps link..."
                            value={mapsLink}
                            onChange={e => setMapsLink(e.target.value)}
                            className="w-full bg-accent/5 border border-dashed border-accent/20 rounded-xl p-4 pl-10 text-xs font-bold text-accent placeholder:text-accent/30 outline-none focus:ring-1 focus:ring-accent/40"
                          />
                       </div>
                       <button 
                        onClick={handleExtractCoordinates}
                        disabled={extractLoading || !mapsLink}
                        className="flex items-center justify-center gap-3 bg-accent text-background rounded-xl p-4 text-xs font-black hover:opacity-90 disabled:opacity-30 transition-all active:scale-95 shadow-lg shadow-accent/10"
                       >
                         {extractLoading ? <Loader2 size={16} className="animate-spin" /> : <><Target size={16} /> Sync Precise GPS Coordinates</>}
                       </button>
                    </div>
                 </div>

                 {formData.address.gps && (
                    <div className="mt-4 p-4 bg-success/10 border border-success/20 rounded-2xl flex items-center justify-between animate-in zoom-in-95 duration-300">
                       <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-success/20 flex items-center justify-center text-success">
                             <Check size={14} strokeWidth={4} />
                          </div>
                          <div>
                             <p className="text-[10px] font-black text-success uppercase tracking-widest leading-none">GPS Verified</p>
                             <p className="text-xs font-bold text-text-primary mt-1 opacity-70">
                               Lat: {formData.address.gps.lat.toFixed(6)}, Lng: {formData.address.gps.lng.toFixed(6)}
                             </p>
                          </div>
                       </div>
                       <button 
                        onClick={() => setFormData({...formData, address: {...formData.address, gps: null}})}
                        className="text-[10px] font-black uppercase text-error hover:underline px-4"
                       >
                         Reset
                       </button>
                    </div>
                 )}
              </div>
            </div>
          )}
          {step === 2 && (
            <div className="space-y-12 animate-in slide-in-from-right-8 duration-700">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  {[
                    { label: 'Bedrooms', field: 'bedrooms', icon: Home },
                    { label: 'Beds', field: 'beds', icon: Bed },
                    { label: 'Bathrooms', field: 'baths', icon: Bath },
                    { label: 'Base Guests', field: 'guests.base', icon: Users },
                    { label: 'Max Guests', field: 'guests.max', icon: Users },
                  ].map((item: any) => {
                    const value = item.field.includes('.') ? formData.stats.guests[item.field.split('.')[1]] : formData.stats[item.field];
                    return (
                      <div key={item.field} className="flex items-center justify-between bg-white/[0.02] p-8 rounded-[32px] border border-white/5 hover:border-white/10 transition-all">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center text-accent"><item.icon size={24} /></div>
                          <span className="font-black text-text-primary tracking-tight">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-6">
                           <button onClick={() => {
                             if (item.field.includes('.')) {
                               const sub = item.field.split('.')[1];
                               setFormData({...formData, stats: {...formData.stats, guests: {...formData.stats.guests, [sub]: Math.max(1, formData.stats.guests[sub]-1)}}})
                             } else {
                               setFormData({...formData, stats: {...formData.stats, [item.field]: Math.max(1, formData.stats[item.field]-1)}})
                             }
                           }} className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5"><Minus size={18} /></button>
                           <span className="text-2xl font-black w-8 text-center">{value}</span>
                           <button onClick={() => {
                             if (item.field.includes('.')) {
                               const sub = item.field.split('.')[1];
                               setFormData({...formData, stats: {...formData.stats, guests: {...formData.stats.guests, [sub]: formData.stats.guests[sub]+1}}})
                             } else {
                               setFormData({...formData, stats: {...formData.stats, [item.field]: formData.stats[item.field]+1}})
                             }
                           }} className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5"><Plus size={18} /></button>
                        </div>
                      </div>
                    )
                  })}
               </div>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-12 animate-in slide-in-from-right-8 duration-700">
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {SERVICE_OPTIONS.map(service => {
                    const current = formData.services[service.id];
                    return (
                      <div key={service.id} className={`p-6 rounded-[32px] border transition-all ${current.available ? 'bg-accent/5 border-accent/40' : 'bg-white/[0.02] border-white/5 opacity-60'}`}>
                         <div className="flex items-center justify-between mb-6">
                            <service.icon size={24} className={current.available ? 'text-accent' : 'text-text-secondary'} />
                            <div className="flex bg-background rounded-full p-1 border border-white/5">
                               <button onClick={() => setFormData({...formData, services: {...formData.services, [service.id]: {...current, available: true}}})} className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase transition-all ${current.available ? 'bg-accent text-background' : 'text-text-secondary'}`}>Yes</button>
                               <button onClick={() => setFormData({...formData, services: {...formData.services, [service.id]: {...current, available: false}}})} className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase transition-all ${!current.available ? 'bg-error text-white' : 'text-text-secondary'}`}>No</button>
                            </div>
                         </div>
                         <h4 className="font-black text-sm mb-4">{service.label}</h4>
                         {current.available && (
                           <div className="space-y-4 animate-in fade-in duration-300">
                              <select value={current.type} onChange={e => setFormData({...formData, services: {...formData.services, [service.id]: {...current, type: e.target.value}}})} className="w-full bg-background border border-white/10 rounded-xl p-3 text-xs font-bold outline-none">
                                {service.options.map(o => <option key={o}>{o}</option>)}
                              </select>
                              <div className="flex items-center justify-between bg-background p-2 px-4 rounded-xl border border-white/5">
                                 <span className="text-[10px] font-black uppercase tracking-widest">Pricing</span>
                                 <div className="flex gap-2">
                                    <button onClick={() => setFormData({...formData, services: {...formData.services, [service.id]: {...current, isChargeable: false}}})} className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase transition-all ${!current.isChargeable ? 'bg-success text-white' : 'text-text-secondary'}`}>Free</button>
                                    <button onClick={() => setFormData({...formData, services: {...formData.services, [service.id]: {...current, isChargeable: true}}})} className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase transition-all ${current.isChargeable ? 'bg-warning text-background' : 'text-text-secondary'}`}>Paid</button>
                                 </div>
                              </div>
                           </div>
                         )}
                      </div>
                    )
                  })}
               </div>
            </div>
          )}
          {step === 4 && (
            <div className="space-y-12 animate-in slide-in-from-right-8 duration-700">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary">Weekday Rate (INR)</label>
                    <div className="relative">
                       <IndianRupee size={18} className="absolute left-6 top-1/2 -translate-y-1/2 text-accent" />
                       <input type="number" value={formData.price.weekday} onChange={e => setFormData({...formData, price: {...formData.price, weekday: Number(e.target.value)}})} className="w-full bg-white/[0.02] border border-white/10 rounded-3xl p-6 pl-16 text-2xl font-black focus:ring-2 focus:ring-accent/40 outline-none" />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary">Weekend Rate (INR)</label>
                    <div className="relative">
                       <IndianRupee size={18} className="absolute left-6 top-1/2 -translate-y-1/2 text-accent" />
                       <input type="number" value={formData.price.weekend} onChange={e => setFormData({...formData, price: {...formData.price, weekend: Number(e.target.value)}})} className="w-full bg-white/[0.02] border border-white/10 rounded-3xl p-6 pl-16 text-2xl font-black focus:ring-2 focus:ring-accent/40 outline-none" />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary">Security Deposit (Refundable)</label>
                    <input type="number" value={formData.price.securityDeposit} onChange={e => setFormData({...formData, price: {...formData.price, securityDeposit: Number(e.target.value)}})} className="w-full bg-white/[0.02] border border-white/10 rounded-3xl p-6 text-xl font-black focus:ring-2 focus:ring-accent/40 outline-none" />
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary">Cleaning Fees</label>
                    <input type="number" value={formData.price.cleaningFee} onChange={e => setFormData({...formData, price: {...formData.price, cleaningFee: Number(e.target.value)}})} className="w-full bg-white/[0.02] border border-white/10 rounded-3xl p-6 text-xl font-black focus:ring-2 focus:ring-accent/40 outline-none" />
                  </div>
               </div>
               {Object.keys(formData.services).some(k => formData.services[k].isChargeable) && (
                 <div className="mt-12 space-y-8 p-10 bg-warning/5 border border-warning/10 rounded-[40px] animate-in slide-in-from-bottom-4 duration-500">
                    <h3 className="text-xl font-black text-warning flex items-center gap-3"><Zap /> Premium Service Charges</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                       {Object.keys(formData.services).filter(k => formData.services[k].isChargeable).map(key => (
                         <div key={key} className="bg-background/40 p-4 rounded-2xl border border-white/5 flex items-center justify-between">
                            <span className="text-xs font-bold text-text-secondary">{SERVICE_OPTIONS.find(s => s.id === key)?.label} Fee</span>
                            <div className="relative w-32">
                               <IndianRupee size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-warning" />
                               <input type="number" value={formData.services[key].chargeAmount} onChange={e => setFormData({...formData, services: {...formData.services, [key]: {...formData.services[key], chargeAmount: Number(e.target.value)}}})} className="bg-background border border-warning/20 rounded-xl p-2 pl-8 text-xs font-black w-full" />
                            </div>
                         </div>
                       ))}
                    </div>
                 </div>
               )}
            </div>
          )}
          {step === 5 && (
            <div className="space-y-12 animate-in slide-in-from-right-8 duration-700">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-6">
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-accent">Timing Protocol</h3>
                    <div className="grid grid-cols-2 gap-4">
                       <div className="bg-white/[0.02] p-6 rounded-3xl border border-white/5">
                          <label className="text-[9px] font-black uppercase tracking-widest text-text-secondary block mb-2">Check-in</label>
                          <input type="time" value={formData.policies.checkIn} onChange={e => setFormData({...formData, policies: {...formData.policies, checkIn: e.target.value}})} className="bg-background p-2 rounded-lg text-lg font-black w-full" />
                       </div>
                       <div className="bg-white/[0.02] p-6 rounded-3xl border border-white/5">
                          <label className="text-[9px] font-black uppercase tracking-widest text-text-secondary block mb-2">Check-out</label>
                          <input type="time" value={formData.policies.checkOut} onChange={e => setFormData({...formData, policies: {...formData.policies, checkOut: e.target.value}})} className="bg-background p-2 rounded-lg text-lg font-black w-full" />
                       </div>
                    </div>
                    <div className="bg-white/[0.02] p-8 rounded-[32px] border border-white/5 space-y-6">
                       <div className="flex items-center justify-between">
                          <span className="text-sm font-bold">Smoking Allowed</span>
                          <button onClick={() => setFormData({...formData, policies: {...formData.policies, smoking: !formData.policies.smoking}})} className={`w-14 h-8 rounded-full transition-all relative ${formData.policies.smoking ? 'bg-success' : 'bg-white/10'}`}><div className={`absolute top-1 w-6 h-6 rounded-full bg-white transition-all ${formData.policies.smoking ? 'left-7' : 'left-1'}`} /></button>
                       </div>
                       <div className="flex items-center justify-between">
                          <span className="text-sm font-bold">Parties Allowed</span>
                          <button onClick={() => setFormData({...formData, policies: {...formData.policies, parties: !formData.policies.parties}})} className={`w-14 h-8 rounded-full transition-all relative ${formData.policies.parties ? 'bg-success' : 'bg-white/10'}`}><div className={`absolute top-1 w-6 h-6 rounded-full bg-white transition-all ${formData.policies.parties ? 'left-7' : 'left-1'}`} /></button>
                       </div>
                    </div>
                    <div className="bg-white/[0.02] p-8 rounded-[32px] border border-white/5 space-y-6">
                        <label className="text-[9px] font-black uppercase tracking-widest text-text-secondary block mb-2 flex items-center gap-2"><Coins size={12} /> Security deposit refund</label>
                        <div className="flex gap-2">
                           {['During check-out', '1-3 days after check-out'].map(r => (
                             <button key={r} onClick={() => setFormData({...formData, policies: {...formData.policies, depositRefund: r}})} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase border transition-all ${formData.policies.depositRefund === r ? 'bg-accent/20 border-accent text-accent' : 'border-white/10 text-text-secondary hover:bg-white/5'}`}>{r}</button>
                           ))}
                        </div>
                    </div>
                  </div>
                  <div className="space-y-6">
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-accent">Restriction Zones</h3>
                    <div className="bg-white/[0.02] p-8 rounded-[32px] border border-white/5 space-y-6">
                       <div>
                          <label className="text-[9px] font-black uppercase tracking-widest text-text-secondary block mb-3 flex items-center gap-2"><Clock size={12} /> Quiet Hours</label>
                          <div className="flex items-center gap-4">
                             <input type="time" value={formData.policies.quiteHours.from} onChange={e => setFormData({...formData, policies: {...formData.policies, quiteHours: {...formData.policies.quiteHours, from: e.target.value}}})} className="bg-background p-3 rounded-xl font-black flex-1" />
                             <span className="text-xs opacity-40">to</span>
                             <input type="time" value={formData.policies.quiteHours.to} onChange={e => setFormData({...formData, policies: {...formData.policies, quiteHours: {...formData.policies.quiteHours, to: e.target.value}}})} className="bg-background p-3 rounded-xl font-black flex-1" />
                          </div>
                       </div>
                       <div>
                          <label className="text-[9px] font-black uppercase tracking-widest text-text-secondary block mb-3 flex items-center gap-2"><Waves size={12} /> Pool Timings</label>
                          <div className="flex items-center gap-4">
                             <input type="time" value={formData.policies.poolTimings.from} onChange={e => setFormData({...formData, policies: {...formData.policies, poolTimings: {...formData.policies.poolTimings, from: e.target.value}}})} className="bg-background p-3 rounded-xl font-black flex-1" />
                             <span className="text-xs opacity-40">to</span>
                             <input type="time" value={formData.policies.poolTimings.to} onChange={e => setFormData({...formData, policies: {...formData.policies, poolTimings: {...formData.policies.poolTimings, to: e.target.value}}})} className="bg-background p-3 rounded-xl font-black flex-1" />
                          </div>
                       </div>
                    </div>
                    <div className="bg-magic/10 border border-magic/20 p-6 rounded-3xl">
                       <label className="text-[9px] font-black uppercase tracking-widest text-magic block mb-2">Cancellation Policy</label>
                       <div className="flex gap-2">
                          {['Flexible', 'Moderate', 'Fixed'].map(c => (
                            <button key={c} onClick={() => setFormData({...formData, policies: {...formData.policies, cancellation: c}})} className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase border transition-all ${formData.policies.cancellation === c ? 'bg-magic text-white border-magic' : 'border-magic/20 text-magic hover:bg-magic/5'}`}>{c}</button>
                          ))}
                       </div>
                    </div>
                  </div>
               </div>
            </div>
          )}
          {step === 6 && (
            <div className="space-y-12 animate-in slide-in-from-right-8 duration-700">
               {Object.entries(AMENITY_CATEGORIES).map(([catId, items]) => (
                 <div key={catId} className="space-y-6">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-accent flex items-center gap-3"><span className="w-8 h-[1px] bg-accent/20"></span>{catId.toUpperCase()} MATRIX</h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                       {items.map(item => {
                         const isSelected = formData.amenities[catId].includes(item);
                         return (
                           <button key={item} onClick={() => toggleAmenity(catId, item)} className={`p-4 rounded-2xl border flex items-center gap-3 text-xs font-bold transition-all ${isSelected ? 'bg-accent/10 border-accent/40 text-accent' : 'bg-white/[0.02] border-white/5 text-text-secondary hover:border-white/20'}`}>
                              <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${isSelected ? 'bg-accent border-accent text-background' : 'border-white/10 text-transparent'}`}><Check size={14} strokeWidth={4} /></div>
                              {item}
                           </button>
                         )
                       })}
                    </div>
                 </div>
               ))}
            </div>
          )}
          {step === 7 && (
            <div className="space-y-12 animate-in slide-in-from-right-8 duration-700">
               <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary">Host Narration (Description)</label>
                    <button onClick={generateAIDescription} disabled={isGenerating || !formData.title} className="flex items-center gap-2 px-4 py-2 bg-magic/20 text-magic border border-magic/30 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-magic hover:text-white transition-all disabled:opacity-50">
                      {isGenerating ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />}
                      AI Magic Generator
                    </button>
                  </div>
                  <RichTextEditor placeholder="Tell the story of your sanctuary..." value={formData.description} onChange={val => setFormData({...formData, description: val})} />
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-6">
                     <div onClick={() => fileInputRef.current?.click()} className="p-10 border-2 border-dashed border-white/10 rounded-[40px] flex flex-col items-center justify-center gap-6 group hover:border-accent/40 hover:bg-accent/5 transition-all cursor-pointer">
                        <input type="file" multiple ref={fileInputRef} className="hidden" onChange={handleFileChange} accept="image/*,video/*" />
                        <div className="w-20 h-20 rounded-3xl bg-white/5 flex items-center justify-center text-text-secondary group-hover:scale-110 group-hover:text-accent transition-all"><ImageIcon size={40} /></div>
                        <div className="text-center">
                           <p className="font-black text-sm uppercase tracking-widest">Upload Media</p>
                           <p className="text-[10px] text-text-secondary font-medium mt-1">High-res Mp4 or Jpeg required</p>
                        </div>
                     </div>
                     {imageItems.length > 0 && (
                       <div className="grid grid-cols-3 gap-4 p-2">
                          {imageItems.map((item, idx) => (<WizardImage key={`${idx}-${item.url}`} src={item.url} onRemove={() => removeImage(idx)} />))}
                       </div>
                     )}
                  </div>
                  <div className="bg-magic/10 border border-magic/20 p-10 rounded-[40px] flex flex-col justify-center gap-6 h-fit">
                     <div className="flex items-center gap-3"><Sparkles className="text-magic" /><h4 className="text-lg font-black text-magic">AI Readiness Scan</h4></div>
                     <p className="text-xs font-medium text-magic/70 leading-relaxed">Our intelligence matrix is ready to process your listing. We will auto-translate to 12 languages, optimize your dynamic pricing curve, and upscale all uploaded media to 4K resolution.</p>
                     <div className="flex gap-2">{[1,2,3,4].map(i => <div key={i} className="h-1 flex-1 bg-magic/20 rounded-full overflow-hidden"><div className="h-full bg-magic w-1/3 animate-pulse"></div></div>)}</div>
                  </div>
               </div>
            </div>
          )}
        </div>
        <div className="px-12 py-10 border-t border-white/5 flex items-center justify-between bg-white/[0.01] shrink-0">
          <button onClick={prevStep} disabled={step === 1 || loading} className="flex items-center gap-3 px-8 py-4 text-sm font-black text-text-secondary hover:text-text-primary transition-all disabled:opacity-20 uppercase tracking-widest"><ChevronLeft size={20} /> Matrix Phase {step - 1}</button>
          {step < 7 ? (
            <button onClick={nextStep} className="px-12 py-5 bg-white text-background rounded-2xl text-sm font-black flex items-center gap-3 hover:scale-105 active:scale-95 transition-all shadow-xl shadow-white/10 uppercase tracking-widest">Continue <ChevronRight size={20} /></button>
          ) : (
            <button onClick={handleSubmit} disabled={loading} className="px-16 py-5 bg-gradient-to-r from-accent to-magic text-background rounded-2xl text-sm font-black flex items-center gap-3 hover:scale-105 active:scale-95 transition-all shadow-2xl shadow-accent/30 disabled:opacity-50 uppercase tracking-widest">
              {loading ? <Loader2 className="animate-spin" size={20} /> : <> {propertyToEdit ? "Update" : "Launch"} Listing <Sparkles size={20} /></>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ListingWizard;
