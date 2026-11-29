import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID?.trim() || '',
};

const REQUIRED_KEYS = ['apiKey', 'authDomain', 'projectId', 'appId'];

export const isFirebaseConfigured = REQUIRED_KEYS.every((key) => {
  const value = firebaseConfig[key];
  return Boolean(value) && !value.startsWith('YOUR_') && !value.includes('demo-placeholder');
});

export const cloudinaryConfig = {
  cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim() || '',
  uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim() || '',
};

export const isCloudinaryConfigured = Boolean(
  cloudinaryConfig.cloudName && cloudinaryConfig.uploadPreset
);

export const SCHOOL_CONFIG = {
  name: import.meta.env.VITE_SCHOOL_NAME?.trim() || 'Trường THCS An Tâm',
  hotline: import.meta.env.VITE_SCHOOL_HOTLINE?.trim() || '024.3800.1111',
};

export const COUNSELOR_PIN = import.meta.env.VITE_COUNSELOR_PIN?.trim() || '1234';

let cachedDb = null;
let initError = null;

/**
 * Khởi tạo Firestore an toàn (Zero-Crash).
 * Nếu chưa có khóa hoặc khởi tạo thất bại, trả về null để db.js dùng Local Demo Mode.
 */
export function getFirestoreDb() {
  if (!isFirebaseConfigured) return null;
  if (cachedDb) return cachedDb;
  if (initError) return null;

  try {
    const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    cachedDb = getFirestore(app);
    return cachedDb;
  } catch (error) {
    initError = error;
    console.warn(
      '[An Tâm Học Đường] Không thể khởi tạo Firebase, chuyển sang Local Demo Mode:',
      error
    );
    return null;
  }
}
