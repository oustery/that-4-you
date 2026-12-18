import { memo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, Music2, Pause, Play } from 'lucide-react';

function formatTime(value) {
  if (!Number.isFinite(value) || value < 0) return '0:00';
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function MusicPlayer({
  playing,
  onToggle,
  currentTime,
  duration,
  onSeek,
  error,
  open,
  onOpen,
  onClose,
}) {
  const reduceMotion = useReducedMotion();
  const progress = duration ? (currentTime / duration) * 100 : 0;

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.aside
            className="music-player"
            aria-label="Музыкальный плеер"
            initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 260, damping: 25 }}
          >
            <div className={`album-cover ${playing ? 'is-playing' : ''}`} aria-hidden="true">
              <img
                className="album-art"
                src="/images/nemereno-cover.webp"
                width="640"
                height="640"
                decoding="async"
                alt=""
              />
              <span className="album-shade" />
              <span className="album-shine" />
            </div>
            <div className="track-info">
              <div className="track-label">
                <span>НАША ПЕСНЯ</span>
                <span className={`equalizer ${playing ? 'active' : ''}`} aria-hidden="true">
                  <i /><i /><i />
                </span>
              </div>
              <strong>Лампабикт — Немерено</strong>
              <span className="track-status" role="status">
                {error ? 'Не удалось включить трек' : playing ? 'Играет для тебя' : 'Нажми, чтобы слушать'}
              </span>
              <div className="track-timeline">
                <input
                  aria-label="Позиция воспроизведения"
                  type="range"
                  min="0"
                  max={duration || 0}
                  step="0.1"
                  value={duration ? Math.min(currentTime, duration) : 0}
                  onChange={(event) => onSeek(Number(event.target.value))}
                  disabled={!duration}
                  style={{ '--progress': `${progress}%` }}
                />
                <div className="time-label">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>
            </div>
            <div className="player-actions">
              <button className="player-toggle" type="button" onClick={onToggle} aria-label={playing ? 'Пауза' : 'Включить песню'}>
                {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
              </button>
              <button className="player-close" type="button" onClick={onClose} aria-label="Свернуть плеер">
                <ChevronDown size={16} />
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!open && (
          <motion.button
            className={`music-fab ${playing ? 'is-playing' : ''}`}
            type="button"
            onClick={onOpen}
            aria-label="Открыть музыкальный плеер"
            initial={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            whileHover={reduceMotion ? undefined : { scale: 1.08, rotate: -4 }}
            whileTap={{ scale: 0.94 }}
          >
            <Music2 size={21} />
            {playing && <span className="sound-ping" />}
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}

export default memo(MusicPlayer);
