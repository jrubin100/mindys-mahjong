import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CardSection } from '../engine/card';
import {
  fetchCloudProfile,
  formatSyncCodeDisplay,
  generateFriendlyCode,
  normalizeSyncCode,
  PlayerPrefs,
  PlayerProfile,
  PlayerStats,
  pushCloudProfile,
  sanitizeProfileForCloud,
  subscribeCloudProfile,
} from '../engine/sync';

const PROFILE_STORAGE_KEY = 'mindy_mj_profile_v2';
const ONBOARDED_KEY = 'mindy_mj_onboarded_v2';

function createDefaultProfile(): PlayerProfile {
  // Smoothly migrate any Version 1 progress already saved on Mindy's or Sima's device!
  let legacyCompleted: string[] = [];
  let legacyDaily: string[] = [];
  let legacyPrefs: Partial<PlayerPrefs> = {};
  try {
    legacyCompleted = JSON.parse(localStorage.getItem('mindy_mj_completed') || '[]');
    legacyDaily = JSON.parse(localStorage.getItem('mindy_mj_daily_solved') || '[]');
    legacyPrefs = JSON.parse(localStorage.getItem('mindy_mj_prefs') || '{}');
    const savedHints = localStorage.getItem('mindy_mj_hints_on');
    if (savedHints !== null) legacyPrefs.hintsEnabled = savedHints === 'true';
  } catch {
    // ignore
  }

  return sanitizeProfileForCloud({
    name: 'Mindy',
    syncCode: generateFriendlyCode(),
    completedLevels: legacyCompleted,
    dailySolved: legacyDaily,
    passportSections: [],
    stats: {
      handsPlayed: 0,
      handsWon: 0,
      jokerSwaps: 0,
      bestScore: 0,
      arcadeBest: 0,
    },
    prefs: {
      theme: legacyPrefs.theme || 'emerald',
      largeText: Boolean(legacyPrefs.largeText),
      soundOn: legacyPrefs.soundOn !== undefined ? Boolean(legacyPrefs.soundOn) : true,
      hintsEnabled: legacyPrefs.hintsEnabled !== undefined ? Boolean(legacyPrefs.hintsEnabled) : true,
      difficulty: 'friendly',
    },
    savedGameJson: '',
    updatedAt: Date.now(),
    version: 2,
  });
}

function loadLocalProfile(): { profile: PlayerProfile; needsWelcome: boolean } {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    const onboarded = localStorage.getItem(ONBOARDED_KEY) === 'true';
    if (raw) {
      return {
        profile: sanitizeProfileForCloud(JSON.parse(raw)),
        needsWelcome: !onboarded,
      };
    }
  } catch {
    // ignore
  }
  return { profile: createDefaultProfile(), needsWelcome: true };
}

interface ProfileContextValue {
  profile: PlayerProfile;
  needsWelcome: boolean;
  syncStatus: 'connecting' | 'synced' | 'saving' | 'offline';
  syncBanner: string | null;
  dismissSyncBanner: () => void;
  finishWelcome: (name: string) => void;
  updateName: (name: string) => void;
  updatePrefs: (patch: Partial<PlayerPrefs>) => void;
  markLevelComplete: (levelId: string) => void;
  markDailySolved: (dateKey: string) => void;
  recordHandResult: (opts: {
    won: boolean;
    section?: CardSection;
    points?: number;
    jokerSwaps?: number;
  }) => void;
  recordArcadeScore: (score: number) => void;
  saveLiveGameJson: (json: string) => void;
  linkWithSyncCode: (rawCode: string) => Promise<{ ok: boolean; message: string }>;
  startFreshProfile: (name: string) => void;
  signOut: () => void;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useRef(loadLocalProfile());
  const [profile, setProfile] = useState<PlayerProfile>(initial.current.profile);
  const [needsWelcome, setNeedsWelcome] = useState<boolean>(initial.current.needsWelcome);
  const [syncStatus, setSyncStatus] = useState<'connecting' | 'synced' | 'saving' | 'offline'>('connecting');
  const [syncBanner, setSyncBanner] = useState<string | null>(null);

  const pushTimerRef = useRef<number | null>(null);
  const latestUpdatedAtRef = useRef<number>(profile.updatedAt);

  const persistLocal = useCallback((p: PlayerProfile) => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(p));
    } catch {
      // ignore
    }
  }, []);

  const scheduleCloudPush = useCallback((next: PlayerProfile) => {
    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    setSyncStatus('saving');
    pushTimerRef.current = window.setTimeout(() => {
      pushCloudProfile(next)
        .then((ok) => setSyncStatus(ok ? 'synced' : 'offline'))
        .catch(() => setSyncStatus('offline'));
    }, 350);
  }, []);

  const mutateProfile = useCallback(
    (updater: (prev: PlayerProfile) => PlayerProfile) => {
      setProfile((prev) => {
        const now = Math.max(Date.now(), prev.updatedAt + 1);
        const next = sanitizeProfileForCloud({ ...updater(prev), updatedAt: now });
        latestUpdatedAtRef.current = next.updatedAt;
        persistLocal(next);
        scheduleCloudPush(next);
        return next;
      });
    },
    [persistLocal, scheduleCloudPush]
  );

  // Check for QR/Link ?sync=word1-word2 on initial page load!
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const syncParam = params.get('sync');
    if (!syncParam) return;
    const code = normalizeSyncCode(syncParam);
    if (!code) return;

    // Strip query string cleanly from URL bar
    const cleanUrl = `${window.location.origin}${window.location.pathname}`;
    window.history.replaceState({}, '', cleanUrl);

    fetchCloudProfile(code)
      .then((cloud) => {
        if (cloud) {
          latestUpdatedAtRef.current = cloud.updatedAt;
          setProfile(cloud);
          persistLocal(cloud);
          localStorage.setItem(ONBOARDED_KEY, 'true');
          setNeedsWelcome(false);
          setSyncStatus('synced');
          setSyncBanner(`Connected to ${cloud.name}'s synced table (${formatSyncCodeDisplay(code)})!`);
        }
      })
      .catch(() => {});
  }, [persistLocal]);

  // Real-time cloud listener on active syncCode
  useEffect(() => {
    const unsub = subscribeCloudProfile(
      profile.syncCode,
      (remote) => {
        // Only apply remote snapshot if it's genuinely newer than our local write
        if (remote.updatedAt > latestUpdatedAtRef.current) {
          latestUpdatedAtRef.current = remote.updatedAt;
          setProfile(remote);
          persistLocal(remote);
        }
      },
      (status) => setSyncStatus(status)
    );
    return () => {
      unsub?.();
    };
  }, [profile.syncCode, persistLocal]);

  const finishWelcome = useCallback(
    (name: string) => {
      try {
        localStorage.setItem(ONBOARDED_KEY, 'true');
      } catch {
        // ignore
      }
      setNeedsWelcome(false);
      mutateProfile((prev) => ({ ...prev, name: name.trim() || 'Mindy' }));
    },
    [mutateProfile]
  );

  const updateName = useCallback(
    (name: string) => {
      const cleaned = name.trim().slice(0, 32);
      if (!cleaned) return;
      mutateProfile((prev) => ({ ...prev, name: cleaned }));
    },
    [mutateProfile]
  );

  const updatePrefs = useCallback(
    (patch: Partial<PlayerPrefs>) => {
      mutateProfile((prev) => ({
        ...prev,
        prefs: { ...prev.prefs, ...patch },
      }));
    },
    [mutateProfile]
  );

  const markLevelComplete = useCallback(
    (levelId: string) => {
      mutateProfile((prev) =>
        prev.completedLevels.includes(levelId)
          ? prev
          : { ...prev, completedLevels: [...prev.completedLevels, levelId] }
      );
    },
    [mutateProfile]
  );

  const markDailySolved = useCallback(
    (dateKey: string) => {
      mutateProfile((prev) =>
        prev.dailySolved.includes(dateKey)
          ? prev
          : { ...prev, dailySolved: [...prev.dailySolved, dateKey] }
      );
    },
    [mutateProfile]
  );

  const recordHandResult = useCallback(
    (opts: { won: boolean; section?: CardSection; points?: number; jokerSwaps?: number }) => {
      mutateProfile((prev) => {
        const nextPassport =
          opts.won && opts.section && !prev.passportSections.includes(opts.section)
            ? [...prev.passportSections, opts.section]
            : prev.passportSections;
        const stats: PlayerStats = {
          handsPlayed: prev.stats.handsPlayed + 1,
          handsWon: prev.stats.handsWon + (opts.won ? 1 : 0),
          jokerSwaps: prev.stats.jokerSwaps + (opts.jokerSwaps || 0),
          bestScore: Math.max(prev.stats.bestScore, opts.won ? opts.points || 25 : 0),
          arcadeBest: prev.stats.arcadeBest,
        };
        return {
          ...prev,
          passportSections: nextPassport,
          stats,
        };
      });
    },
    [mutateProfile]
  );

  const recordArcadeScore = useCallback(
    (score: number) => {
      mutateProfile((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          arcadeBest: Math.max(prev.stats.arcadeBest, score),
        },
      }));
    },
    [mutateProfile]
  );

  const saveLiveGameJson = useCallback(
    (json: string) => {
      mutateProfile((prev) => ({ ...prev, savedGameJson: json }));
    },
    [mutateProfile]
  );

  const linkWithSyncCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      const code = normalizeSyncCode(rawCode);
      if (!code) {
        return {
          ok: false,
          message: 'Please enter a 2-word code like SUNNY PEAR (two simple words!).',
        };
      }
      try {
        const existing = await fetchCloudProfile(code);
        if (!existing) {
          return {
            ok: false,
            message: `We couldn't find "${formatSyncCodeDisplay(code)}" yet. Double-check the spelling on your other device!`,
          };
        }
        latestUpdatedAtRef.current = existing.updatedAt;
        setProfile(existing);
        persistLocal(existing);
        localStorage.setItem(ONBOARDED_KEY, 'true');
        setNeedsWelcome(false);
        setSyncStatus('synced');
        setSyncBanner(`Synced! Welcome back, ${existing.name}.`);
        return { ok: true, message: `Synced with ${existing.name}'s progress!` };
      } catch {
        return {
          ok: false,
          message: 'Could not reach the sync server right now — check your internet connection.',
        };
      }
    },
    [persistLocal]
  );

  const startFreshProfile = useCallback(
    (name: string) => {
      const fresh = sanitizeProfileForCloud({
        ...createDefaultProfile(),
        name: name.trim() || 'Friend',
        completedLevels: [],
        dailySolved: [],
        passportSections: [],
        savedGameJson: '',
        syncCode: generateFriendlyCode(),
        updatedAt: Date.now(),
      });
      latestUpdatedAtRef.current = fresh.updatedAt;
      setProfile(fresh);
      persistLocal(fresh);
      localStorage.setItem(ONBOARDED_KEY, 'true');
      setNeedsWelcome(false);
      scheduleCloudPush(fresh);
    },
    [persistLocal, scheduleCloudPush]
  );

  const signOut = useCallback(() => {
    try {
      localStorage.removeItem(PROFILE_STORAGE_KEY);
      localStorage.removeItem(ONBOARDED_KEY);
    } catch {
      // ignore
    }
    const blank = sanitizeProfileForCloud({
      ...createDefaultProfile(),
      name: 'Mindy',
      completedLevels: [],
      dailySolved: [],
      passportSections: [],
      savedGameJson: '',
      syncCode: generateFriendlyCode(),
      updatedAt: Date.now(),
    });
    latestUpdatedAtRef.current = blank.updatedAt;
    setProfile(blank);
    setNeedsWelcome(true);
    setSyncBanner(null);
  }, []);

  return (
    <ProfileContext.Provider
      value={{
        profile,
        needsWelcome,
        syncStatus,
        syncBanner,
        dismissSyncBanner: () => setSyncBanner(null),
        finishWelcome,
        updateName,
        updatePrefs,
        markLevelComplete,
        markDailySolved,
        recordHandResult,
        recordArcadeScore,
        saveLiveGameJson,
        linkWithSyncCode,
        startFreshProfile,
        signOut,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
};

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside ProfileProvider');
  return ctx;
}
