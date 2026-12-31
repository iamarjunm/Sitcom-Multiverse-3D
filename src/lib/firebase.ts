'use client';

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInAnonymously,
  signInWithPopup,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';
import { doc, getDoc, getFirestore, setDoc, type Firestore } from 'firebase/firestore';
import type { AvatarConfig } from '@/types/multiplayer';

const FIREBASE_CONFIG = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ?? '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? '',
};

export interface FirebaseServices {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  rtdb: Database;
}

let cachedServices: FirebaseServices | null = null;

function validEnv(v: string): boolean {
  const s = v.trim();
  return s.length > 4 && !s.includes('YOUR_') && !s.includes('xxxx');
}

export function isFirebaseConfigured(): boolean {
  return (
    validEnv(FIREBASE_CONFIG.apiKey) &&
    validEnv(FIREBASE_CONFIG.authDomain) &&
    validEnv(FIREBASE_CONFIG.databaseURL) &&
    validEnv(FIREBASE_CONFIG.projectId) &&
    validEnv(FIREBASE_CONFIG.appId)
  );
}

export function getFirebaseServices(): FirebaseServices {
  if (cachedServices) return cachedServices;
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase environment variables are not configured in .env.local.');
  }
  const app = getApps().length > 0 ? getApp() : initializeApp(FIREBASE_CONFIG);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const rtdb = getDatabase(app);
  cachedServices = { app, auth, db, rtdb };
  return cachedServices;
}

export async function signInGuest(displayName: string): Promise<User> {
  const { auth } = getFirebaseServices();
  const cleanName = displayName.trim().slice(0, 24) || 'Guest';
  const cred = await signInAnonymously(auth);
  if (cred.user.displayName !== cleanName) {
    try {
      await updateProfile(cred.user, { displayName: cleanName });
    } catch {
      // Non-fatal if profile update is rate limited
    }
  }
  return cred.user;
}

export async function signInGoogle(): Promise<User> {
  const { auth } = getFirebaseServices();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutOnline(): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const { auth } = getFirebaseServices();
  await signOut(auth);
}

export async function saveUserAvatarToFirestore(
  uid: string,
  avatar: AvatarConfig,
  eggsFound = 0
): Promise<void> {
  if (!isFirebaseConfigured()) return;
  try {
    const { db } = getFirebaseServices();
    const cleanName = avatar.displayName.trim().slice(0, 24) || 'Guest';
    const payload = {
      displayName: cleanName,
      avatar: {
        gender: avatar.gender,
        skinColor: avatar.skinColor,
        hairStyle: avatar.hairStyle,
        hairColor: avatar.hairColor,
        eyeColor: avatar.eyeColor,
        shirtColor: avatar.shirtColor,
        jacketColor: avatar.jacketColor,
        pantsColor: avatar.pantsColor,
        shoeColor: avatar.shoeColor,
        accessory: avatar.accessory,
        handProp: avatar.handProp,
      },
      eggsFound: Math.max(0, Math.min(100, Math.round(eggsFound))),
      updatedAt: Date.now(),
    };
    await setDoc(doc(db, 'users', uid), payload, { merge: true });
  } catch (err) {
    console.warn('[Stage99 Firebase] Could not persist avatar to Firestore:', err);
  }
}

export async function loadUserAvatarFromFirestore(uid: string): Promise<AvatarConfig | null> {
  if (!isFirebaseConfigured()) return null;
  try {
    const { db } = getFirebaseServices();
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (!data?.avatar || typeof data.avatar !== 'object') return null;
    const a = data.avatar as Partial<AvatarConfig>;
    if (a.gender !== 'male' && a.gender !== 'female') return null;
    return {
      displayName: typeof data.displayName === 'string' ? data.displayName.slice(0, 24) : 'Guest',
      gender: a.gender,
      skinColor: typeof a.skinColor === 'string' ? a.skinColor : '#e2b490',
      hairStyle: (a.hairStyle as AvatarConfig['hairStyle']) ?? 'classic',
      hairColor: typeof a.hairColor === 'string' ? a.hairColor : '#2e1d14',
      eyeColor: typeof a.eyeColor === 'string' ? a.eyeColor : '#366ea8',
      shirtColor: typeof a.shirtColor === 'string' ? a.shirtColor : '#f1f5f9',
      jacketColor: typeof a.jacketColor === 'string' ? a.jacketColor : '#253c5d',
      pantsColor: typeof a.pantsColor === 'string' ? a.pantsColor : '#1f2937',
      shoeColor: typeof a.shoeColor === 'string' ? a.shoeColor : '#334155',
      accessory: (a.accessory as AvatarConfig['accessory']) ?? 'none',
      handProp: (a.handProp as AvatarConfig['handProp']) ?? 'none',
    };
  } catch {
    return null;
  }
}
