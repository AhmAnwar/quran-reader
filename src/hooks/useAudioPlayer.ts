import { useContext } from 'react';
import { AudioPlayerContext, type AudioPlayerContextValue } from '../context/audioPlayerStore';

export function useAudioPlayer(): AudioPlayerContextValue {
  const ctx = useContext(AudioPlayerContext);
  if (!ctx) {
    throw new Error('useAudioPlayer must be used inside AudioPlayerProvider');
  }
  return ctx;
}
