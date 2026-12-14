import { createContext } from 'react';
import type { PlaybackSpeed, ThemeMode, UserSettings } from '../types/quran';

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
  replaceSettings: (next: UserSettings) => void;
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);
