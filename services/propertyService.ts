
// Fix: Use compat Firestore API to resolve modular export errors
import firebase from 'firebase/compat/app';
import { db } from '../firebase';

export interface PropertyReview {
  authorName: string;
  avatar: string;
  date: string;
  content: string;
  rating: number;
}

export interface ServiceDetail {
  available: boolean;
  type?: string; 
  isChargeable: boolean;
  chargeAmount?: number;
}

export interface AvailabilitySlot {
  date: string; // YYYY-MM-DD
  status: 'available' | 'booked' | 'blocked';
  price: number;
  minStay?: number;
  cleaningFee?: number;
  guestInitials?: string;
  bookingId?: string;
}

export interface Property {
  id: string;
  title: string;
  location: string;
  address: {
    street: string;
    city: string;
    state: string;
    county: string;
    pinCode: string;
    gps?: { lat: number; lng: number };
  };
  price: {
    weekday: number;
    weekend: number;
    securityDeposit: number;
    cleaningFee: number;
  };
  rating: number;
  reviewCount: number;
  images: string[];
  description: string;
  type: string;
  host: {
    name: string;
    avatar: string;
    uid: string;
    isSuperhost: boolean;
    description: string;
  };
  stats: {
    guests: { base: number; max: number };
    bedrooms: number;
    beds: number;
    baths: number;
  };
  services: {
    petFriendly: ServiceDetail;
    pool: ServiceDetail;
    heatedPool: ServiceDetail;
    parking: ServiceDetail;
    caretaker: ServiceDetail;
    chef: ServiceDetail;
    kitchen: ServiceDetail;
    meals: ServiceDetail;
    turf: ServiceDetail;
    theatre: ServiceDetail;
    gym: ServiceDetail;
  };
  amenities: {
    basics: string[];
    dining: string[];
    bedroom: string[];
    bathroom: string[];
    property: string[];
    fun: string[];
    safety: string[];
  };
  policies: {
    checkIn: string;
    checkOut: string;
    cancellation: 'Flexible' | 'Moderate' | 'Fixed';
    smoking: boolean;
    parties: boolean;
    quiteHours: { from: string; to: string };
    poolTimings: { from: string; to: string };
    depositRefund: string;
  };
  reviews?: PropertyReview[];
}

/**
 * Fetches availability data for a specific property within a date range.
 */
export const getPropertyAvailability = async (propertyId: string, startDate: string, endDate: string): Promise<Record<string, AvailabilitySlot>> => {
  try {
    const snapshot = await db.collection('properties')
      .doc(propertyId)
      .collection('availability')
      .where('date', '>=', startDate)
      .where('date', '<=', endDate)
      .get();

    const data: Record<string, AvailabilitySlot> = {};
    snapshot.forEach(doc => {
      const slot = doc.data() as AvailabilitySlot;
      data[slot.date] = slot;
    });
    return data;
  } catch (error) {
    console.error("Error fetching availability:", error);
    return {};
  }
};

/**
 * Checks if a property is fully available between two dates.
 * Follows night-based logic: Guest occupies nights from start to (end - 1).
 * The checkout date (end) can be a check-in date for another guest.
 */
export const checkPropertyAvailabilityRange = async (propertyId: string, start: Date, end: Date): Promise<boolean> => {
  const startDateStr = start.toISOString().split('T')[0];
  // We only check up to the night BEFORE checkout
  const dayBeforeEnd = new Date(end.getTime() - 86400000);
  const endDateStr = dayBeforeEnd.toISOString().split('T')[0];
  
  const availability = await getPropertyAvailability(propertyId, startDateStr, endDateStr);
  
  const current = new Date(start);
  while (current < end) {
    const dateKey = current.toISOString().split('T')[0];
    const slot = availability[dateKey];
    // A date is only available if it is neither booked nor blocked.
    if (slot && (slot.status === 'booked' || slot.status === 'blocked')) {
      return false;
    }
    current.setDate(current.getDate() + 1);
  }
  
  return true;
};

/**
 * Updates availability for multiple dates at once.
 */
export const updateAvailabilityBatch = async (propertyId: string, slots: AvailabilitySlot[]) => {
  const batch = db.batch();
  const availabilityRef = db.collection('properties').doc(propertyId).collection('availability');

  slots.forEach(slot => {
    const docRef = availabilityRef.doc(slot.date);
    batch.set(docRef, slot, { merge: true });
  });

  await batch.commit();
};

export const getPropertiesPaginated = async (pageSize: number = 12, lastDoc?: any): Promise<{ properties: Property[], lastVisible: any }> => {
  try {
    let query = db.collection('properties').orderBy('id').limit(pageSize);
    
    if (lastDoc) {
      query = query.startAfter(lastDoc);
    }
    
    const snapshot = await query.get();
    const properties = snapshot.docs.map(doc => doc.data() as Property);
    const lastVisible = snapshot.docs[snapshot.docs.length - 1];
    
    return { properties, lastVisible };
  } catch (error: any) {
    console.error("Error fetching properties:", error);
    return { properties: [], lastVisible: null };
  }
};

export const createProperty = async (propertyData: Partial<Property>) => {
  try {
    const id = `prop-${Date.now()}`;
    const newProperty = {
      ...propertyData,
      id,
      rating: 5.0,
      reviewCount: 0,
      reviews: [],
      host: {
        ...propertyData.host,
        isSuperhost: propertyData.host?.isSuperhost || false,
      }
    };
    await db.collection('properties').doc(id).set(newProperty);
    return id;
  } catch (error: any) {
    console.error("Error creating property:", error);
    throw error;
  }
};

export const updateProperty = async (id: string, propertyData: Partial<Property>) => {
  try {
    await db.collection('properties').doc(id).update(propertyData);
    return id;
  } catch (error: any) {
    console.error("Error updating property:", error);
    throw error;
  }
};

export const getProperties = async (): Promise<Property[]> => {
  try {
    const snapshot = await db.collection('properties').limit(100).get();
    if (snapshot.empty) return [];
    return snapshot.docs.map(doc => doc.data() as Property);
  } catch (error: any) {
    console.error("Error fetching properties:", error);
    return [];
  }
};

export const getPropertiesByHost = async (hostUid: string): Promise<Property[]> => {
  try {
    const snapshot = await db.collection('properties').where('host.uid', '==', hostUid).get();
    return snapshot.docs.map(doc => doc.data() as Property);
  } catch (error: any) {
    console.error("Error fetching host properties:", error);
    return [];
  }
};

export const getProperty = async (id: string): Promise<Property | null> => {
  try {
    const docSnap = await db.collection('properties').doc(id).get();
    if (docSnap.exists) return docSnap.data() as Property;
    return null;
  } catch (error: any) {
    console.error("Error fetching property:", error);
    return null;
  }
};
