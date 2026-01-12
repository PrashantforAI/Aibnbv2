import firebase from 'firebase/compat/app';
import { db } from '../firebase';

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'booking' | 'system' | 'security' | 'promotion';
  read: boolean;
  createdAt: any;
  link?: string;
}

export const notificationService = {
  // Real-time listener for the bell icon
  subscribeToNotifications: (userId: string, callback: (notifs: AppNotification[]) => void) => {
    return db.collection('notifications')
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(20)
      .onSnapshot(snapshot => {
        const notifs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AppNotification));
        callback(notifs);
      });
  },

  markAsRead: async (notificationId: string) => {
    await db.collection('notifications').doc(notificationId).update({ read: true });
  },

  // Internal use: Trigger a system alert
  createNotification: async (userId: string, title: string, message: string, type: AppNotification['type']) => {
    await db.collection('notifications').add({
      userId,
      title,
      message,
      type,
      read: false,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  }
};