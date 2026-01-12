import React, { useState, useEffect, useRef, useMemo } from 'react';
import firebase from 'firebase/compat/app';
import { getProperty, Property, getPropertyAvailability, AvailabilitySlot, ServiceDetail, checkPropertyAvailabilityRange } from '../../services/propertyService';
import { getUserProfile, UserProfile } from '../../services/userService';
import { chatService } from '../../services/chatService'; 
import { 
  ChevronLeft, 
  Share, 
  Heart, 
  Star, 
  ShieldCheck, 
  Users, 
  Bed, 
  Bath, 
  DoorOpen, 
  Wifi, 
  Wind, 
  Utensils, 
  Car, 
  Monitor, 
  Key,
  MapPin,
  ChevronDown,
  Info,
  Flag,
  CheckCircle2,
  Loader2,
  ArrowRight,
  X,
  Clock,
  Waves,
  Zap,
  Flame,
  Shield,
  Coffee,
  Refrigerator,
  Tv,
  Coins,
  Dog,
  Gamepad2,
  Layout,
  ShowerHead,
  Trees,
  Droplets,
  Sparkles,
  Image as ImageIcon,
  Quote,
  Check,
  Plus,
  Minus,
  IndianRupee,
  AlertCircle,
  Wine,
  ExternalLink,
  ChevronRight,
  CalendarDays,
  Ban
} from 'lucide-react';

type User = firebase.User;

interface PropertyDetailsPageProps {
  user: firebase.User;
  propertyId: string;
  onBack: () => void;
  onNavigateInbox: (conversationId?: string) => void;
  onViewHostProfile?: (uid: string) => void;
}

const MOCK_IMAGE_URL = "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&q=80&w=1200";

// Helper to get local YYYY-MM-DD string to match Firestore keys exactly without timezone shifts
const getLocalDateString = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const GalleryImage = ({ src, alt, className = "" }: { src: string; alt: string; className?: string }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(false);
   
  if (error) {
    return (
      <div className={`w-full h-full bg-white/5 flex flex-col items-center justify-center text-text-secondary/20 border border-white/5 ${className}`}>
        <ImageIcon size={32} />
        <span className="text-[10px] mt-2 font-black uppercase tracking-widest">Image Unavailable</span>
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      {!isLoaded && (
        <div className="absolute inset-0 shimmer-bg z-10" />
      )}
      <img 
        src={src} 
        alt={alt} 
        onLoad={() => setIsLoaded(true)}
        onError={() => setError(true)}
        className={`w-full h-full object-cover transition-all duration-1000 ${isLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-105'} group-hover:scale-110`} 
        loading="lazy"
      />
    </div>
  );
};

const DescriptionModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  content: string;
  title: string;
}> = ({ isOpen, onClose, content, title }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/95 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-surface w-full max-w-3xl h-[80vh] rounded-[40px] border border-white/10 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/[0.01]">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-magic/10 rounded-2xl text-magic">
              <Quote size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-black">About this space</h2>
              <p className="text-[10px] text-text-secondary uppercase tracking-[0.3em] font-black opacity-60">
                Property Narrative Matrix
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-white/5 rounded-full transition-colors text-text-primary">
            <X size={24} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-10 space-y-8 no-scrollbar">
          <div 
            className="text-xl text-text-primary leading-[1.8] font-medium rich-text-preview selection:bg-magic/20"
            dangerouslySetInnerHTML={{ __html: content }}
          />
          <div className="pt-10 border-t border-white/5">
             <div className="flex items-center gap-3 text-magic/60">
                <Sparkles size={16} />
                <span className="text-xs font-black uppercase tracking-widest">Enhanced by Ai BNB Intelligence</span>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const PhotosModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  images: string[];
  title: string;
}> = ({ isOpen, onClose, images, title }) => {
  if (!isOpen) return null;

  const filteredImages = images.filter(img => 
    img && 
    typeof img === 'string' && 
    img !== MOCK_IMAGE_URL && 
    img.length > 10 && 
    !img.startsWith('blob:')
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/95 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-surface w-full max-w-5xl h-[90vh] rounded-[40px] border border-white/10 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/[0.01]">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-accent/10 rounded-2xl text-accent">
              <ImageIcon size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-black">{title}</h2>
              <p className="text-xs text-text-secondary uppercase tracking-[0.3em] font-black opacity-60">
                {filteredImages.length} {filteredImages.length === 1 ? 'Photo' : 'Photos'} Verified
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-white/5 rounded-full transition-colors text-text-primary">
            <X size={24} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-10 space-y-8 no-scrollbar">
          {filteredImages.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-10">
              {filteredImages.map((img, idx) => (
                <div key={idx} className="rounded-3xl overflow-hidden shadow-2xl border border-white/5 group bg-[#121212] aspect-video">
                  <GalleryImage src={img} alt={`${title} - View ${idx + 1}`} />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-text-secondary opacity-30 gap-4">
              <ImageIcon size={48} />
              <p className="font-black uppercase tracking-widest text-sm">No host-uploaded photos found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const AmenitiesModal: React.FC<{ 
  isOpen: boolean; 
  onClose: () => void; 
  amenities: Property['amenities'] 
}> = ({ isOpen, onClose, amenities }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/95 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-surface w-full max-w-3xl h-[80vh] rounded-[40px] border border-white/10 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="p-8 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-2xl font-black">All Amenities</h2>
          <button onClick={onClose} className="p-3 hover:bg-white/5 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-10 space-y-12 no-scrollbar">
          {Object.entries(amenities).map(([category, items]) => {
            const amenityItems = items as string[];
            return amenityItems.length > 0 && (
              <div key={category} className="space-y-6">
                <h3 className="text-sm font-black uppercase tracking-[0.2em] text-accent opacity-80">{category}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {amenityItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-4 text-text-secondary font-medium">
                      <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center border border-white/5">
                        <AmenityIcon name={item} size={16} />
                      </div>
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const AmenityIcon: React.FC<{ name: string; size?: number; className?: string }> = ({ name, size = 18, className = "text-text-primary" }) => {
  const lowerName = name.toLowerCase();
  if (lowerName.includes('wifi')) return <Wifi size={size} className={className} />;
  if (lowerName.includes('air') || lowerName.includes('ac ')) return <Wind size={size} className={className} />;
  if (lowerName.includes('kitchen') || lowerName.includes('chef')) return <Utensils size={size} className={className} />;
  if (lowerName.includes('parking')) return <Car size={size} className={className} />;
  if (lowerName.includes('workspace') || lowerName.includes('monitor')) return <Monitor size={size} className={className} />;
  if (lowerName.includes('check-in') || lowerName.includes('key')) return <Key size={size} className={className} />;
  if (lowerName.includes('tv') || lowerName.includes('theatre')) return <Tv size={size} className={className} />;
  if (lowerName.includes('fridge') || lowerName.includes('refridgerator')) return <Refrigerator size={size} className={className} />;
  if (lowerName.includes('microwave')) return <Zap size={size} className={className} />;
  if (lowerName.includes('coffee') || lowerName.includes('kettle')) return <Coffee size={size} className={className} />;
  if (lowerName.includes('bath towel') || lowerName.includes('hand towel')) return <Droplets size={size} className={className} />;
  if (lowerName.includes('shampoo') || lowerName.includes('soap') || lowerName.includes('handwash')) return <ShowerHead size={size} className={className} />;
  if (lowerName.includes('geyser') || lowerName.includes('heater')) return <Flame size={size} className={className} />;
  if (lowerName.includes('commode') || lowerName.includes('toilet')) return <Bath size={size} className={className} />;
  if (lowerName.includes('garden') || lowerName.includes('trees') || lowerName.includes('gazebo')) return <Trees size={size} className={className} />;
  if (lowerName.includes('patio') || lowerName.includes('balcony') || lowerName.includes('terrace')) return <Layout size={size} className={className} />;
  if (lowerName.includes('pool')) return <Waves size={size} className={className} />;
  if (lowerName.includes('game') || lowerName.includes('tennis') || lowerName.includes('pool table') || lowerName.includes('foosball')) return <Gamepad2 size={size} className={className} />;
   
  return <CheckCircle2 size={size} className={className} />;
};

const BookingCalendarModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  availabilityData: Record<string, AvailabilitySlot>;
  startDate: Date | null;
  endDate: Date | null;
  onSelectRange: (start: Date | null, end: Date | null) => void;
}> = ({ isOpen, onClose, availabilityData, startDate, endDate, onSelectRange }) => {
  const [viewDate, setViewDate] = useState(new Date(2026, 0, 1));
   
  if (!isOpen) return null;

  const handleDayClick = (day: Date) => {
    const dateStr = getLocalDateString(day);
    const slot = availabilityData[dateStr];
    const isUnavailable = slot && (slot.status === 'booked' || slot.status === 'blocked');

    // Selection logic
    if (!startDate || (startDate && endDate)) {
      // If the night is blocked, you can't CHECK-IN (Start a stay)
      if (isUnavailable) return;
      onSelectRange(day, null);
    } else if (day <= startDate) {
      // If user clicks an earlier date, start over at that date if available
      if (isUnavailable) return;
      onSelectRange(day, null);
    } else {
      // Range check: all nights between start and (end-1) must be available
      // The Morning of the Checkout date (day) CAN be a blocked date because the guest leaves that morning.
      let current = new Date(startDate);
      let isValidRange = true;
       
      while (getLocalDateString(current) < getLocalDateString(day)) {
        const key = getLocalDateString(current);
        const internalSlot = availabilityData[key];
        if (internalSlot && (internalSlot.status === 'booked' || internalSlot.status === 'blocked')) {
          isValidRange = false;
          break;
        }
        current.setDate(current.getDate() + 1);
      }

      if (isValidRange) {
        onSelectRange(startDate, day);
      } else {
        // If range is blocked, reset start to this click if this day is available for check-in
        if (!isUnavailable) onSelectRange(day, null);
      }
    }
  };

  const renderMonth = (monthOffset: number) => {
    const date = new Date(viewDate.getFullYear(), viewDate.getMonth() + monthOffset, 1);
    const monthName = date.toLocaleString('default', { month: 'long', year: 'numeric' });
    const firstDay = new Date(date.getFullYear(), date.getMonth(), 1).getDay();
    const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(new Date(date.getFullYear(), date.getMonth(), i));

    return (
      <div className="flex-1 min-w-[300px]">
        <h3 className="text-center font-black text-sm mb-6 text-text-primary uppercase tracking-widest opacity-60">{monthName}</h3>
        <div className="grid grid-cols-7 gap-1">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => (
            <div key={d} className="text-center text-[10px] font-black text-text-secondary opacity-30 py-2 tracking-widest">{d}</div>
          ))}
          {days.map((day, i) => {
            if (!day) return <div key={`empty-${i}`} />;
            const dateStr = getLocalDateString(day);
            const slot = availabilityData[dateStr];
            const isBooked = slot?.status === 'booked';
            const isBlocked = slot?.status === 'blocked';
            const isUnavailable = isBooked || isBlocked;
            
            const isStart = startDate && dateStr === getLocalDateString(startDate);
            const isEnd = endDate && dateStr === getLocalDateString(endDate);
            const isInRange = startDate && endDate && day > startDate && day < endDate;
            const isPast = day < new Date(new Date().setHours(0,0,0,0));

            // Checkout-Ready: If we have a start date, even unavailable dates can be clicked as end dates
            const canClickAsEnd = startDate && !endDate && day > startDate;

            return (
              <button
                key={i}
                disabled={isPast || (isUnavailable && !canClickAsEnd)}
                onClick={() => handleDayClick(day)}
                className={`
                  aspect-square rounded-full flex flex-col items-center justify-center text-xs font-bold transition-all relative group
                  ${isPast ? 'text-text-secondary/10 cursor-not-allowed' : 'text-text-primary'}
                  ${isUnavailable ? 'text-text-secondary/30 bg-surface/30 grayscale overflow-hidden border border-white/5' : 'hover:bg-white/5'}
                  ${isStart || isEnd ? 'bg-accent text-background scale-95 shadow-xl shadow-accent/20 z-10 !text-background' : ''}
                  ${isInRange ? 'bg-accent/10 rounded-none' : ''}
                `}
              >
                {isUnavailable && !isStart && !isEnd && (
                  <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #fff, #fff 1px, transparent 1px, transparent 5px)' }} />
                )}
                <span>{day.getDate()}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-background/95 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-surface w-full max-w-4xl h-fit rounded-[48px] border border-white/10 shadow-[0_80px_160px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
        <div className="p-8 border-b border-white/5 flex items-center justify-between">
          <div className="flex flex-col">
            <h2 className="text-2xl font-black">Select Your stay dates</h2>
            <p className="text-[10px] text-text-secondary uppercase tracking-[0.3em] font-black opacity-60 mt-1">
              {startDate && endDate ? `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}` : (startDate ? 'Select checkout date' : 'Click a start date to begin')}
            </p>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-white/5 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>
        
        <div className="p-10">
          <div className="flex flex-wrap gap-12 justify-center">
            {renderMonth(0)}
            {renderMonth(1)}
          </div>
        </div>

        <div className="p-8 border-t border-white/5 flex items-center justify-between bg-white/[0.01]">
          <div className="flex gap-4">
             <div className="flex items-center gap-2">
               <div className="w-3 h-3 rounded-full bg-surface border border-white/10 overflow-hidden relative"><div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #fff, #fff 1px, transparent 1px, transparent 3px)' }} /></div>
               <span className="text-[10px] font-black uppercase text-text-secondary">Unavailable Night</span>
             </div>
             <div className="flex items-center gap-2">
               <div className="w-3 h-3 rounded-full bg-accent" />
               <span className="text-[10px] font-black uppercase text-text-secondary">Selected</span>
             </div>
          </div>
          <div className="flex gap-4">
            <button onClick={() => { setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1)) }} className="p-3 border border-white/10 rounded-2xl hover:bg-white/5 transition-all active:scale-95"><ChevronLeft size={20} /></button>
            <button onClick={() => { setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1)) }} className="p-3 border border-white/10 rounded-2xl hover:bg-white/5 transition-all active:scale-95"><ChevronRight size={20} /></button>
            <button 
              disabled={!startDate || !endDate}
              onClick={onClose} 
              className="px-10 py-3 bg-accent text-background rounded-2xl font-black text-sm uppercase tracking-widest hover:scale-[1.02] active:scale-98 transition-all disabled:opacity-30 disabled:grayscale"
            >
              Sync Selection
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const PropertyDetailsPage: React.FC<PropertyDetailsPageProps> = ({ user, propertyId, onBack, onNavigateInbox, onViewHostProfile }) => {
  // ... existing state ...
  const [creatingChat, setCreatingChat] = useState(false); // Add Loading State
  const [property, setProperty] = useState<Property | null>(null);
  const [hostProfile, setHostProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAmenitiesModalOpen, setIsAmenitiesModalOpen] = useState(false);
  const [isPhotosModalOpen, setIsPhotosModalOpen] = useState(false);
  const [isDescriptionModalOpen, setIsDescriptionModalOpen] = useState(false);
  const [availabilityData, setAvailabilityData] = useState<Record<string, AvailabilitySlot>>({});
   
  // Booking Widget States
  const [startDate, setStartDate] = useState<Date | null>(new Date(2026, 0, 20));
  const [endDate, setEndDate] = useState<Date | null>(new Date(2026, 0, 22));
   
  // Advanced Guest State - Matching Explore Page
  const [guestConfig, setGuestConfig] = useState({
    adults: 2,
    children: 0,
    infants: 0,
    pets: 0
  });

  const [isGuestDropdownOpen, setIsGuestDropdownOpen] = useState(false);
  const [isServiceDropdownOpen, setIsServiceDropdownOpen] = useState(false);
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);
  const [selectedOptionalServices, setSelectedOptionalServices] = useState<string[]>([]);
  const [mealGuests, setMealGuests] = useState(1);
  const [isReserving, setIsReserving] = useState(false);
  const [isRangeAvailable, setIsRangeAvailable] = useState(true);
  const [validationLoading, setValidationLoading] = useState(false);

  const hostSectionRef = useRef<HTMLDivElement>(null);
  const guestDropdownRef = useRef<HTMLDivElement>(null);
  const serviceDropdownRef = useRef<HTMLDivElement>(null);

  const totalGuestsCount = useMemo(() => guestConfig.adults + guestConfig.children, [guestConfig]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const data = await getProperty(propertyId);
      if (data) {
        setProperty(data);
        const [hostData, availData] = await Promise.all([
          getUserProfile(data.host.uid),
          getPropertyAvailability(propertyId, '2026-01-01', '2026-12-31')
        ]);
        setHostProfile(hostData);
        setAvailabilityData(availData);
      }
      setLoading(false);
    };
    loadData();
  }, [propertyId]);

  // Night-based availability validation for the 2026 epoch
  useEffect(() => {
    if (!startDate || !endDate || !propertyId) return;
    
    const validate = async () => {
      setValidationLoading(true);
      if (endDate <= startDate) {
        setIsRangeAvailable(false);
        setValidationLoading(false);
        return;
      }

      const isAvail = await checkPropertyAvailabilityRange(propertyId, startDate, endDate);
      setIsRangeAvailable(isAvail);
      setValidationLoading(false);
    };
    
    validate();
  }, [startDate, endDate, propertyId]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (guestDropdownRef.current && !guestDropdownRef.current.contains(event.target as Node)) {
        setIsGuestDropdownOpen(false);
      }
      if (serviceDropdownRef.current && !serviceDropdownRef.current.contains(event.target as Node)) {
        setIsServiceDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // NEW FUNCTION: Handles the logic (Moved INSIDE component)
  const handleMessageHost = async () => {
    if (!property || creatingChat) return;
    setCreatingChat(true);
    
    try {
      // 1. Create or Find the thread
      const conversationId = await chatService.startConversation(
        user.uid,
        property.host.uid,
        {
          id: property.id,
          title: property.title,
          image: property.images[0] || ''
        },
        { 
          start: startDate || new Date(), 
          end: endDate || new Date() 
        }
      );
      
      // 2. Navigate to Inbox with this specific ID
      onNavigateInbox(conversationId);
    } catch (error) {
      console.error("Failed to start chat", error);
      alert("Could not start chat. Please try again.");
    } finally {
      setCreatingChat(false);
    }
  };

  const pricing = useMemo(() => {
    if (!property || !startDate || !endDate) return null;
    
    const nights = Math.max(1, Math.ceil(Math.abs(endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));
    
    let stayPrice = 0;
    const current = new Date(startDate);
    while (getLocalDateString(current) < getLocalDateString(endDate)) {
      const slot = availabilityData[getLocalDateString(current)];
      if (slot?.price) {
        stayPrice += slot.price;
      } else {
        const day = current.getDay();
        const isWeekend = day === 0 || day === 5 || day === 6;
        stayPrice += isWeekend ? property.price.weekend : property.price.weekday;
      }
      current.setDate(current.getDate() + 1);
    }
    
    const baseGuests = property.stats?.guests?.base || 2;
    const extraGuests = Math.max(0, totalGuestsCount - baseGuests);
    const extraGuestChargePerNight = 1000;
    const totalExtraGuestCharge = extraGuests * extraGuestChargePerNight * nights;
    
    let optionalServicesTotal = 0;
    let cleaningFeeSelected = 0;

    selectedOptionalServices.forEach((key) => {
      if (key === 'cleaning') {
        cleaningFeeSelected = property.price.cleaningFee || 0;
      } else if (key === 'meals') {
        const s = (property.services as any)[key] as ServiceDetail;
        optionalServicesTotal += (s.chargeAmount || 0) * mealGuests;
      } else {
        const s = (property.services as any)[key] as ServiceDetail;
        optionalServicesTotal += (s.chargeAmount || 0);
      }
    });
    
    const subtotalForService = stayPrice + totalExtraGuestCharge + optionalServicesTotal + cleaningFeeSelected;
    const serviceFee = Math.round(subtotalForService * 0.05);
    const totalBeforeTax = subtotalForService + serviceFee;
    const gst = Math.round(totalBeforeTax * 0.18);
    const finalTotal = totalBeforeTax + gst;

    return {
      nights,
      stayPrice,
      extraGuests,
      totalExtraGuestCharge,
      optionalServicesTotal,
      cleaningFee: cleaningFeeSelected,
      serviceFee,
      totalBeforeTax,
      gst,
      finalTotal,
      maxGuests: property.stats?.guests?.max || 4
    };
  }, [property, totalGuestsCount, selectedOptionalServices, mealGuests, startDate, endDate, availabilityData]);

  const dynamicHighlights = useMemo(() => {
    if (!property) return [];
    const h = [];
    
    if (property.host.isSuperhost || hostProfile?.isSuperhost) {
      h.push({ 
        icon: <ShieldCheck size={20} className="mt-1 text-text-primary" />, 
        title: `${hostProfile?.displayName || property.host.name} is a Superhost`, 
        desc: "Superhosts are experienced, highly rated hosts who are committed to providing great stays." 
      });
    }

    if (property.amenities.basics.includes('Wifi') || property.amenities.basics.includes('Workspace')) {
       h.push({
         icon: <Monitor size={20} className="mt-1 text-text-primary" />,
         title: "Dedicated workspace",
         desc: "A private area with wifi that's well-suited for high-performance work."
       });
    }

    if (property.services.pool.available) {
       h.push({
         icon: <Waves size={20} className="mt-1 text-text-primary" />,
         title: `${property.services.pool.type === 'Private' ? 'Private' : 'Shared'} Pool`,
         desc: "Unwind and relax in an exclusive aquatic sanctuary."
       });
    }

    h.push({
      icon: <Sparkles size={20} className="mt-1 text-text-primary" />,
      title: "AI Optimized Hospitality",
      desc: "Every detail of this listing has been synchronized by our intelligence matrix."
    });

    return h;
  }, [property, hostProfile]);

  const { displayDescription, isTruncated } = useMemo(() => {
    if (!property?.description) return { displayDescription: '', isTruncated: false };
    const plainText = property.description.replace(/<[^>]*>?/gm, ' ');
    const words = plainText.trim().split(/\s+/);
    if (words.length > 50) return { displayDescription: property.description, isTruncated: true };
    return { displayDescription: property.description, isTruncated: false };
  }, [property?.description]);

  const formatDateLabel = (date: Date | null) => {
    if (!date || isNaN(date.getTime())) return 'Add date';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const toggleOptionalService = (key: string) => {
    setSelectedOptionalServices(prev => 
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-10 h-10 text-accent animate-spin" />
      </div>
    );
  }

  if (!property) return null;

  const reviewCount = property.reviews?.length || property.reviewCount || 0;
  const allAmenities = Object.values(property.amenities).flat() as string[];
  const hostName = hostProfile?.displayName || property.host.name;
  const hostAvatar = hostProfile?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${property.host.uid}`;
  const finalImages = property.images.filter(img => img && img !== MOCK_IMAGE_URL && img.length > 10 && !img.startsWith('blob:'));
  if (finalImages.length === 0) finalImages.push(MOCK_IMAGE_URL);

  const embedUrl = property.address?.gps ? `https://maps.google.com/maps?q=${property.address.gps.lat},${property.address.gps.lng}&z=15&output=embed` : null;

  const baseChargeableServices = Object.entries(property.services) as [string, ServiceDetail][];
  const optionalServiceList = baseChargeableServices
    .filter(([_, s]) => s.available && s.isChargeable)
    .map(([key, s]) => ({ key, label: key.replace(/([A-Z])/g, ' $1').trim(), amount: s.chargeAmount }));
   
  if (property.price.cleaningFee > 0) {
    optionalServiceList.push({ key: 'cleaning', label: 'Cleaning fee', amount: property.price.cleaningFee });
  }

  return (
    <div className="min-h-screen bg-background text-text-primary pb-32">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-4 flex items-center justify-between">
           <button onClick={onBack} className="flex items-center gap-2 group text-text-secondary hover:text-text-primary transition-all">
             <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
             <span className="font-bold text-sm tracking-tight">Explore</span>
           </button>
           <div className="flex items-center gap-6">
              <button className="flex items-center gap-2 text-sm font-bold text-text-secondary hover:text-text-primary">
                <Share size={16} /> Share
              </button>
              <button className="flex items-center gap-2 text-sm font-bold text-text-secondary hover:text-text-primary">
                <Heart size={16} /> Save
              </button>
           </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 pt-8">
        <div className="mb-8">
          <h1 className="text-4xl font-black text-text-primary tracking-tight mb-2">{property.title}</h1>
          <div className="flex flex-wrap items-center gap-4 text-sm font-bold">
            <div className="flex items-center gap-1.5">
              <Star size={14} className="text-warning fill-warning" />
              <span>{property.rating}</span>
              <span className="mx-1 opacity-20">•</span>
              <button className="underline hover:text-accent">{reviewCount} reviews</button>
            </div>
            {(property.host.isSuperhost || hostProfile?.isSuperhost) && (
              <div className="flex items-center gap-1.5">
                <span className="opacity-20 hidden sm:inline">•</span>
                <ShieldCheck size={14} className="text-accent" />
                <span>Superhost</span>
              </div>
            )}
            <span className="opacity-20 hidden sm:inline">•</span>
            <button className="underline hover:text-accent flex items-center gap-1">
              <MapPin size={14} /> {property.location}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 grid-rows-2 gap-3 h-[450px] md:h-[550px] rounded-[32px] overflow-hidden mb-12 group/grid">
           <div className="md:col-span-2 md:row-span-2 relative">
             <GalleryImage src={finalImages[0]} alt="" />
           </div>
           <div className="relative hidden md:block">
             <GalleryImage src={finalImages[1] || finalImages[0]} alt="" />
           </div>
           <div className="relative hidden md:block">
             <GalleryImage src={finalImages[2] || finalImages[0]} alt="" />
           </div>
           <div className="relative hidden md:block">
             <GalleryImage src={finalImages[3] || finalImages[0]} alt="" />
           </div>
           <div className="relative hidden md:block">
             <GalleryImage src={finalImages[4] || finalImages[0]} alt="" />
             <button onClick={() => setIsPhotosModalOpen(true)} className="absolute bottom-4 right-4 bg-background/80 backdrop-blur-md px-4 py-2 rounded-xl text-xs font-black border border-white/10 hover:bg-background transition-all shadow-2xl flex items-center gap-2 group/btn z-20">
               <ImageIcon size={14} className="group-hover/btn:scale-110 transition-transform" />
               Show all photos
             </button>
           </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
          <div className="lg:col-span-7">
             <div className="flex justify-between items-start border-b border-white/5 pb-8 mb-8">
                <div>
                   <h2 className="text-2xl font-black mb-2">{property.type} hosted by {hostName}</h2>
                   <div className="flex items-center gap-3 text-sm font-medium text-text-secondary">
                      <span className="flex items-center gap-1.5"><Users size={14} /> {property.stats.guests.max} guests</span>
                      <span className="opacity-20">•</span>
                      <span className="flex items-center gap-1.5"><DoorOpen size={14} /> {property.stats?.bedrooms ?? 0} bedrooms</span>
                      <span className="opacity-20">•</span>
                      <span className="flex items-center gap-1.5"><Bed size={14} /> {property.stats?.beds ?? 0} beds</span>
                      <span className="opacity-20">•</span>
                      <span className="flex items-center gap-1.5"><Bath size={14} /> {property.stats?.baths ?? 0} baths</span>
                   </div>
                </div>
                <button onClick={() => hostSectionRef.current?.scrollIntoView({ behavior: 'smooth' })} className="w-14 h-14 rounded-full overflow-hidden border-2 border-accent/20 hover:border-accent hover:scale-105 transition-all shadow-lg active:scale-95">
                   <img src={hostAvatar} className="w-full h-full object-cover" alt={hostName} />
                </button>
             </div>

             <div className="space-y-6 border-b border-white/5 pb-8 mb-8">
                {dynamicHighlights.map((h, i) => (
                  <div key={i} className="flex gap-4">
                    {h.icon}
                    <div>
                      <h4 className="font-bold text-base">{h.title}</h4>
                      <p className="text-sm text-text-secondary font-medium">{h.desc}</p>
                    </div>
                  </div>
                ))}
             </div>

             <div className="border-b border-white/5 pb-10 mb-10">
                <h3 className="text-xl font-black mb-6">About this space</h3>
                <div className={`text-text-secondary leading-relaxed font-medium mb-6 rich-text-preview transition-all duration-700 ${isTruncated ? 'line-clamp-[6]' : ''}`} dangerouslySetInnerHTML={{ __html: displayDescription }} />
                {isTruncated && (
                  <button onClick={() => setIsDescriptionModalOpen(true)} className="text-text-primary font-black text-sm flex items-center gap-2 underline decoration-accent decoration-2 underline-offset-8 hover:text-accent transition-all group">
                    Show more <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                )}
             </div>

             <div className="border-b border-white/5 pb-10 mb-10">
                <h3 className="text-xl font-black mb-8">What this place offers</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-5">
                   {allAmenities.slice(0, 10).map((item, i) => (
                     <div key={i} className="flex items-center gap-4 text-text-secondary font-medium">
                        <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-text-primary border border-white/5">
                          <AmenityIcon name={item} />
                        </div>
                        {item}
                     </div>
                   ))}
                </div>
                <button onClick={() => setIsAmenitiesModalOpen(true)} className="mt-10 w-full sm:w-auto px-8 py-3.5 border border-white/20 rounded-2xl text-sm font-black hover:bg-white/5 transition-all">
                  Show all {allAmenities.length} amenities
                </button>
             </div>

             <div className="border-b border-white/5 pb-10 mb-10">
                <h3 className="text-xl font-black mb-8 flex items-center gap-3">
                   Property Protocols
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-10">
                  <div className="space-y-6">
                    <div className="flex items-start gap-4">
                      <Clock className="text-text-secondary shrink-0 mt-0.5" size={20} />
                      <div>
                        <p className="text-sm font-black text-text-primary mb-1 uppercase tracking-widest">Check-in / Check-out</p>
                        <p className="text-sm text-text-secondary font-medium leading-relaxed">
                          Arrival from {property.policies.checkIn} <br />
                          Departure by {property.policies.checkOut}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <Wine className="text-text-secondary shrink-0 mt-0.5" size={20} />
                      <div>
                        <p className="text-sm font-black text-text-primary mb-1 uppercase tracking-widest">Event Protocol</p>
                        <p className="text-sm text-text-secondary font-medium leading-relaxed">
                          {property.policies.parties ? "Events and parties are permitted. Please coordinate with host." : "No parties or large gatherings allowed."}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <Ban size={20} className="text-text-secondary shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-black text-text-primary mb-1 uppercase tracking-widest">Restrictive Protocol</p>
                        <p className="text-sm text-text-secondary font-medium leading-relaxed">
                          {property.policies.smoking ? "Smoking permitted in designated zones." : "Strict non-smoking policy inside premises."}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-6">
                    <div className="flex items-start gap-4">
                       <Shield size={20} className="text-text-secondary shrink-0 mt-0.5" />
                       <div>
                          <p className="text-sm font-black text-text-primary mb-1 uppercase tracking-widest">Quiet Hours Matrix</p>
                          <p className="text-sm text-text-secondary font-medium leading-relaxed">
                            Between {property.policies.quiteHours.from} and {property.policies.quiteHours.to} daily.
                          </p>
                       </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <Waves className="text-text-secondary shrink-0 mt-0.5" size={20} />
                      <div>
                        <p className="text-sm font-black text-text-primary mb-1 uppercase tracking-widest">Aquatic Access</p>
                        <p className="text-sm text-text-secondary font-medium leading-relaxed">
                          Pool access synchronized from {property.policies.poolTimings.from} to {property.policies.poolTimings.to}.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <Coins size={20} className="text-magic shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-black text-magic mb-1 uppercase tracking-widest">Financial Protocol</p>
                        <p className="text-sm text-text-primary font-bold">
                          Security Deposit: ₹{property.price.securityDeposit.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] text-text-secondary font-medium opacity-60">Refundable via {property.policies.depositRefund.toLowerCase()}.</p>
                      </div>
                    </div>
                  </div>
                </div>
             </div>

             <div className="border-b border-white/5 pb-10 mb-10">
                <h3 className="text-xl font-black mb-8 flex items-center gap-3">
                  <Zap size={20} className="text-accent" /> Premium Service Matrix
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(Object.entries(property.services) as [string, ServiceDetail][]).filter(([_, s]) => s.available).map(([key, service]) => {
                    const iconMap: Record<string, any> = {
                      petFriendly: <Dog />,
                      pool: <Waves />,
                      parking: <Car />,
                      caretaker: <ShieldCheck />,
                      chef: <Utensils />,
                      kitchen: <Coffee />,
                      meals: <Utensils />,
                      theatre: <Tv />,
                    };
                    return (
                      <div key={key} className="p-5 bg-white/[0.02] border border-white/5 rounded-3xl flex items-center justify-between group hover:border-accent/40 transition-all">
                        <div className="flex items-center gap-4">
                           <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-accent group-hover:scale-110 transition-transform">
                             {iconMap[key] || <CheckCircle2 />}
                           </div>
                           <div>
                              <p className="text-xs font-black uppercase tracking-widest text-text-primary">{key.replace(/([A-Z])/g, ' $1').trim()}</p>
                              <p className="text-[10px] text-text-secondary font-medium opacity-60 capitalize">{service.type || 'Standard Availability'}</p>
                           </div>
                        </div>
                        <div className="flex flex-col items-end">
                           <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest ${service.isChargeable ? 'bg-warning/10 text-warning' : 'bg-success/10 text-success'}`}>
                             {service.isChargeable ? 'Paid Service' : 'Complimentary'}
                           </span>
                           {service.isChargeable && service.chargeAmount && (
                             <span className="text-[10px] font-bold text-text-primary mt-1">₹{service.chargeAmount}</span>
                           )}
                        </div>
                      </div>
                    );
                  })}
                </div>
             </div>

             <div className="border-b border-white/5 pb-16 mb-10">
                <h3 className="text-xl font-black flex items-center gap-3 mb-8">
                   <MapPin size={20} className="text-accent" /> Location Matrix
                </h3>
                <div className="w-full h-[320px] bg-white/5 rounded-[40px] border border-white/10 overflow-hidden relative shadow-2xl group">
                   {embedUrl ? (
                      <iframe title="Property Location" width="100%" height="100%" frameBorder="0" scrolling="no" src={embedUrl} className="opacity-80 group-hover:opacity-100 transition-opacity duration-1000 grayscale group-hover:grayscale-0" />
                   ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-text-secondary/40 gap-4">
                         <MapPin size={48} />
                         <p className="font-black uppercase tracking-[0.2em] text-sm">GPS Data Not Synchronized</p>
                      </div>
                   )}
                </div>
             </div>

             <div ref={hostSectionRef} className="bg-surface rounded-[32px] p-10 border border-white/5 shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-accent/5 blur-3xl rounded-full -mr-16 -mt-16 group-hover:bg-accent/10 transition-all duration-700"></div>
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-8 mb-10">
                   <div className="relative shrink-0">
                      <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-background ring-4 ring-accent/20">
                        <img src={hostAvatar} className="w-full h-full object-cover" alt={hostName} />
                      </div>
                      {(property.host.isSuperhost || hostProfile?.isSuperhost) && <div className="absolute -bottom-1 -right-1 bg-accent text-background p-1.5 rounded-full border-4 border-surface shadow-lg"><ShieldCheck size={18} fill="currentColor" /></div>}
                   </div>
                   <div className="text-center sm:text-left">
                      <h3 className="text-3xl font-black text-text-primary mb-2 leading-tight">{hostName} is a {(property.host.isSuperhost || hostProfile?.isSuperhost) ? 'Superhost' : 'Host'}</h3>
                      <p className="text-text-secondary text-sm font-medium leading-relaxed max-w-md">{(property.host.isSuperhost || hostProfile?.isSuperhost) ? "Superhosts are experienced, highly rated hosts who are committed to providing great stays." : "This host is part of the Ai BNB community of high-quality stay providers."}</p>
                   </div>
                </div>
                {hostProfile?.bio && <div className="bg-white/5 p-6 rounded-2xl border border-white/5 mb-10 shadow-inner"><p className="text-text-primary leading-relaxed font-medium italic text-base">"{hostProfile.bio}"</p></div>}
                <div className="flex flex-col sm:flex-row gap-4">
                  <button 
                    onClick={handleMessageHost} 
                    disabled={creatingChat}
                    className="flex-1 px-8 py-5 bg-white/5 border border-white/10 rounded-2xl text-sm font-black uppercase tracking-widest hover:bg-white/10 hover:text-accent transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {creatingChat ? <Loader2 className="animate-spin" size={18} /> : "Message Host"}
                  </button>
                  <button onClick={() => onViewHostProfile?.(property.host.uid)} className="flex-1 px-8 py-5 bg-accent/10 border border-accent/20 text-accent rounded-2xl text-sm font-black uppercase tracking-widest hover:bg-accent hover:text-background transition-all flex items-center justify-center gap-3">View Host Profile <ExternalLink size={18} /></button>
                </div>
             </div>
          </div>

          <div className="lg:col-span-5 relative">
             <div className="sticky top-28 bg-surface rounded-[32px] p-8 border border-white/10 shadow-[0_50px_100px_rgba(0,0,0,0.5)] animate-in fade-in slide-in-from-right-4 duration-700 z-10">
                <div className="flex items-center justify-between mb-8">
                   <div>
                      <span className="text-2xl font-black text-text-primary">₹{pricing?.stayPrice.toLocaleString('en-IN')}</span>
                      <span className="text-text-secondary font-bold ml-1">total stay</span>
                   </div>
                   <div className="flex items-center gap-1.5 text-xs font-black">
                      <Star size={14} className="text-warning fill-warning" />
                      {property.rating}
                      <span className="mx-1 opacity-20">•</span>
                      <button className="underline opacity-60 hover:opacity-100">{reviewCount} reviews</button>
                   </div>
                </div>

                {/* Unified Date & Guest Selector Matrix */}
                <div className="border border-white/10 rounded-[28px] overflow-hidden mb-6 bg-background/40 hover:border-accent/40 transition-all shadow-inner relative z-10">
                   <div className="grid grid-cols-2 border-b border-white/10 cursor-pointer group" onClick={() => setIsCalendarModalOpen(true)}>
                      <div className="p-6 border-r border-white/10 transition-colors group-hover:bg-white/[0.02]">
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent mb-2">Check-in</p>
                        <div className="flex items-center gap-2">
                           <CalendarDays size={14} className="text-text-secondary opacity-40 group-hover:text-accent transition-colors" />
                           <span className="text-sm font-black text-text-primary">{formatDateLabel(startDate)}</span>
                        </div>
                      </div>
                      <div className="p-6 transition-colors group-hover:bg-white/[0.02]">
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent mb-2">Check-out</p>
                        <div className="flex items-center gap-2">
                           <CalendarDays size={14} className="text-text-secondary opacity-40 group-hover:text-accent transition-colors" />
                           <span className="text-sm font-black text-text-primary">{formatDateLabel(endDate)}</span>
                        </div>
                      </div>
                   </div>
                   
                   <div className="relative" ref={guestDropdownRef}>
                    <button 
                      onClick={(e) => { 
                        e.preventDefault();
                        e.stopPropagation();
                        setIsGuestDropdownOpen(!isGuestDropdownOpen); 
                      }}
                      className={`w-full p-6 text-left flex items-center justify-between hover:bg-white/[0.04] transition-colors group ${isGuestDropdownOpen ? 'bg-white/5' : ''}`}
                    >
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent mb-2">Guests</p>
                          <div className="flex items-center gap-2">
                            <Users size={14} className="text-text-secondary opacity-40 group-hover:text-accent transition-colors" />
                            <span className="text-sm font-black text-text-primary">{totalGuestsCount} guest{totalGuestsCount > 1 ? 's' : ''}{guestConfig.pets > 0 ? `, ${guestConfig.pets} pet${guestConfig.pets > 1 ? 's' : ''}` : ''}</span>
                          </div>
                        </div>
                        <ChevronDown size={18} className={`text-text-secondary transition-transform ${isGuestDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>
                    
                    {isGuestDropdownOpen && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-[#1e1e1e] border border-white/10 rounded-[32px] p-8 shadow-[0_40px_80px_rgba(0,0,0,0.8)] z-[100] animate-in zoom-in-95 duration-200">
                        <div className="space-y-6">
                           {[
                              { id: 'adults', title: 'Adults', desc: 'Ages 13 or above', min: 1 },
                              { id: 'children', title: 'Children', desc: 'Ages 2–12', min: 0 },
                              { id: 'infants', title: 'Infants', desc: 'Under 2', min: 0 },
                              { id: 'pets', title: 'Pets', desc: 'Service animals?', min: 0 },
                           ].map(type => (
                             <div key={type.id} className="flex items-center justify-between">
                               <div>
                                 <p className="text-sm font-black text-text-primary">{type.title}</p>
                                 <p className="text-[10px] text-text-secondary font-black uppercase tracking-widest opacity-40">{type.desc}</p>
                               </div>
                               <div className="flex items-center gap-4">
                                 <button 
                                   onClick={(e) => { 
                                     e.preventDefault();
                                     e.stopPropagation(); 
                                     setGuestConfig(prev => ({ ...prev, [type.id]: Math.max(type.min, (prev as any)[type.id] - 1) }));
                                   }}
                                   disabled={(guestConfig as any)[type.id] <= type.min}
                                   className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 disabled:opacity-10 transition-all text-text-primary active:scale-90"
                                 >
                                   <Minus size={16} strokeWidth={3} />
                                 </button>
                                 <span className="text-base font-black w-4 text-center">{(guestConfig as any)[type.id]}</span>
                                 <button 
                                   onClick={(e) => { 
                                     e.preventDefault();
                                     e.stopPropagation(); 
                                     const currentTotal = guestConfig.adults + guestConfig.children;
                                     const maxAllowed = property.stats.guests.max;
                                     if (type.id === 'infants' || type.id === 'pets' || currentTotal < maxAllowed) {
                                       setGuestConfig(prev => ({ ...prev, [type.id]: (prev as any)[type.id] + 1 }));
                                     }
                                   }}
                                   disabled={(type.id !== 'pets' && type.id !== 'infants') && (totalGuestsCount >= property.stats.guests.max)}
                                   className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 disabled:opacity-10 transition-all text-text-primary active:scale-90"
                                 >
                                   <Plus size={16} strokeWidth={3} />
                                 </button>
                               </div>
                             </div>
                           ))}
                        </div>
                        <button 
                          onClick={(e) => { 
                            e.preventDefault();
                            e.stopPropagation(); 
                            setIsGuestDropdownOpen(false); 
                          }}
                          className="w-full mt-8 py-4 bg-accent text-background rounded-2xl text-xs font-black uppercase tracking-widest hover:scale-[1.02] active:scale-98 transition-all shadow-lg shadow-accent/10"
                        >
                          Sync Selection
                        </button>
                      </div>
                    )}
                   </div>
                </div>
                
                {optionalServiceList.length > 0 && (
                  <div className="mb-8 space-y-3 relative" ref={serviceDropdownRef}>
                    <p className="text-[10px] font-black text-text-secondary uppercase tracking-widest px-1">Optional Paid Services</p>
                    <button 
                      onClick={() => setIsServiceDropdownOpen(!isServiceDropdownOpen)}
                      className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all bg-white/[0.02] border-white/5 text-text-secondary hover:border-accent/30 group ${isServiceDropdownOpen ? 'border-accent/40 bg-accent/5' : ''}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-white/5 text-accent">
                          <Sparkles size={14} />
                        </div>
                        <span className="text-xs font-bold">
                          {selectedOptionalServices.length === 0 ? 'Select Add-on Services' : `${selectedOptionalServices.length} Selected`}
                        </span>
                      </div>
                      <ChevronDown size={18} className={`transition-transform ${isServiceDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {isServiceDropdownOpen && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-[#1e1e1e] border border-white/10 rounded-2xl p-4 shadow-[0_30px_60px_rgba(0,0,0,0.5)] z-[100] animate-in zoom-in-95 duration-200 max-h-[400px] overflow-y-auto no-scrollbar">
                        <div className="space-y-4">
                          {optionalServiceList.map((item) => {
                            const isSelected = selectedOptionalServices.includes(item.key);
                            return (
                              <div key={item.key} className="space-y-3">
                                <button 
                                  onClick={() => toggleOptionalService(item.key)}
                                  className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all ${isSelected ? 'bg-accent/10 border-accent/30 text-accent' : 'border-transparent hover:bg-white/5 text-text-secondary'}`}
                                >
                                  <div className="flex items-center gap-3">
                                    <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${isSelected ? 'bg-accent border-accent text-background' : 'border-white/10 text-transparent'}`}>
                                      <Check size={12} strokeWidth={4} />
                                    </div>
                                    <span className="text-xs font-bold capitalize">{item.label}</span>
                                  </div>
                                  <span className="text-xs font-black">₹{item.amount}</span>
                                </button>
                                
                                {item.key === 'meals' && isSelected && (
                                  <div className="pl-12 pr-3 py-2 flex flex-col gap-2 animate-in slide-in-from-top-2">
                                     <div className="flex items-center justify-between">
                                        <p className="text-[10px] font-black text-text-secondary uppercase tracking-widest">Guests for meals</p>
                                        <div className="flex items-center gap-3">
                                           <button onClick={() => setMealGuests(Math.max(1, mealGuests - 1))} className="w-7 h-7 rounded-full bg-white/5 flex items-center justify-center text-text-primary hover:bg-white/10 transition-colors"><Minus size={12} /></button>
                                           <span className="text-sm font-black w-4 text-center">{mealGuests}</span>
                                           <button onClick={() => setMealGuests(Math.min(totalGuestsCount, mealGuests + 1))} className="w-7 h-7 rounded-full bg-white/5 flex items-center justify-center text-text-primary hover:bg-white/10 transition-colors"><Plus size={12} /></button>
                                        </div>
                                     </div>
                                     <p className="text-[9px] text-text-secondary opacity-40 font-bold italic">Total: ₹{(item.amount || 0) * mealGuests}</p>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {!isRangeAvailable && !validationLoading && (
                  <div className="mb-6 p-4 bg-error/10 border border-error/20 rounded-2xl flex items-start gap-3 text-error animate-in slide-in-from-top-2">
                    <AlertCircle size={18} className="shrink-0 mt-0.5" />
                    <div>
                       <p className="text-xs font-black uppercase tracking-widest">Unavailable Selection</p>
                       <p className="text-[10px] font-medium mt-1 leading-relaxed">Some nights in this range are already booked or blocked in the calendar.</p>
                    </div>
                  </div>
                )}

                <button 
                  disabled={isReserving || !isRangeAvailable || validationLoading}
                  onClick={() => {
                    setIsReserving(true);
                    setTimeout(() => setIsReserving(false), 2000);
                  }}
                  className={`w-full py-5 text-background font-black rounded-2xl hover:scale-102 active:scale-98 transition-all shadow-xl mb-6 flex items-center justify-center gap-2 uppercase tracking-widest text-xs ${!isRangeAvailable ? 'bg-surface border border-white/5 text-text-secondary/30' : 'bg-gradient-to-r from-accent to-interactive shadow-accent/20'}`}
                >
                   {validationLoading ? <Loader2 className="animate-spin" size={20} /> : (isReserving ? <Loader2 className="animate-spin" size={20} /> : (!isRangeAvailable ? 'Sold Out' : <>Reserve Stay <ArrowRight size={20} /></>))}
                </button>

                <div className="space-y-4 text-sm font-medium border-b border-white/5 pb-6 mb-6">
                   <div className="flex justify-between items-center group">
                      <span className="text-text-secondary underline decoration-white/10 underline-offset-4 flex items-center gap-1.5 decoration-dashed">
                        Stay Cost ({pricing?.nights} nights)
                      </span>
                      <span className="text-text-primary font-bold">₹{pricing?.stayPrice.toLocaleString('en-IN')}</span>
                   </div>
                   
                   {pricing && pricing.extraGuests > 0 && (
                     <div className="flex justify-between items-center text-interactive/80 animate-in slide-in-from-left-2">
                        <span className="underline decoration-interactive/10 underline-offset-4 flex items-center gap-1.5 decoration-dashed">
                          <Users size={12} className="opacity-60" /> Extra guests ({pricing.extraGuests})
                        </span>
                        <span className="font-bold">₹{pricing.totalExtraGuestCharge.toLocaleString('en-IN')}</span>
                     </div>
                   )}

                   {selectedOptionalServices.length > 0 && pricing && (
                     <div className="flex justify-between items-center text-accent animate-in slide-in-from-left-2">
                        <span className="underline decoration-accent/10 underline-offset-4 decoration-dashed">Selected add-ons</span>
                        <span className="font-bold">₹{(pricing.optionalServicesTotal + pricing.cleaningFee).toLocaleString('en-IN')}</span>
                     </div>
                   )}
                   
                   <div className="flex justify-between items-center group">
                      <span className="text-text-secondary underline decoration-white/10 underline-offset-4 decoration-dashed">Service fee (5%)</span>
                      <span className="text-text-primary font-bold">₹{pricing?.serviceFee.toLocaleString('en-IN')}</span>
                   </div>
                </div>

                <div className="space-y-2 mb-10">
                  <div className="flex justify-between items-center text-lg font-black">
                     <span>Total before taxes</span>
                     <span className="text-text-primary">₹{pricing?.totalBeforeTax.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm font-bold text-text-secondary/60">
                     <span>GST (18%)</span>
                     <span>₹{pricing?.gst.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="pt-4 border-t border-white/5 flex justify-between items-center">
                    <span className="text-xl font-black text-text-primary uppercase tracking-tight">Final Amount</span>
                    <span className="text-2xl font-black text-accent shadow-accent/10 drop-shadow-sm">₹{pricing?.finalTotal.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="p-5 bg-error/5 border border-error/10 rounded-2xl flex items-start gap-4 mb-8">
                   <div className="w-10 h-10 rounded-full bg-error/20 flex items-center justify-center text-error shrink-0">
                      <AlertCircle size={18} />
                   </div>
                   <div>
                      <p className="text-[10px] font-black text-error uppercase tracking-widest mb-1">Cancellation Policy</p>
                      <p className="text-xs text-text-primary font-bold">{property.policies.cancellation} Terms</p>
                      <p className="text-[10px] text-text-secondary font-medium mt-1 leading-relaxed opacity-60">Full refund if cancelled 48 hours before check-in.</p>
                   </div>
                </div>

                <div className="flex gap-4 p-5 bg-white/5 rounded-2xl border border-white/10 group hover:border-accent/40 transition-colors">
                   <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center text-accent shrink-0 group-hover:scale-110 transition-transform">
                      <Info size={18} />
                   </div>
                   <div className="text-xs">
                      <p className="font-black text-text-primary mb-1 uppercase tracking-widest">2026 Epoch Active</p>
                      <p className="text-text-secondary font-medium leading-relaxed">The AI has synchronized all pricing variables for {property.address.city}.</p>
                   </div>
                </div>
                
                <div className="mt-8 flex justify-center">
                  <button className="flex items-center gap-2 text-xs font-bold text-text-secondary hover:text-text-primary opacity-30 hover:opacity-100 transition-all uppercase tracking-widest">
                    <Flag size={14} /> Report this listing
                  </button>
                </div>
             </div>
          </div>
        </div>

        <DescriptionModal isOpen={isDescriptionModalOpen} onClose={() => setIsDescriptionModalOpen(false)} content={property.description} title={property.title} />
        <PhotosModal isOpen={isPhotosModalOpen} onClose={() => setIsPhotosModalOpen(false)} images={property.images} title={property.title} />
        <AmenitiesModal isOpen={isAmenitiesModalOpen} onClose={() => setIsAmenitiesModalOpen(false)} amenities={property.amenities} />
        <BookingCalendarModal 
          isOpen={isCalendarModalOpen} 
          onClose={() => setIsCalendarModalOpen(false)} 
          availabilityData={availabilityData}
          startDate={startDate}
          endDate={endDate}
          onSelectRange={(s, e) => { setStartDate(s); setEndDate(e); }}
        />
      </main>
    </div>
  );
};

export default PropertyDetailsPage;