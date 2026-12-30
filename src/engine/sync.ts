import { initializeApp, getApps } from 'firebase/app';
import {
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  setDoc,
  Unsubscribe,
} from 'firebase/firestore';
import { CardSection } from './card';

export type TableTheme = 'emerald' | 'walnut' | 'navy';
export type TableDifficulty = 'friendly' | 'club' | 'sharks';

export interface PlayerStats {
  handsPlayed: number;
  handsWon: number;
  jokerSwaps: number;
  bestScore: number;
  arcadeBest: number;
}

export interface PlayerPrefs {
  theme: TableTheme;
  largeText: boolean;
  soundOn: boolean;
  hintsEnabled: boolean;
  difficulty: TableDifficulty;
}

export interface PlayerProfile {
  name: string;
  syncCode: string; // normalized lowercase 'word1-word2'
  completedLevels: string[];
  dailySolved: string[];
  passportSections: CardSection[];
  stats: PlayerStats;
  prefs: PlayerPrefs;
  savedGameJson: string; // Serialized Live Table state or ''
  updatedAt: number;
  version: 2;
}

// Public Firebase Web App config (safe in client bundles — security is enforced by Firestore Rules)
const FIREBASE_CONFIG = {
  projectId: 'mindys-mahjong-table',
  appId: '1:989528759492:web:751401d0bd0ccbe19dbd91',
  storageBucket: 'mindys-mahjong-table.firebasestorage.app',
  apiKey: 'AIzaSyBuMHKgNtjMWKjoFjuso2MWnDsgWNIfnwk',
  authDomain: 'mindys-mahjong-table.firebaseapp.com',
  messagingSenderId: '989528759492',
};

let dbInstance: ReturnType<typeof getFirestore> | null = null;

function getDb() {
  if (typeof window === 'undefined') return null;
  try {
    if (!dbInstance) {
      const app = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
      dbInstance = getFirestore(app);
    }
    return dbInstance;
  } catch {
    return null;
  }
}

// 64 x 64 = 4,096 warm, super-easy, unmistakable 2-word sync codes!
const FIRST_WORDS = [
  'sunny', 'happy', 'lucky', 'sweet', 'bright', 'golden', 'cozy', 'calm',
  'merry', 'kind', 'warm', 'royal', 'fresh', 'smart', 'clever', 'jolly',
  'gentle', 'blue', 'green', 'red', 'jade', 'ruby', 'amber', 'coral',
  'ivory', 'silver', 'pearl', 'mint', 'rose', 'lily', 'maple', 'cedar',
  'velvet', 'silk', 'honey', 'peach', 'berry', 'lemon', 'olive', 'sage',
  'plum', 'crisp', 'vivid', 'noble', 'proud', 'swift', 'bold', 'pure',
  'grand', 'fair', 'true', 'fine', 'soft', 'neat', 'tidy', 'wise',
  'starry', 'breezy', 'misty', 'spring', 'summer', 'autumn', 'winter', 'garden',
];

const SECOND_WORDS = [
  'bird', 'pear', 'plum', 'leaf', 'star', 'moon', 'rose', 'iris',
  'fern', 'pine', 'swan', 'dove', 'wren', 'finch', 'robin', 'lotus',
  'daisy', 'tulip', 'poppy', 'apple', 'mango', 'melon', 'basil', 'thyme',
  'clover', 'shell', 'wave', 'brook', 'cloud', 'spark', 'crown', 'tile',
  'jade', 'gem', 'ring', 'bell', 'harp', 'song', 'dance', 'smile',
  'bloom', 'petal', 'acorn', 'cedar', 'birch', 'willow', 'meadow', 'river',
  'creek', 'shore', 'harbor', 'island', 'valley', 'summit', 'breeze', 'glow',
  'comet', 'orbit', 'beacon', 'lantern', 'teacup', 'basket', 'pillow', 'quilt',
];

export function generateFriendlyCode(): string {
  const w1 = FIRST_WORDS[Math.floor(Math.random() * FIRST_WORDS.length)];
  const w2 = SECOND_WORDS[Math.floor(Math.random() * SECOND_WORDS.length)];
  return `${w1}-${w2}`;
}

export function normalizeSyncCode(raw: string): string {
  const parts = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z\s-]+/g, '')
    .split(/[\s-]+/)
    .filter(Boolean);
  if (parts.length !== 2) return '';
  const code = `${parts[0]}-${parts[1]}`;
  return /^[a-z]{3,12}-[a-z]{3,12}$/.test(code) ? code : '';
}

export function formatSyncCodeDisplay(code: string): string {
  return code.replace(/-/g, ' ').toUpperCase();
}

export function buildSyncShareUrl(code: string): string {
  if (typeof window === 'undefined') return '';
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?sync=${encodeURIComponent(code)}`;
}

export function sanitizeProfileForCloud(p: PlayerProfile): PlayerProfile {
  const safeName = (p.name || 'Friend').trim().slice(0, 32) || 'Friend';
  const safeTheme: TableTheme = ['emerald', 'walnut', 'navy'].includes(p.prefs?.theme)
    ? p.prefs.theme
    : 'emerald';
  const safeDiff: TableDifficulty = ['friendly', 'club', 'sharks'].includes(p.prefs?.difficulty)
    ? p.prefs.difficulty
    : 'friendly';

  const clampInt = (n: unknown) => {
    const v = Math.floor(Number(n) || 0);
    return Math.max(0, Math.min(1000000, v));
  };

  return {
    name: safeName,
    syncCode: p.syncCode,
    completedLevels: Array.from(new Set(p.completedLevels || [])).slice(0, 20),
    dailySolved: Array.from(new Set(p.dailySolved || [])).slice(0, 500),
    passportSections: Array.from(new Set(p.passportSections || [])).slice(0, 15) as CardSection[],
    stats: {
      handsPlayed: clampInt(p.stats?.handsPlayed),
      handsWon: clampInt(p.stats?.handsWon),
      jokerSwaps: clampInt(p.stats?.jokerSwaps),
      bestScore: clampInt(p.stats?.bestScore),
      arcadeBest: clampInt(p.stats?.arcadeBest),
    },
    prefs: {
      theme: safeTheme,
      largeText: Boolean(p.prefs?.largeText),
      soundOn: p.prefs?.soundOn !== undefined ? Boolean(p.prefs.soundOn) : true,
      hintsEnabled: p.prefs?.hintsEnabled !== undefined ? Boolean(p.prefs.hintsEnabled) : true,
      difficulty: safeDiff,
    },
    savedGameJson:
      typeof p.savedGameJson === 'string' && p.savedGameJson.length <= 44000
        ? p.savedGameJson
        : '',
    updatedAt: Math.max(0, Math.floor(Number(p.updatedAt) || Date.now())),
    version: 2,
  };
}

export async function fetchCloudProfile(syncCode: string): Promise<PlayerProfile | null> {
  const db = getDb();
  if (!db) return null;
  const code = normalizeSyncCode(syncCode);
  if (!code) return null;
  const snap = await getDoc(doc(db, 'profiles', code));
  if (!snap.exists()) return null;
  return sanitizeProfileForCloud(snap.data() as PlayerProfile);
}

export async function pushCloudProfile(profile: PlayerProfile): Promise<boolean> {
  const db = getDb();
  if (!db) return false;
  const code = normalizeSyncCode(profile.syncCode);
  if (!code) return false;
  const clean = sanitizeProfileForCloud({ ...profile, syncCode: code });
  await setDoc(doc(db, 'profiles', code), clean);
  return true;
}

export function subscribeCloudProfile(
  syncCode: string,
  onUpdate: (profile: PlayerProfile) => void,
  onStatus?: (status: 'synced' | 'offline') => void
): Unsubscribe | null {
  const db = getDb();
  if (!db) {
    onStatus?.('offline');
    return null;
  }
  const code = normalizeSyncCode(syncCode);
  if (!code) return null;
  return onSnapshot(
    doc(db, 'profiles', code),
    (snap) => {
      onStatus?.('synced');
      if (snap.exists()) {
        onUpdate(sanitizeProfileForCloud(snap.data() as PlayerProfile));
      }
    },
    () => {
      onStatus?.('offline');
    }
  );
}
