import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { storageService } from '../services/storage';
import type { PlaybackSpeed, ThemeMode, UserSettings, WakeLockMode } from '../types/quran';
import { SettingsContext } from './settingsStore';

const MIN_FONT_SIZE = 20;
const MAX_FONT_SIZE = 42;
const FONT_STEP = 2;

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(() => storageService.getSettings());

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    storageService.saveSettings(settings);
  }, [settings]);

  const setTheme = useCallback((theme: ThemeMode) => {
    setSettings((prev) => ({ ...prev, theme }));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  }, []);

  const setFontSize = useCallback((size: number) => {
    const clamped = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, size));
    setSettings((prev) => ({ ...prev, fontSize: clamped }));
  }, []);

  const increaseFontSize = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      fontSize: Math.min(MAX_FONT_SIZE, prev.fontSize + FONT_STEP),
    }));
  }, []);

  const decreaseFontSize = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      fontSize: Math.max(MIN_FONT_SIZE, prev.fontSize - FONT_STEP),
    }));
  }, []);

  const setReciterId = useCallback((reciterId: string) => {
    setSettings((prev) => ({ ...prev, reciterId }));
  }, []);

  const setPlaybackSpeed = useCallback((playbackSpeed: PlaybackSpeed) => {
    setSettings((prev) => ({ ...prev, playbackSpeed }));
  }, []);

  const setShowTranslationInTafsir = useCallback((showTranslationInTafsir: boolean) => {
    setSettings((prev) => ({ ...prev, showTranslationInTafsir }));
  }, []);

  const setBackgroundPlayback = useCallback((backgroundPlayback: boolean) => {
    setSettings((prev) => ({ ...prev, backgroundPlayback }));
  }, []);

  const setWakeLockMode = useCallback((wakeLockMode: WakeLockMode) => {
    setSettings((prev) => ({ ...prev, wakeLockMode }));
  }, []);

  const setPrayerCalculationMethod = useCallback((prayerCalculationMethod: number) => {
    setSettings((prev) => ({ ...prev, prayerCalculationMethod }));
  }, []);

  const setAsrSchool = useCallback((asrSchool: 0 | 1) => {
    setSettings((prev) => ({ ...prev, asrSchool }));
  }, []);

  const setShowThematicDetails = useCallback((showThematicDetails: boolean) => {
    setSettings((prev) => ({ ...prev, showThematicDetails }));
  }, []);

  const setSidebarOpen = useCallback((sidebarOpen: boolean) => {
    setSettings((prev) => ({ ...prev, sidebarOpen }));
  }, []);

  const toggleSidebar = useCallback(() => {
    setSettings((prev) => ({ ...prev, sidebarOpen: !prev.sidebarOpen }));
  }, []);

  const setHeaderCollapsed = useCallback((headerCollapsed: boolean) => {
    setSettings((prev) => ({ ...prev, headerCollapsed }));
  }, []);

  const toggleHeaderCollapsed = useCallback(() => {
    setSettings((prev) => ({ ...prev, headerCollapsed: !prev.headerCollapsed }));
  }, []);

  const setAudioBarCollapsed = useCallback((audioBarCollapsed: boolean) => {
    setSettings((prev) => ({ ...prev, audioBarCollapsed }));
  }, []);

  const toggleAudioBarCollapsed = useCallback(() => {
    setSettings((prev) => ({ ...prev, audioBarCollapsed: !prev.audioBarCollapsed }));
  }, []);

  const replaceSettings = useCallback((next: UserSettings) => {
    setSettings(next);
  }, []);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        toggleTheme,
        setTheme,
        increaseFontSize,
        decreaseFontSize,
        setFontSize,
        setReciterId,
        setPlaybackSpeed,
        setShowTranslationInTafsir,
        setBackgroundPlayback,
        setWakeLockMode,
        setPrayerCalculationMethod,
        setAsrSchool,
        setShowThematicDetails,
        setSidebarOpen,
        toggleSidebar,
        setHeaderCollapsed,
        toggleHeaderCollapsed,
        setAudioBarCollapsed,
        toggleAudioBarCollapsed,
        replaceSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}
