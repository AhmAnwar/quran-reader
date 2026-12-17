import { createContext } from 'react';
import type { PlaybackSpeed, ThemeMode, UserSettings, WakeLockMode } from '../types/quran';

export interface SettingsContextValue {
  settings: UserSettings;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  increaseFontSize: () => void;
  decreaseFontSize: () => void;
  setFontSize: (size: number) => void;
  setReciterId: (reciterId: string) => void;
  setPlaybackSpeed: (speed: PlaybackSpeed) => void;
  setShowTranslationInTafsir: (show: boolean) => void;
  setBackgroundPlayback: (enabled: boolean) => void;
  setWakeLockMode: (mode: WakeLockMode) => void;
  setPrayerCalculationMethod: (methodId: number) => void;
  setAsrSchool: (school: 0 | 1) => void;
  setShowThematicDetails: (enabled: boolean) => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setHeaderCollapsed: (collapsed: boolean) => void;
  toggleHeaderCollapsed: () => void;
  setAudioBarCollapsed: (collapsed: boolean) => void;
  toggleAudioBarCollapsed: () => void;
  replaceSettings: (next: UserSettings) => void;
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);
