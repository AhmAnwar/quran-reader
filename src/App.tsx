import { useCallback, useEffect, useRef, useState } from 'react';
import { AdhkarSection } from './components/adhkar/AdhkarSection';
import { BookmarksDrawer } from './components/bookmarks/BookmarksDrawer';
import { Header, type AppSection } from './components/layout/Header';
import { SidebarIndex } from './components/layout/SidebarIndex';
import { QuickJumpModal } from './components/navigation/QuickJumpModal';
import { NawawiSection } from './components/nawawi/NawawiSection';
import { AudioPlayerBar } from './components/player/AudioPlayerBar';
import { ContinueReadingBanner } from './components/reader/ContinueReadingBanner';
import { QuranReader } from './components/reader/QuranReader';
import { SearchModal } from './components/search/SearchModal';
import { TafsirDrawer } from './components/tafsir/TafsirDrawer';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { useBookmarks } from './hooks/useBookmarks';
import { useQuranQuery } from './hooks/useQuranQuery';
import type { AyahData, BrowseMode } from './types/quran';

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('quran');
  const [mode, setMode] = useState<BrowseMode>('surah');
  const [activeId, setActiveId] = useState<number>(1);
  const [targetAyah, setTargetAyah] = useState<{ surahNumber: number; ayahNumber: number } | null>(
    null,
  );
  const [quranSidebarOpen, setQuranSidebarOpen] = useState(false);
  const [nawawiSidebarOpen, setNawawiSidebarOpen] = useState(false);
  const [adhkarSidebarOpen, setAdhkarSidebarOpen] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [tafsirAyah, setTafsirAyah] = useState<AyahData | null>(null);

  const shouldSaveOnLoadRef = useRef(false);
  const { updateProgress } = useBookmarks();
  const { collection, loading, error, retry } = useQuranQuery(mode, activeId);
  const {
    currentAyah,
    isPlaying,
    togglePlayAyah,
    registerSurahChangeCallback,
  } = useAudioPlayer();

  useEffect(() => {
    if (!shouldSaveOnLoadRef.current || loading || !collection || collection.ayahs.length === 0) {
      return;
    }
    const matched = targetAyah
      ? collection.ayahs.find(
          (a) =>
            a.surahNumber === targetAyah.surahNumber &&
            a.numberInSurah === targetAyah.ayahNumber,
        )
      : collection.ayahs[0];
    const ayahToSave = matched ?? collection.ayahs[0];
    updateProgress({
      surahNumber: ayahToSave.surahNumber,
      surahName: ayahToSave.surahName,
      ayahNumber: ayahToSave.numberInSurah,
      pageNumber: ayahToSave.page,
    });
    shouldSaveOnLoadRef.current = false;
  }, [loading, collection, targetAyah, updateProgress]);

  useEffect(() => {
    registerSurahChangeCallback((nextSurahNumber) => {
      setMode('surah');
      setActiveId(nextSurahNumber);
      setTargetAyah({ surahNumber: nextSurahNumber, ayahNumber: 1 });
    });
    return () => registerSurahChangeCallback(null);
  }, [registerSurahChangeCallback]);

  const handleSelectCollection = useCallback((nextMode: BrowseMode, nextId: number) => {
    shouldSaveOnLoadRef.current = true;
    setActiveSection('quran');
    setMode(nextMode);
    setActiveId(nextId);
    setTargetAyah(null);
  }, []);

  const handleJumpToAyah = useCallback((surahNumber: number, ayahNumber: number) => {
    shouldSaveOnLoadRef.current = true;
    setActiveSection('quran');
    setMode('surah');
    setActiveId(surahNumber);
    setTargetAyah({ surahNumber, ayahNumber });
  }, []);

  const handleJumpToPage = useCallback((pageNumber: number) => {
    shouldSaveOnLoadRef.current = true;
    setActiveSection('quran');
    setMode('page');
    setActiveId(pageNumber);
    setTargetAyah(null);
  }, []);

  const handlePlayToggle = useCallback(
    (ayah: AyahData, collectionAyahs: AyahData[]) => {
      togglePlayAyah(ayah, collectionAyahs);
    },
    [togglePlayAyah],
  );

  const handleChangeSection = useCallback((section: AppSection) => {
    setActiveSection(section);
    setQuranSidebarOpen(false);
    setNawawiSidebarOpen(false);
    setAdhkarSidebarOpen(false);
  }, []);

  const handleOpenSidebar = useCallback(() => {
    if (activeSection === 'quran') {
      setQuranSidebarOpen(true);
    } else if (activeSection === 'nawawi') {
      setNawawiSidebarOpen(true);
    } else {
      setAdhkarSidebarOpen(true);
    }
  }, [activeSection]);

  const playingAyahKey = currentAyah
    ? `${currentAyah.surahNumber}:${currentAyah.numberInSurah}`
    : null;

  const showAudioPlayerBar = activeSection === 'quran' || currentAyah !== null;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Header
        activeSection={activeSection}
        onChangeSection={handleChangeSection}
        onOpenSidebar={handleOpenSidebar}
        onOpenQuickJump={() => setQuickJumpOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenBookmarks={() => setBookmarksOpen(true)}
      />

      {activeSection === 'quran' && (
        <div className="mx-auto flex w-full max-w-7xl flex-1">
          <SidebarIndex
            mode={mode}
            activeId={activeId}
            isOpenMobile={quranSidebarOpen}
            onCloseMobile={() => setQuranSidebarOpen(false)}
            onSelectCollection={handleSelectCollection}
          />

          <main className="min-w-0 flex-1 px-3 py-5 sm:px-6 lg:px-8 pb-32">
            <ContinueReadingBanner onContinue={handleJumpToAyah} />
            <QuranReader
              mode={mode}
              activeId={activeId}
              collection={collection}
              loading={loading}
              error={error}
              targetAyah={targetAyah}
              playingAyahKey={playingAyahKey}
              isAudioPlaying={isPlaying}
              onRetry={retry}
              onNavigateCollection={handleSelectCollection}
              onPlayToggle={handlePlayToggle}
              onOpenTafsir={setTafsirAyah}
            />
          </main>
        </div>
      )}

      {activeSection === 'nawawi' && (
        <NawawiSection
          isSidebarOpenMobile={nawawiSidebarOpen}
          onCloseSidebarMobile={() => setNawawiSidebarOpen(false)}
          hasBottomAudioBar={showAudioPlayerBar}
        />
      )}

      {activeSection === 'adhkar' && (
        <AdhkarSection
          isSidebarOpenMobile={adhkarSidebarOpen}
          onCloseSidebarMobile={() => setAdhkarSidebarOpen(false)}
          hasBottomAudioBar={showAudioPlayerBar}
        />
      )}

      {showAudioPlayerBar && (
        <AudioPlayerBar
          fallbackFirstAyah={collection?.ayahs[0]}
          fallbackQueue={collection?.ayahs}
          onNavigateToCurrentAyah={handleJumpToAyah}
        />
      )}

      <QuickJumpModal
        isOpen={quickJumpOpen}
        initialSurah={mode === 'surah' ? activeId : 1}
        initialPage={mode === 'page' ? activeId : 1}
        onClose={() => setQuickJumpOpen(false)}
        onJumpToAyah={handleJumpToAyah}
        onJumpToPage={handleJumpToPage}
      />

      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectAyah={handleJumpToAyah}
      />

      <TafsirDrawer
        ayah={tafsirAyah}
        onClose={() => setTafsirAyah(null)}
      />

      <BookmarksDrawer
        isOpen={bookmarksOpen}
        onClose={() => setBookmarksOpen(false)}
        onSelectAyah={handleJumpToAyah}
      />
    </div>
  );
}
