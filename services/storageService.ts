
// Fix: Use compat Storage API to resolve modular export errors
import { storage } from '../firebase';

export const uploadProfileImage = async (uid: string, file: File): Promise<string> => {
  // Fix: Use compat storage.ref() and put() methods
  const fileRef = storage.ref(`profile_images/${uid}/${file.name}`);
  await fileRef.put(file);
  const downloadURL = await fileRef.getDownloadURL();
  return downloadURL;
};

/**
 * Uploads a property image to Firebase Storage and returns the permanent download URL.
 */
export const uploadPropertyImage = async (propertyId: string, file: File): Promise<string> => {
  // Create a unique filename to avoid collisions
  const timestamp = Date.now();
  const fileRef = storage.ref(`properties/${propertyId}/${timestamp}_${file.name}`);
  await fileRef.put(file);
  const downloadURL = await fileRef.getDownloadURL();
  return downloadURL;
};
