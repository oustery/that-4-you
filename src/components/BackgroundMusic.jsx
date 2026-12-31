import { createContext, memo, useCallback, useContext, useEffect, useMemo, useRef, useState, startTransition } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import MusicPlayer from './MusicPlayer.jsx';

const MusicContext = createContext(null);

export function SoundButton() {
  const music = useContext(MusicContext);
  if (!music) return null;

  const { playing, toggleMusic } = music;
  return (
    <button
      className={`sound-button ${playing ? 'is-playing' : ''}`}
      type="button"
      onClick={toggleMusic}
    >
      {playing ? <Volume2 size={17} /> : <VolumeX size={17} />}
      <span>{playing ? 'Звук вкл' : 'Включить звук'}</span>
      <i aria-hidden="true" />
    </button>
  );
}

// Audio state lives here instead of in App: playback updates the progress bar
// several times per second without re-rendering the whole page.
function BackgroundMusic({ songsPauseRef, backgroundPauseRef, children }) {
  const audioRef = useRef(null);
  const userPausedRef = useRef(false);
  const lastTimeUpdateRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [playerOpen, setPlayerOpen] = useState(() => !window.matchMedia('(max-width: 640px)').matches);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState(false);

  const pauseBackgroundMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    userPausedRef.current = true;
    if (!audio.paused) audio.pause();
  }, []);

  useEffect(() => {
    if (!backgroundPauseRef) return undefined;
    backgroundPauseRef.current = pauseBackgroundMusic;
    return () => {
      backgroundPauseRef.current = null;
    };
  }, [backgroundPauseRef, pauseBackgroundMusic]);

  useEffect(() => {
    const startAfterGesture = (event) => {
      // The first click may belong to a song card in #songs; that track owns the audio.
      if (event.target instanceof Element && event.target.closest('#songs')) return;
      const audio = audioRef.current;
      if (audio && audio.paused && !userPausedRef.current) {
        audio.play().catch(() => {});
      }
    };
    // Safari on iOS reliably unlocks audio from a trusted click/tap gesture.
    document.addEventListener('click', startAfterGesture, { once: true });
    return () => document.removeEventListener('click', startAfterGesture);
  }, []);

  const toggleMusic = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setPlayerOpen(true);
    setAudioError(false);

    if (audio.paused) {
      userPausedRef.current = false;
      songsPauseRef?.current?.();
      try {
        await audio.play();
      } catch {
        setAudioError(true);
        setPlaying(false);
      }
    } else {
      userPausedRef.current = true;
      audio.pause();
    }
  }, [songsPauseRef]);

  const handleTimeUpdate = useCallback((event) => {
    const nextTime = event.currentTarget.currentTime;
    if (nextTime !== 0 && Math.abs(nextTime - lastTimeUpdateRef.current) < 0.2) return;
    lastTimeUpdateRef.current = nextTime;
    startTransition(() => setCurrentTime(nextTime));
  }, []);

  const handleSeek = useCallback((value) => {
    if (!audioRef.current || !duration) return;
    audioRef.current.currentTime = value;
    lastTimeUpdateRef.current = value;
    setCurrentTime(value);
  }, [duration]);

  const openPlayer = useCallback(() => setPlayerOpen(true), []);
  const closePlayer = useCallback(() => setPlayerOpen(false), []);

  const value = useMemo(() => ({
    playing,
    toggleMusic,
    currentTime,
    duration,
    audioError,
    playerOpen,
    handleSeek,
    openPlayer,
    closePlayer,
  }), [playing, toggleMusic, currentTime, duration, audioError, playerOpen, handleSeek, openPlayer, closePlayer]);

  return (
    <MusicContext.Provider value={value}>
      <audio
        ref={audioRef}
        className="background-audio"
        src="/audio/nemereno.mp3"
        preload="none"
        loop
        onPlay={() => { setPlaying(true); setAudioError(false); }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={(event) => {
          setDuration(event.currentTarget.duration);
          setAudioError(false);
        }}
        onDurationChange={(event) => setDuration(event.currentTarget.duration || 0)}
        onError={() => { setAudioError(true); setPlaying(false); setDuration(0); }}
      />
      {children}
      <MusicPlayer
        playing={playing}
        onToggle={toggleMusic}
        currentTime={currentTime}
        duration={duration}
        onSeek={handleSeek}
        error={audioError}
        open={playerOpen}
        onOpen={openPlayer}
        onClose={closePlayer}
      />
    </MusicContext.Provider>
  );
}

export default memo(BackgroundMusic);
