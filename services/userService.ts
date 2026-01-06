
// Fix: Use compat Firestore and Auth APIs to resolve modular export errors
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';
import { db } from '../firebase';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  bio?: string;
  location?: string;
  phone?: string;
  language?: string;
  occupation?: string;
  interests?: string[];
  travelerSince: any;
  isSuperhost?: boolean;
  stats?: {
    nightsSpent: number;
    tripsCount: number;
    reviewsCount: number;
  };
}

export interface UserTrip {
  id?: string;
  userId: string;
  propertyTitle: string;
  location: string;
  date: string;
  image: string;
  rating: number;
}

export interface UserReview {
  id?: string;
  targetUid: string;
  authorUid?: string;
  authorName: string;
  authorRole: string;
  content: string;
  date: any;
  rating?: number;
}

export const ensureUserProfile = async (user: firebase.User) => {
  if (!user || !user.uid) return null;
  
  try {
    const userRef = db.collection('users').doc(user.uid);
    const docSnap = await userRef.get();

    if (!docSnap.exists) {
      const newProfile: UserProfile = {
        uid: user.uid,
        displayName: user.displayName || user.email?.split('@')[0] || 'Member',
        email: user.email || '',
        photoURL: user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`,
        travelerSince: firebase.firestore.FieldValue.serverTimestamp(),
        bio: "",
        location: '',
        phone: '',
        language: '',
        occupation: '',
        interests: [],
        isSuperhost: false,
        stats: {
          nightsSpent: 0,
          tripsCount: 0,
          reviewsCount: 0
        }
      };

      await userRef.set(newProfile);
      return newProfile;
    }
    
    return docSnap.data() as UserProfile;
  } catch (error: any) {
    console.warn("User profile initialization issue:", error.message);
    return null;
  }
};

export const updateUserProfile = async (uid: string, data: Partial<UserProfile>) => {
  if (!uid) throw new Error("UID is required for update");
  try {
    const userRef = db.collection('users').doc(uid);
    await userRef.update(data);
  } catch (error: any) {
    console.error("Update profile error:", error.message);
    throw error;
  }
};

export const getUserProfile = async (uid: string) => {
  if (!uid) return null;
  
  try {
    const userRef = db.collection('users').doc(uid);
    const docSnap = await userRef.get();
    if (!docSnap.exists) {
      console.warn(`No profile document found for UID: ${uid}`);
      return null;
    }
    return docSnap.data() as UserProfile;
  } catch (error: any) {
    // If you see "Missing or insufficient permissions" here, 
    // it means your Firestore Rules in the Firebase Console are blocking the read.
    console.error(`Firestore Read Error for UID ${uid}:`, error.message);
    return null;
  }
};

export const getUserTrips = async (uid: string): Promise<UserTrip[]> => {
  if (!uid) return [];
  try {
    const snapshot = await db.collection('trips').where('userId', '==', uid).get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserTrip));
  } catch (error: any) {
    console.error("Error fetching trips:", error);
    return [];
  }
};

export const getUserReviews = async (uid: string): Promise<UserReview[]> => {
  if (!uid) return [];
  try {
    const snapshot = await db.collection('reviews').where('targetUid', '==', uid).get();
    const reviews = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserReview));
    return reviews.sort((a, b) => {
      const dateA = a.date instanceof firebase.firestore.Timestamp ? a.date.toMillis() : 0;
      const dateB = b.date instanceof firebase.firestore.Timestamp ? b.date.toMillis() : 0;
      return dateB - dateA;
    });
  } catch (error: any) {
    console.error("Error fetching reviews:", error);
    return [];
  }
};

export const getReviewsGivenByUser = async (uid: string): Promise<UserReview[]> => {
  if (!uid) return [];
  try {
    const snapshot = await db.collection('reviews').where('authorUid', '==', uid).get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserReview));
  } catch (error: any) {
    console.error("Error fetching given reviews:", error);
    return [];
  }
};
