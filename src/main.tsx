import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AudioPlayerProvider } from './context/AudioPlayerContext';
import { BookmarksProvider } from './context/BookmarksContext';
import { SettingsProvider } from './context/SettingsContext';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <SettingsProvider>
        <BookmarksProvider>
          <AudioPlayerProvider>
            <App />
          </AudioPlayerProvider>
        </BookmarksProvider>
      </SettingsProvider>
    </ErrorBoundary>
  </StrictMode>,
);
