import { AnimatePresence, motion } from 'framer-motion';
import {
  ExtraDockIcon,
  MapIcon,
  PlayIcon,
  RetryIcon,
  SnowflakeIcon,
  StarIcon,
  UndoIcon,
} from './Icons';

interface WinModalProps {
  open: boolean;
  levelNumber: number;
  isBlizzard: boolean;
  stars: 1 | 2 | 3;
  boostersUsedCount: number;
  hasNext: boolean;
  onNext: () => void;
  onRetry: () => void;
  onMap: () => void;
}

export function WinModal({
  open,
  levelNumber,
  isBlizzard,
  stars,
  boostersUsedCount,
  hasNext,
  onNext,
  onRetry,
  onMap,
}: WinModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="modal-card modal-win"
            initial={{ scale: 0.72, y: 28, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.85, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            role="dialog"
            aria-modal="true"
            aria-label={`Night ${levelNumber} complete`}
          >
            <div className="modal-eyebrow">
              {isBlizzard ? (
                <>
                  <SnowflakeIcon size={15} /> Blizzard Cleared
                </>
              ) : (
                `Night ${levelNumber} Complete`
              )}
            </div>
            <h2 className="modal-title">
              {levelNumber === 100 ? 'Christmas Morning' : 'Sleighs Launched'}
            </h2>

            <div className="modal-stars" aria-label={`${stars} out of 3 stars`}>
              {[1, 2, 3].map((idx) => (
                <motion.div
                  key={idx}
                  initial={{ scale: 0, rotate: -25 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 420,
                    damping: 18,
                    delay: 0.12 + idx * 0.1,
                  }}
                >
                  <StarIcon size={idx === 2 ? 52 : 42} filled={idx <= stars} />
                </motion.div>
              ))}
            </div>

            <p className="modal-sub">
              {boostersUsedCount === 0
                ? 'Perfect run with zero boosters used.'
                : boostersUsedCount === 1
                  ? 'Cleared with 1 booster used.'
                  : `Cleared with ${boostersUsedCount} boosters used.`}
            </p>

            <div className="modal-actions">
              {hasNext && (
                <button
                  type="button"
                  className="btn-3d btn-green btn-block"
                  onClick={onNext}
                >
                  <PlayIcon size={20} />
                  Next Night
                </button>
              )}
              <div className="modal-actions-row">
                <button
                  type="button"
                  className="btn-3d btn-navy"
                  onClick={onRetry}
                >
                  <RetryIcon size={18} />
                  Retry
                </button>
                <button
                  type="button"
                  className="btn-3d btn-gold"
                  onClick={onMap}
                >
                  <MapIcon size={18} />
                  Map
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface LoseModalProps {
  open: boolean;
  levelNumber: number;
  remainingElves: number;
  canRescueUndo: boolean;
  canRescueDock: boolean;
  onRescueUndo: () => void;
  onRescueDock: () => void;
  onRetry: () => void;
  onMap: () => void;
}

export function LoseModal({
  open,
  levelNumber,
  remainingElves,
  canRescueUndo,
  canRescueDock,
  onRescueUndo,
  onRescueDock,
  onRetry,
  onMap,
}: LoseModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="modal-card modal-lose"
            initial={{ scale: 0.78, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.85, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            role="dialog"
            aria-modal="true"
            aria-label={`Night ${levelNumber} dock jammed`}
          >
            <div className="modal-eyebrow modal-eyebrow-red">Dock Full</div>
            <h2 className="modal-title">Crowd Throng</h2>
            <p className="modal-sub">
              {remainingElves} elves still waiting and no parked sleigh matches the front elf.
            </p>

            {(canRescueDock || canRescueUndo) && (
              <div className="rescue-row">
                {canRescueUndo && (
                  <button
                    type="button"
                    className="btn-3d btn-gold btn-sm"
                    onClick={onRescueUndo}
                  >
                    <UndoIcon size={16} />
                    Undo Move
                  </button>
                )}
                {canRescueDock && (
                  <button
                    type="button"
                    className="btn-3d btn-green btn-sm"
                    onClick={onRescueDock}
                  >
                    <ExtraDockIcon size={16} />
                    +1 Dock
                  </button>
                )}
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="btn-3d btn-red btn-block"
                onClick={onRetry}
              >
                <RetryIcon size={20} />
                Retry Night {levelNumber}
              </button>
              <button
                type="button"
                className="btn-3d btn-navy btn-block"
                onClick={onMap}
              >
                <MapIcon size={18} />
                Back to Map
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
