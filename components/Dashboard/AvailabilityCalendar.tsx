
import React, { useState, useEffect, useMemo, useRef } from 'react';
import firebase from 'firebase/compat/app';
import { 
  ChevronLeft, 
  ChevronRight, 
  IndianRupee, 
  Check, 
  Sparkles, 
  TrendingUp, 
  Loader2, 
  Calendar as CalendarIcon,
  Zap,
  Info,
  History,
  PartyPopper,
  CalendarDays,
  BrainCircuit,
  Globe,
  MousePointer2
} from 'lucide-react';
import { Property, AvailabilitySlot, getPropertyAvailability, updateAvailabilityBatch } from '../../services/propertyService';
import { GoogleGenAI } from "@google/genai";

interface HolidayInfo {
  name: string;
  significance: string;
  isNational: boolean;
}

interface AvailabilityCalendarProps {
  user: firebase.User;
  hostProperties: Property[];
  initialPropertyId?: string;
}

const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const AvailabilityCalendar: React.FC<AvailabilityCalendarProps> = ({ user, hostProperties, initialPropertyId }) => {
  const [selectedPropertyId, setSelectedPropertyId] = useState(initialPropertyId || hostProperties[0]?.id || '');
  // Living in 2026: Force default view to January 2026
  const [currentDate, setCurrentDate] = useState(new Date(2026, 0, 1));
  const [availability, setAvailability] = useState<Record<string, AvailabilitySlot>>({});
  const [loading, setLoading] = useState(false);
  const [selectedDates, setSelectedDates] = useState<Set<string>>(new Set());
  const [lastClickedDate, setLastClickedDate] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [aiHolidays, setAiHolidays] = useState<Record<string, HolidayInfo>>({});
  const [syncingHolidays, setSyncingHolidays] = useState(false);
  
  useEffect(() => {
    if (initialPropertyId) {
      setSelectedPropertyId(initialPropertyId);
    }
  }, [initialPropertyId]);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  // Sidebar states
  const [bulkPrice, setBulkPrice] = useState<string>('');
  const [bulkStatus, setBulkStatus] = useState<'available' | 'blocked'>('available');
  const [bulkMinStay, setBulkMinStay] = useState<number>(1);

  const selectedProperty = useMemo(() => 
    hostProperties.find(p => p.id === selectedPropertyId), 
    [selectedPropertyId, hostProperties]
  );

  /**
   * AI HOLIDAY AGENT: Uses Gemini to fetch public holidays for India.
   */
  const syncHolidaysWithAI = async () => {
    if (!selectedProperty) return;
    setSyncingHolidays(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const year = currentDate.getFullYear();
      
      const prompt = `Act as an Indian national holiday analyst. 
      Return a JSON object of all major public and national holidays for India in ${year}.
      Format: { "YYYY-MM-DD": { "name": "Name of Holiday", "significance": "Short reason why it's a holiday", "isNational": true/false } }
      Include dates like: Republic Day (Jan 26), Independence Day (Aug 15), Gandhi Jayanti (Oct 2), Holi, Diwali, Eid, Christmas, etc.
      ONLY return the raw JSON, no other text.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
      });

      const text = response.text || '{}';
      const cleaned = text.replace(/```json|```/g, '').trim();
      const holidays = JSON.parse(cleaned);
      setAiHolidays(prev => ({ ...prev, ...holidays }));
    } catch (error) {
      console.error("AI Holiday Agent failed:", error);
    } finally {
      setSyncingHolidays(false);
    }
  };

  useEffect(() => {
    if (selectedPropertyId) {
      loadMonthAvailability();
      syncHolidaysWithAI();
    }
  }, [selectedPropertyId, currentDate.getFullYear(), currentDate.getMonth()]);

  const loadMonthAvailability = async () => {
    setLoading(true);
    const start = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString().split('T')[0];
    const end = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).toISOString().split('T')[0];
    
    const data = await getPropertyAvailability(selectedPropertyId, start, end);
    setAvailability(data);
    setLoading(false);
  };

  const getCalendarDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push({ day: null, isCurrentMonth: false, date: null });
    }
    
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(year, month, i);
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      days.push({ 
        day: i, 
        isCurrentMonth: true, 
        date: dateStr,
        isPast: d < today,
        // Friday (5), Saturday (6), and Sunday (0) are weekends as requested
        isWeekend: d.getDay() === 0 || d.getDay() === 5 || d.getDay() === 6,
        holiday: aiHolidays[dateStr] || null
      });
    }
    return days;
  };

  const handleDateClick = (e: React.MouseEvent, dateStr: string, isPast: boolean) => {
    if (isPast) return;

    setSelectedDates(prev => {
      const next = new Set(prev);
      
      if (e.ctrlKey || e.metaKey) {
        if (next.has(dateStr)) next.delete(dateStr);
        else next.add(dateStr);
      } else if (e.shiftKey && lastClickedDate) {
        const startStr = lastClickedDate < dateStr ? lastClickedDate : dateStr;
        const endStr = lastClickedDate < dateStr ? dateStr : lastClickedDate;
        const start = new Date(startStr);
        const end = new Date(endStr);
        const current = new Date(start);
        while (current <= end) {
          next.add(current.toISOString().split('T')[0]);
          current.setDate(current.getDate() + 1);
        }
      } else {
        next.clear();
        next.add(dateStr);
      }
      return next;
    });

    setLastClickedDate(dateStr);
  };

  const holidayInsights = useMemo(() => {
    if (selectedDates.size === 0) return null;
    const dates = Array.from(selectedDates) as string[];
    for (const date of dates) {
      const h = aiHolidays[date];
      if (h) {
        const d = new Date(date);
        const day = d.getDay();
        let strategy = "Premium Rate Suggested";
        if (day === 5 || day === 1) strategy = "Long Weekend Opportunity";
        if (day === 4 || day === 2) strategy = "Bridge Holiday - Demand Likely High";
        return { date, ...h, strategy };
      }
    }
    return null;
  }, [selectedDates, aiHolidays]);

  const handleSaveBatch = async () => {
    if (selectedDates.size === 0) return;
    setUpdating(true);
    
    const datesToUpdate = Array.from(selectedDates) as string[];
    const slots: AvailabilitySlot[] = datesToUpdate.map(date => {
      const d = new Date(date);
      // Weekend definition sync
      const isWeekend = d.getDay() === 0 || d.getDay() === 5 || d.getDay() === 6;
      const defaultRate = isWeekend ? (selectedProperty?.price.weekend || 0) : (selectedProperty?.price.weekday || 0);
      return {
        date,
        status: bulkStatus,
        price: bulkPrice ? Number(bulkPrice) : defaultRate,
        minStay: bulkMinStay
      };
    });

    try {
      await updateAvailabilityBatch(selectedPropertyId, slots);
      await loadMonthAvailability();
      setSelectedDates(new Set());
      setBulkPrice('');
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-8 h-full max-h-full overflow-hidden animate-in fade-in duration-700">
      <div className="flex-1 flex flex-col min-h-0 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 shrink-0">
          <div className="flex flex-col gap-0.5">
             <div className="flex items-center gap-2">
               <h2 className="text-2xl font-black text-text-primary tracking-tight">Availability Matrix</h2>
               {syncingHolidays && <Loader2 className="animate-spin text-magic" size={16} />}
             </div>
             <p className="text-[10px] text-text-secondary font-medium uppercase tracking-widest opacity-60 flex items-center gap-1.5">
               <Globe size={10} /> REAL-WORLD SYNC: INDIA CENTRAL
             </p>
          </div>

          <div className="flex items-center gap-3">
            <select 
              value={selectedPropertyId}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
              className="bg-surface border border-white/10 rounded-xl py-2 pl-4 pr-8 text-xs font-bold text-text-primary outline-none focus:ring-1 focus:ring-accent/40 cursor-pointer"
            >
              {hostProperties.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>

            <div className="flex items-center gap-2 bg-surface p-1 rounded-xl border border-white/5 shadow-inner">
              <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))} className="p-1.5 hover:bg-white/5 rounded-lg text-text-secondary transition-colors"><ChevronLeft size={16} /></button>
              <span className="text-[10px] font-black uppercase tracking-widest text-text-primary min-w-[120px] text-center">{currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
              <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))} className="p-1.5 hover:bg-white/5 rounded-lg text-text-secondary transition-colors"><ChevronRight size={16} /></button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-6 py-3 border-y border-white/5 mb-4 shrink-0">
           <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-white/5 border border-white/20" /><span className="text-[9px] font-black uppercase tracking-widest text-text-secondary">Available</span></div>
           <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-surface border border-white/10 overflow-hidden relative"><div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #fff, #fff 1px, transparent 1px, transparent 4px)' }} /></div><span className="text-[9px] font-black uppercase tracking-widest text-text-secondary">Blocked</span></div>
           <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-error/10 border border-error/40 shadow-[0_0_8px_rgba(239,83,80,0.2)]" /><span className="text-[9px] font-black uppercase tracking-widest text-text-secondary">Booked</span></div>
           <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-magic/40 border border-magic/60" /><span className="text-[9px] font-black uppercase tracking-widest text-text-secondary">Holiday</span></div>
           <div className="flex items-center gap-2 opacity-30"><div className="w-3 h-3 rounded bg-background border border-white/5" /><span className="text-[9px] font-black uppercase tracking-widest text-text-secondary">Past</span></div>
        </div>

        <div className="flex-1 flex flex-col min-h-0 relative">
          {loading && <div className="absolute inset-0 bg-background/40 backdrop-blur-[1px] z-50 flex items-center justify-center rounded-3xl"><Loader2 className="animate-spin text-accent" size={32} /></div>}
          
          <div className="grid grid-cols-7 gap-1.5 shrink-0 mb-1.5">
            {DAYS.map(day => <div key={day} className="py-2 text-center text-[9px] font-black text-text-secondary opacity-30 tracking-widest uppercase">{day}</div>)}
          </div>
          
          <div className="grid grid-cols-7 grid-rows-6 gap-2 flex-1 min-h-0">
            {getCalendarDays().map((day, idx) => {
              if (!day.day) return <div key={`empty-${idx}`} className="bg-transparent" />;
              const slot = day.date ? availability[day.date] : null;
              const isSelected = day.date ? selectedDates.has(day.date) : false;
              const isBooked = slot?.status === 'booked';
              const isBlocked = slot?.status === 'blocked';
              const isHoliday = !!day.holiday;
              const isPast = day.isPast;
              const isWeekend = day.isWeekend;
              
              const defaultPrice = isWeekend 
                ? (selectedProperty?.price.weekend || 0) 
                : (selectedProperty?.price.weekday || 0);
              const displayPrice = slot?.price || defaultPrice;

              return (
                <div 
                  key={idx} 
                  onClick={(e) => day.date && handleDateClick(e, day.date, !!isPast)}
                  className={`
                    relative flex flex-col p-3 rounded-xl border transition-all cursor-pointer overflow-hidden min-h-0 select-none
                    ${isPast ? 'opacity-20 cursor-not-allowed bg-transparent border-transparent' : ''}
                    ${isSelected ? 'border-accent bg-accent/10 ring-2 ring-accent/30 z-10 scale-[0.98]' : 'border-white/5'}
                    ${isBooked ? 'bg-[#0a0a0a] border-error/20' : isBlocked ? 'bg-surface/60' : isHoliday ? 'bg-magic/15 border-magic/40 shadow-[0_0_15px_rgba(124,77,255,0.25)]' : !isPast ? 'bg-surface/20 hover:bg-surface/40' : ''}
                  `}
                >
                  {day.date && isBlocked && <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #fff, #fff 1px, transparent 1px, transparent 10px)' }} />}
                  
                  <div className="flex justify-between items-start mb-1 shrink-0">
                    <span className={`text-[18px] font-black leading-none ${isSelected ? 'text-accent' : isBooked ? 'text-error' : isHoliday ? 'text-magic' : isPast ? 'text-text-secondary' : 'text-text-primary opacity-90'}`}>
                      {day.day}
                    </span>
                    {isWeekend && !isPast && <Zap size={10} className={`${isHoliday ? 'text-magic' : 'text-interactive'} opacity-50`} strokeWidth={3} />}
                  </div>

                  {isHoliday && (
                    <div className="bg-magic/20 text-magic text-[11px] font-black px-2 py-2 rounded-lg uppercase tracking-tight mb-1 truncate shadow-lg border border-magic/30 animate-in zoom-in-95 duration-300">
                      {day.holiday.name}
                    </div>
                  )}
                  
                  <div className="mt-auto flex flex-col items-end shrink-0">
                    {isBooked ? (
                      <div className="w-6 h-6 rounded-full bg-error/20 flex items-center justify-center text-error border border-error/30 text-[9px] font-black shadow-lg">
                        {slot?.guestInitials || 'JD'}
                      </div>
                    ) : (
                      <div className="flex flex-col items-end">
                        <span className={`text-[13px] font-black tracking-tight ${isBlocked ? 'text-text-secondary opacity-40 line-through' : 'text-text-primary'}`}>
                          ₹{displayPrice.toLocaleString('en-IN')}
                        </span>
                        {(isWeekend || isHoliday) && !isBlocked && !isPast && (
                          <span className={`text-[9px] font-black uppercase tracking-[0.1em] mt-0.5 ${isHoliday ? 'text-magic' : 'text-interactive/70'}`}>
                            {isHoliday ? 'Holiday' : 'Weekend'}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {isPast && <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.03]"><History size={24} /></div>}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="w-full lg:w-[380px] shrink-0 min-h-0 overflow-y-auto no-scrollbar pb-10">
        <div className="bg-surface rounded-[40px] border border-white/10 shadow-2xl p-8 sticky top-0 overflow-hidden">
          <div className="relative space-y-8">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-3">
                 <div className="p-2.5 bg-accent/10 rounded-2xl text-accent"><CalendarIcon size={20} /></div>
                 <h3 className="text-xl font-black text-text-primary tracking-tight">Price settings</h3>
              </div>
              <p className="text-[11px] text-text-secondary font-medium leading-relaxed">
                {selectedDates.size === 0 
                  ? "Select one or more dates to begin matrix configuration." 
                  : `Configuring ${selectedDates.size} selected night${selectedDates.size > 1 ? 's' : ''}.`}
              </p>
            </div>

            {holidayInsights && (
              <div className="p-6 bg-magic/10 border border-magic/30 rounded-[32px] animate-in slide-in-from-top-4 duration-500 shadow-[0_15px_40px_rgba(124,77,255,0.25)] relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:rotate-12 transition-transform">
                   <PartyPopper size={56} className="text-magic" />
                </div>
                <div className="flex items-center gap-3 mb-3 relative">
                   <div className="p-2.5 bg-magic/20 rounded-xl text-magic"><BrainCircuit size={18} /></div>
                   <h4 className="text-[11px] font-black uppercase text-magic tracking-widest">{holidayInsights.strategy}</h4>
                </div>
                <p className="text-[16px] font-black text-text-primary mb-2 uppercase tracking-tight">{holidayInsights.name}</p>
                <p className="text-[11px] text-text-secondary leading-relaxed font-medium mb-4">{holidayInsights.significance}</p>
                <div className="flex items-center gap-2 text-[10px] font-black uppercase text-magic bg-magic/15 px-4 py-2.5 rounded-xl border border-magic/30">
                   <TrendingUp size={14} strokeWidth={3} /> Matrix Alert: Premium Pricing Advised
                </div>
              </div>
            )}

            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-text-secondary opacity-60">Inventory Status</label>
                <div className="flex p-1.5 bg-background rounded-2xl border border-white/5">
                  <button onClick={() => setBulkStatus('available')} className={`flex-1 py-3.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${bulkStatus === 'available' ? 'bg-accent text-background shadow-lg shadow-accent/20' : 'text-text-secondary hover:bg-white/5'}`}>Available</button>
                  <button onClick={() => setBulkStatus('blocked')} className={`flex-1 py-3.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${bulkStatus === 'blocked' ? 'bg-surface text-text-primary border border-white/10' : 'text-text-secondary hover:bg-white/5'}`}>Blocked</button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center px-1">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-text-secondary opacity-60">Nightly Rate Override</label>
                  <button className="text-[10px] font-black text-magic uppercase tracking-widest flex items-center gap-1.5 hover:text-magic/80 transition-colors"><Sparkles size={12} /> AI Price</button>
                </div>
                <div className="relative">
                  <IndianRupee size={18} className="absolute left-6 top-1/2 -translate-y-1/2 text-accent" />
                  <input type="number" value={bulkPrice} onChange={(e) => setBulkPrice(e.target.value)} placeholder="Matrix Rate" className="w-full bg-background border border-white/10 rounded-[24px] py-6 pl-14 pr-6 text-2xl font-black text-text-primary focus:ring-2 focus:ring-accent/40 outline-none transition-all placeholder:text-text-secondary/10" />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-text-secondary opacity-60 flex items-center gap-2">Min. Stay Requirement <Info size={12} /></label>
                <div className="flex items-center gap-4 bg-background border border-white/5 rounded-[20px] p-1.5 px-5">
                   <button onClick={() => setBulkMinStay(Math.max(1, bulkMinStay - 1))} className="p-2.5 text-text-secondary hover:text-text-primary transition-colors"><Minus size={16} /></button>
                   <span className="flex-1 text-center text-[15px] font-black">{bulkMinStay} Nights</span>
                   <button onClick={() => setBulkMinStay(bulkMinStay + 1)} className="p-2.5 text-text-secondary hover:text-text-primary transition-colors"><Plus size={16} /></button>
                </div>
              </div>
            </div>

            <div className="pt-2 space-y-4">
              <button 
                onClick={handleSaveBatch}
                disabled={selectedDates.size === 0 || updating}
                className="w-full py-6 bg-gradient-to-r from-accent to-interactive text-background font-black rounded-[24px] hover:scale-[1.02] active:scale-[0.98] transition-all shadow-2xl shadow-accent/30 disabled:opacity-30 disabled:grayscale flex items-center justify-center gap-3 uppercase tracking-widest text-[13px]"
              >
                {updating ? <Loader2 size={20} className="animate-spin" /> : <><Check size={20} strokeWidth={4} /> Update Matrix</>}
              </button>
              
              {selectedDates.size > 0 && (
                <button onClick={() => setSelectedDates(new Set())} className="w-full py-2.5 text-[10px] font-black text-text-secondary uppercase tracking-[0.4em] hover:text-text-primary transition-colors flex items-center justify-center gap-2">
                  <MousePointer2 size={12} /> Clear Selection
                </button>
              )}
            </div>

            <div className="p-6 bg-accent/5 border border-accent/10 rounded-[32px] flex items-start gap-4">
               <TrendingUp className="text-accent shrink-0 mt-0.5" size={20} strokeWidth={3} />
               <div className="space-y-1">
                  <p className="font-black text-accent uppercase tracking-widest text-[10px]">Matrix Intelligence</p>
                  <p className="text-[11px] leading-relaxed text-text-primary/70 font-medium tracking-tight">Weekend rates automatically applied to Friday, Saturday & Sunday.</p>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Minus = ({ size, className }: { size: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const Plus = ({ size, className }: { size: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

export default AvailabilityCalendar;
