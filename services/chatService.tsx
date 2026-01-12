import firebase from 'firebase/compat/app';
import { db } from '../firebase';

export interface Message {
  id: string;
  senderId: string;
  content: string;
  type: 'text' | 'image' | 'system';
  timestamp: any;
  readBy: string[];
}

export interface Conversation {
  id: string;
  participants: string[];
  lastMessage: {
    content: string;
    timestamp: any;
    unread: boolean;
    // Fix: Added missing senderId to lastMessage interface to allow checking message origin in the inbox
    senderId?: string;
  };
  context: {
    propertyId: string;
    propertyTitle: string;
    propertyImage: string;
    startDate: any;
    endDate: any;
    status: 'inquiry' | 'booked' | 'concluded';
  };
  metadata: {
    hostId: string;
    guestId: string;
  };
}

// 🛡️ LEAK PREVENTION: Regex patterns for phone/email
const SAFETY_PATTERNS = [
  /[0-9]{10}/,                 // 10-digit numbers
  /[0-9]{3}-[0-9]{3}-[0-9]{4}/,// Phone format
  /\S+@\S+\.\S+/,              // Email format
  /(wa\.me|whatsapp)/i         // WhatsApp links
];

export const chatService = {
  // 1. Create/Find a thread based on CONTEXT (User + Property + Dates)
  startConversation: async (
    guestId: string, 
    hostId: string, 
    propertyData: { id: string; title: string; image: string },
    dateRange: { start: Date; end: Date }
  ) => {
    // Check if a conversation already exists for this specific trip
    const existing = await db.collection('conversations')
      .where('participants', 'array-contains', guestId)
      .where('context.propertyId', '==', propertyData.id)
      .get();
      
    // Filter locally because Firestore can't do complex ORs easily on dates
    const match = existing.docs.find(doc => {
        const data = doc.data();
        return data.metadata.hostId === hostId;
    });

    if (match) return match.id;

    // Create new Contextual Thread
    const newDoc = await db.collection('conversations').add({
      participants: [guestId, hostId],
      metadata: { guestId, hostId },
      context: {
        propertyId: propertyData.id,
        propertyTitle: propertyData.title,
        propertyImage: propertyData.image,
        startDate: dateRange.start,
        endDate: dateRange.end,
        status: 'inquiry'
      },
      // Fix: Populated senderId in the initial lastMessage of a new conversation
      lastMessage: {
        content: 'New Inquiry',
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        senderId: guestId,
        unread: true
      },
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    return newDoc.id;
  },

  // 2. Send Message with LEAK PROTECTION
  sendMessage: async (conversationId: string, senderId: string, content: string, type: 'text' | 'image' = 'text') => {
    
    // A. CLIENT-SIDE GUARD: Block obvious leaks immediately
    if (type === 'text') {
        const hasLeak = SAFETY_PATTERNS.some(pattern => pattern.test(content));
        if (hasLeak) {
            throw new Error("Safety Block: Sharing contact details is not allowed before booking.");
        }
    }

    const batch = db.batch();
    const messageRef = db.collection('conversations').doc(conversationId).collection('messages').doc();
    const convRef = db.collection('conversations').doc(conversationId);

    // B. Add Message
    batch.set(messageRef, {
      senderId,
      content,
      type,
      timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      readBy: [senderId]
    });

    // C. Update Parent Thread (Atomic write)
    batch.update(convRef, {
      lastMessage: {
        content: type === 'image' ? '📷 Photo' : content,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        senderId,
        unread: true
      }
    });

    await batch.commit();
  },

  // 3. Real-time Message Listener
  subscribeToMessages: (conversationId: string, callback: (msgs: Message[]) => void) => {
    return db.collection('conversations')
      .doc(conversationId)
      .collection('messages')
      .orderBy('timestamp', 'asc')
      .onSnapshot(snap => {
        const msgs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message));
        callback(msgs);
      });
  },

  // 4. Real-time Inbox Listener
  subscribeToInbox: (userId: string, callback: (convs: Conversation[]) => void) => {
    return db.collection('conversations')
      .where('participants', 'array-contains', userId)
      .orderBy('lastMessage.timestamp', 'desc')
      .onSnapshot(snap => {
        const convs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Conversation));
        callback(convs);
      });
  }
};