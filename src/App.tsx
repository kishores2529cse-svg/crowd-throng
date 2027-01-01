import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { GameScreen } from './components/GameScreen';
import { HomeScreen } from './components/HomeScreen';
import { RoadmapScreen } from './components/RoadmapScreen';
import { Snowfall } from './components/Snowfall';
import { VillageBackdrop } from './components/VillageBackdrop';
import { getLevel, TOTAL_LEVELS } from './engine/generator';
import type { SavedProgress } from './engine/types';
import { sound } from './utils/audio';
import { usePwaInstall } from './utils/pwa';
import { getTotalStars, loadProgress, recordLevelWin, saveProgress } from './utils/storage';

type Screen = 'home' | 'roadmap' | 'game';

export function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const [activeLevelNumber, setActiveLevelNumber] = useState<number>(() =>
    Math.min(TOTAL_LEVELS, Math.max(1, loadProgress().highestUnlocked))
  );
  const pwa = usePwaInstall();

  useEffect(() => {
    sound.setMuted(progress.muted);
  }, [progress.muted]);

  const activeLevel = useMemo(() => getLevel(activeLevelNumber), [activeLevelNumber]);
  const totalStars = useMemo(() => getTotalStars(progress), [progress]);
  const completedCount = useMemo(() => Object.keys(progress.stars).length, [progress.stars]);

  const handleToggleMute = useCallback(() => {
    setProgress((prev) => {
      const nextMuted = !prev.muted;
      sound.setMuted(nextMuted);
      if (!nextMuted) {
        sound.click();
      }
      const next: SavedProgress = { ...prev, muted: nextMuted };
      saveProgress(next);
      return next;
    });
  }, []);

  const handlePlayCurrent = useCallback(() => {
    sound.click();
    setActiveLevelNumber(Math.min(TOTAL_LEVELS, progress.highestUnlocked));
    setScreen('game');
  }, [progress.highestUnlocked]);

  const handleOpenMap = useCallback(() => {
    sound.click();
    setScreen('roadmap');
  }, []);

  const handleSelectLevel = useCallback((levelNumber: number) => {
    sound.click();
    setActiveLevelNumber(levelNumber);
    setScreen('game');
  }, []);

  const handleWin = useCallback((levelNumber: number, stars: 1 | 2 | 3) => {
    setProgress((prev) => recordLevelWin(prev, levelNumber, stars));
  }, []);

  const handleNextLevel = useCallback(() => {
    setActiveLevelNumber((prev) => Math.min(TOTAL_LEVELS, prev + 1));
    setScreen('game');
  }, []);

  const handleTutorialComplete = useCallback(() => {
    setProgress((prev) => {
      if (prev.tutorialSeen) return prev;
      const next: SavedProgress = { ...prev, tutorialSeen: true };
      saveProgress(next);
      return next;
    });
  }, []);

  const handleInstall = useCallback(() => {
    sound.click();
    void pwa.install();
  }, [pwa]);

  const isBlizzardActive = screen === 'game' && activeLevel.isBlizzard;

  return (
    <MotionConfig reducedMotion="user">
      <div className={`app-shell ${isBlizzardActive ? 'app-blizzard' : ''}`}>
        <VillageBackdrop blizzard={isBlizzardActive} />
        <Snowfall blizzard={isBlizzardActive} />
        <div className="app-frame">
          {screen === 'home' && (
            <HomeScreen
              currentLevel={progress.highestUnlocked}
              totalStars={totalStars}
              completedCount={completedCount}
              muted={progress.muted}
              canInstall={pwa.canInstall}
              showIosHint={pwa.showIosHint}
              onPlay={handlePlayCurrent}
              onOpenMap={handleOpenMap}
              onToggleMute={handleToggleMute}
              onInstallApp={handleInstall}
            />
          )}

          {screen === 'roadmap' && (
            <RoadmapScreen
              progress={progress}
              onSelectLevel={handleSelectLevel}
              onBack={() => {
                sound.click();
                setScreen('home');
              }}
              onToggleMute={handleToggleMute}
            />
          )}

          {screen === 'game' && (
            <GameScreen
              level={activeLevel}
              muted={progress.muted}
              showTutorial={!progress.tutorialSeen}
              onTutorialComplete={handleTutorialComplete}
              onWin={handleWin}
              onNextLevel={handleNextLevel}
              onBackToMap={handleOpenMap}
              onToggleMute={handleToggleMute}
            />
          )}
        </div>
      </div>
    </MotionConfig>
  );
}

export default App;
