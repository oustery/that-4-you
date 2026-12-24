import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Heart, Music2, Pause, Play } from 'lucide-react';
import { SONG_GROUPS } from '../data/songs.js';

const EASE = [0.22, 1, 0.36, 1];
const ALL_SONGS = SONG_GROUPS.flatMap((group) => group.songs);

function formatTime(value) {
  if (!Number.isFinite(value) || value < 0) return '0:00';
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function Songs({ onBeforePlay, pauseRef }) {
  const reduceMotion = useReducedMotion();
  const audioRef = useRef(null);
  const lastTimeRef = useRef(0);
  const [activeId, setActiveId] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!pauseRef) return undefined;
    pauseRef.current = () => audioRef.current?.pause();
    return () => {
      pauseRef.current = null;
    };
  }, [pauseRef]);

  useEffect(() => () => audioRef.current?.pause(), []);

  const toggleSong = useCallback(async (song) => {
    const audio = audioRef.current;
    if (!audio) return;
    onBeforePlay?.();
    setError(false);

    if (activeId === song.id) {
      if (audio.paused) {
        try {
          await audio.play();
        } catch {
          setError(true);
          setPlaying(false);
        }
      } else {
        audio.pause();
      }
      return;
    }

    setActiveId(song.id);
    setCurrentTime(0);
    setDuration(0);
    lastTimeRef.current = 0;
    audio.src = song.src;
    try {
      await audio.play();
    } catch {
      setError(true);
      setPlaying(false);
    }
  }, [activeId, onBeforePlay]);

  const handleTimeUpdate = useCallback((event) => {
    const nextTime = event.currentTarget.currentTime;
    if (nextTime !== 0 && Math.abs(nextTime - lastTimeRef.current) < 0.25) return;
    lastTimeRef.current = nextTime;
    setCurrentTime(nextTime);
  }, []);

  const progress = duration ? Math.min((currentTime / duration) * 100, 100) : 0;

  const statusFor = (song) => {
    if (activeId !== song.id) return 'нажми, чтобы послушать';
    if (error) return 'Не удалось включить трек';
    return playing ? 'Играет для тебя' : 'На паузе';
  };

  const labelFor = (song) => (
    activeId === song.id && playing
      ? `Поставить на паузу «${song.title}»`
      : `Включить песню «${song.title}»`
  );

  return (
    <section className="songs-section section-shell" id="songs" aria-labelledby="songs-title">
      <motion.div
        className="songs-heading"
        initial={reduceMotion ? false : { opacity: 0, y: 26 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{ duration: 0.75, ease: EASE }}
      >
        <span className="eyebrow"><Music2 size={14} />МУЗЫКА, В КОТОРОЙ МЫ</span>
        <h2 id="songs-title">Песни, которые звучат <em>о нас</em></h2>
        <p>
          Некоторые песни говорят за меня точнее слов. Здесь — те, что ассоциируются
          с тобой, с нашей историей и с нашим будущим. Нажми на любую — и пусть она звучит.
        </p>
      </motion.div>

      <div className="songs-groups">
        {SONG_GROUPS.map((group, groupIndex) => (
          <motion.div
            className="song-group"
            key={group.id}
            initial={reduceMotion ? false : { opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.7, delay: groupIndex * 0.06, ease: EASE }}
          >
            <header className="song-group-header">
              <h3>{group.label}</h3>
              <span className="song-group-note">
                <Heart size={13} fill="currentColor" aria-hidden="true" />
                {group.note}
              </span>
            </header>

            <div className={`song-list${group.songs.length === 1 ? ' song-list--single' : ''}`}>
              {group.songs.map((song) => {
                const isActive = activeId === song.id;
                const isPlaying = isActive && playing;
                return (
                  <article
                    className={`song-card${isActive ? ' is-active' : ''}${isPlaying ? ' is-playing' : ''}`}
                    key={song.id}
                    data-song-id={song.id}
                    data-src={song.src}
                  >
                    <div className="song-cover">
                      <img
                        src={song.cover}
                        width={song.coverWidth}
                        height={song.coverHeight}
                        alt={song.coverAlt}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div className="song-body">
                      <div className="song-card-top">
                        <span className="song-artist">{song.artist}</span>
                        {isActive && (
                          <span className={`equalizer ${isPlaying ? 'active' : ''}`} aria-hidden="true">
                            <i /><i /><i />
                          </span>
                        )}
                        {isActive && duration > 0 && (
                          <span className="song-time">{formatTime(currentTime)} / {formatTime(duration)}</span>
                        )}
                        <button
                          className="song-toggle"
                          type="button"
                          onClick={() => toggleSong(song)}
                          aria-label={labelFor(song)}
                          aria-pressed={isPlaying}
                        >
                          {isPlaying
                            ? <Pause size={16} fill="currentColor" aria-hidden="true" />
                            : <Play size={16} fill="currentColor" aria-hidden="true" />}
                        </button>
                      </div>
                      <h4 className="song-title">{song.title}</h4>
                      <p className="song-status" role="status">{statusFor(song)}</p>
                      <div className="song-progress" aria-hidden="true">
                        <i style={{ width: `${isActive ? progress : 0}%` }} />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </motion.div>
        ))}
      </div>

      <div className="songs-footnote">
        <Music2 size={18} strokeWidth={1.4} aria-hidden="true" />
        <p>{ALL_SONGS.length} песни. Все — <em>для тебя</em>.</p>
        <Heart size={15} strokeWidth={1.4} aria-hidden="true" />
      </div>

      <audio
        ref={audioRef}
        className="songs-audio"
        preload="none"
        onPlay={() => { setPlaying(true); setError(false); }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={(event) => {
          setDuration(event.currentTarget.duration);
          setError(false);
        }}
        onDurationChange={(event) => setDuration(event.currentTarget.duration || 0)}
        onError={() => {
          setError(true);
          setPlaying(false);
          setDuration(0);
        }}
      />
    </section>
  );
}

export default memo(Songs);
