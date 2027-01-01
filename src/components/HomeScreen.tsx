import { motion } from 'framer-motion';
import {
  DownloadIcon,
  HeroSleighEmblem,
  MapIcon,
  PlayIcon,
  SoundOffIcon,
  SoundOnIcon,
  StarIcon,
} from './Icons';

interface HomeScreenProps {
  currentLevel: number;
  totalStars: number;
  completedCount: number;
  muted: boolean;
  canInstall: boolean;
  showIosHint: boolean;
  onPlay: () => void;
  onOpenMap: () => void;
  onToggleMute: () => void;
  onInstallApp: () => void;
}

export function HomeScreen({
  currentLevel,
  totalStars,
  completedCount,
  muted,
  canInstall,
  showIosHint,
  onPlay,
  onOpenMap,
  onToggleMute,
  onInstallApp,
}: HomeScreenProps) {
  return (
    <div className="screen home-screen">
      <div className="home-topbar">
        <div className="stat-pill">
          <StarIcon size={16} filled />
          <span>{totalStars} / 300</span>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
        >
          {muted ? <SoundOffIcon size={20} /> : <SoundOnIcon size={20} />}
        </button>
      </div>

      <motion.main
        className="home-hero"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
      >
        <div className="home-emblem">
          <HeroSleighEmblem />
        </div>

        <h1 className="home-title">Crowd Throng</h1>
        <p className="home-subtitle">North Pole Sleigh Puzzle</p>

        <div className="home-progress-note">
          {completedCount === 0
            ? 'Clear the lot and load every elf'
            : `Night ${currentLevel} ready · ${completedCount}/100 cleared`}
        </div>

        <div className="home-actions">
          <motion.button
            type="button"
            className="btn-3d btn-red btn-play"
            onClick={onPlay}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96, y: 3 }}
          >
            <PlayIcon size={26} />
            <span>{completedCount === 0 ? 'Play' : `Play Night ${currentLevel}`}</span>
          </motion.button>

          <button
            type="button"
            className="btn-3d btn-navy btn-map-link"
            onClick={onOpenMap}
          >
            <MapIcon size={20} />
            <span>100-Night Roadmap</span>
          </button>

          {canInstall && (
            <button
              type="button"
              className="btn-3d btn-gold btn-install"
              onClick={onInstallApp}
            >
              <DownloadIcon size={18} />
              <span>Install App</span>
            </button>
          )}

          {showIosHint && (
            <p className="ios-hint" role="note">
              On iPhone or iPad, tap Share then <strong>Add to Home Screen</strong> to play offline.
            </p>
          )}
        </div>
      </motion.main>

      <footer className="home-footer">
        <span className="footer-dot" />
        <span>Offline ready · Color-blind symbols built in</span>
      </footer>
    </div>
  );
}
