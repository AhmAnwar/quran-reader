import { useCallback, useEffect, useRef, useState } from 'react';
import { AdhkarSection } from './components/adhkar/AdhkarSection';
import { BackupModal } from './components/backup/BackupModal';
import { BookmarksDrawer } from './components/bookmarks/BookmarksDrawer';
import { Header, type AppSection } from './components/layout/Header';
import { SidebarIndex } from './components/layout/SidebarIndex';
import { QuickJumpModal } from './components/navigation/QuickJumpModal';
import { NawawiSection } from './components/nawawi/NawawiSection';
import { AudioPlayerBar } from './components/player/AudioPlayerBar';
import { PrayerArrivalToast } from './components/prayer/PrayerArrivalToast';
import { PrayerSection } from './components/prayer/PrayerSection';
import { ContinueReadingBanner } from './components/reader/ContinueReadingBanner';
import { AsbabModal } from './components/reader/AsbabModal';
import { QuranReader } from './components/reader/QuranReader';
import { SearchModal } from './components/search/SearchModal';
import { ShareModal } from './components/share/ShareModal';
import { TafsirDrawer } from './components/tafsir/TafsirDrawer';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { useBookmarks } from './hooks/useBookmarks';
import { useQuranQuery } from './hooks/useQuranQuery';
import { useSettings } from './hooks/useSettings';
import { stripLeadingBismillah } from './services/quranApi';
import type { AdhkarItem } from './types/adhkar';
import type { NawawiHadith } from './types/nawawi';
import type { AyahData, BrowseMode } from './types/quran';
import type { SharePayload } from './types/share';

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
  const [backupOpen, setBackupOpen] = useState(false);
  const [tafsirAyah, setTafsirAyah] = useState<AyahData | null>(null);
  const [asbabAyah, setAsbabAyah] = useState<AyahData | null>(null);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);

  const shouldSaveOnLoadRef = useRef(false);
  const { settings, setSidebarOpen, toggleSidebar } = useSettings();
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

  const handleShareAyah = useCallback((ayah: AyahData) => {
    const cleanText = stripLeadingBismillah(
      ayah.text,
      ayah.surahNumber,
      ayah.numberInSurah,
    );
    setSharePayload({
      kind: 'ayah',
      surahNumber: ayah.surahNumber,
      surahName: ayah.surahName,
      ayahNumber: ayah.numberInSurah,
      pageNumber: ayah.page,
      text: cleanText,
    });
  }, []);

  const handleShareHadith = useCallback((hadith: NawawiHadith) => {
    setSharePayload({
      kind: 'hadith',
      number: hadith.number,
      title: hadith.title,
      text: hadith.arabicText,
      narrator: hadith.narrator,
      sourceOrGrade: hadith.sourceOrGrade,
    });
  }, []);

  const handleShareDhikr = useCallback((item: AdhkarItem) => {
    setSharePayload({
      kind: 'dhikr',
      categoryName: item.categoryName,
      text: item.text,
      repeatLabel: item.repeatLabel,
      sourceOrVirtue: item.sourceOrVirtue,
    });
  }, []);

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
        onOpenBackup={() => setBackupOpen(true)}
      />

      {activeSection === 'quran' && (
        <div
          className={`mx-auto flex w-full flex-1 transition-[max-width] duration-300 ${
            settings.sidebarOpen ? 'max-w-7xl' : 'max-w-6xl'
          }`}
        >
          <SidebarIndex
            mode={mode}
            activeId={activeId}
            isOpenMobile={quranSidebarOpen}
            isOpenDesktop={settings.sidebarOpen}
            headerCollapsed={settings.headerCollapsed}
            hasBottomAudioBar={showAudioPlayerBar}
            onCloseMobile={() => setQuranSidebarOpen(false)}
            onOpenMobile={() => setQuranSidebarOpen(true)}
            onToggleDesktop={toggleSidebar}
            onCollapseDesktop={() => setSidebarOpen(false)}
            onSelectCollection={handleSelectCollection}
          />

          <main
            style={
              showAudioPlayerBar
                ? {
                    paddingTop: settings.headerCollapsed
                      ? 'calc(env(safe-area-inset-top, 0px) + 3.75rem)'
                      : undefined,
                    paddingBottom:
                      'calc(var(--audio-bar-height, 6.5rem) + env(safe-area-inset-bottom, 0px) + 1.5rem)',
                    scrollPaddingBottom:
                      'calc(var(--audio-bar-height, 6.5rem) + env(safe-area-inset-bottom, 0px) + 1.5rem)',
                  }
                : {
                    paddingTop: settings.headerCollapsed
                      ? 'calc(env(safe-area-inset-top, 0px) + 3.75rem)'
                      : undefined,
                    paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 3rem)',
                  }
            }
            className={`min-w-0 flex-1 px-3 sm:px-6 ${
              settings.sidebarOpen ? 'lg:px-8' : 'lg:px-10 xl:px-8'
            } ${settings.headerCollapsed ? '' : 'pt-5'}`}
          >
            <div className="mx-auto w-full max-w-4xl">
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
              onJumpToAyah={handleJumpToAyah}
              onPlayToggle={handlePlayToggle}
              onOpenTafsir={setTafsirAyah}
              onOpenAsbab={setAsbabAyah}
              onShareAyah={handleShareAyah}
            />
            </div>
          </main>
        </div>
      )}

      {activeSection === 'nawawi' && (
        <NawawiSection
          isSidebarOpenMobile={nawawiSidebarOpen}
          onCloseSidebarMobile={() => setNawawiSidebarOpen(false)}
          hasBottomAudioBar={showAudioPlayerBar}
          onShareHadith={handleShareHadith}
        />
      )}

      {activeSection === 'adhkar' && (
        <AdhkarSection
          isSidebarOpenMobile={adhkarSidebarOpen}
          onCloseSidebarMobile={() => setAdhkarSidebarOpen(false)}
          hasBottomAudioBar={showAudioPlayerBar}
          onShareDhikr={handleShareDhikr}
        />
      )}

      {activeSection === 'prayer' && (
        <PrayerSection hasBottomAudioBar={showAudioPlayerBar} />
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

      <AsbabModal
        ayah={asbabAyah}
        onClose={() => setAsbabAyah(null)}
      />

      <BookmarksDrawer
        isOpen={bookmarksOpen}
        onClose={() => setBookmarksOpen(false)}
        onSelectAyah={handleJumpToAyah}
      />

      <ShareModal
        payload={sharePayload}
        onClose={() => setSharePayload(null)}
      />

      <BackupModal
        isOpen={backupOpen}
        onClose={() => setBackupOpen(false)}
      />

      <PrayerArrivalToast onOpenPrayerSection={() => handleChangeSection('prayer')} />
    </div>
  );
}
