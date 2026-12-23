import { lazy, memo, Suspense, startTransition, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUpRight,
  Baby,
  Heart,
  MailOpen,
  Minus,
  Moon,
  MousePointer2,
  Plus,
  Quote,
  Sparkles,
  Star,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import MusicPlayer from './components/MusicPlayer.jsx';
import Celebration from './components/Celebration.jsx';
import PhotoStory from './components/PhotoStory.jsx';
import MemoryCollage from './components/MemoryCollage.jsx';
import Poems from './components/Poems.jsx';
import Songs from './components/Songs.jsx';
import useTheme from './hooks/useTheme.js';

const HeartScene = lazy(() => import('./components/HeartScene.jsx'));

const PET_NAMES = ['маленькая девочка', 'ляля', 'хорошая', 'лучик света', 'счастье'];

const NAMES = [
  {
    name: 'Викуся',
    text: 'Так нежно, что хочется беречь каждое твоё мгновение и каждую твою улыбку.',
    icon: Heart,
    note: 'самое родное имя',
  },
  {
    name: 'Моя маленькая девочка',
    text: 'Рядом с тобой мне всегда хочется заботиться, обнимать и делать мир чуть добрее.',
    icon: Baby,
    note: 'ту, кого хочется беречь',
  },
  {
    name: 'Моя ляля',
    text: 'В этом коротком слове помещается вся моя нежность, привязанность и любовь.',
    icon: Sparkles,
    note: 'моя тёплая нежность',
  },
  {
    name: 'Моя хорошая',
    text: 'Ты делаешь мир лучше просто собой — своим голосом, взглядом и добрым сердцем.',
    icon: Star,
    note: 'мой самый светлый человек',
  },
  {
    name: 'Мой лучик света',
    text: 'Даже в самый обычный день ты умеешь найти способ сделать его тёплым и особенным.',
    icon: Sun,
    note: 'свет, который всегда со мной',
  },
  {
    name: 'Моё счастье',
    text: 'Не где-то далеко впереди, а здесь — в твоей улыбке, объятиях и каждом «ты рядом».',
    icon: Sparkles,
    note: 'то, что всегда со мной',
  },
];

const REASONS = [
  {
    title: 'За твою улыбку',
    text: 'Она появляется — и сразу становится тише в голове, теплее в груди и понятнее, что всё будет хорошо. Ты даже не догадываешься, сколько света в такой маленькой улыбке.',
  },
  {
    title: 'За твой голос и твоё «привет»',
    text: 'В нём есть что-то такое родное, что хочется запомнить навсегда. После твоего сообщения обычный день внезапно становится моим любимым.',
  },
  {
    title: 'За то, какая ты',
    text: 'Нежная, смешная, настоящая. Со своими мыслями, мечтами и маленькими особенностями. Я люблю не идеальную картинку, а живую, родную тебя — всю, без исключений.',
  },
  {
    title: 'Просто за то, что ты есть',
    text: 'Не нужно быть особенной для каждого момента или заслуживать любовь. Ты уже моя любимая. И это чувство не зависит от настроения, расстояния или дня недели.',
  },
];

const LOVE_NOTES = [
  'В каждом вдохе, в каждом дне и в каждой своей улыбке.',
  'Ты — моя тихая гавань и самое яркое приключение.',
  'Если бы у любви был адрес, он бы назывался «Вика».',
];

const EASE = [0.22, 1, 0.36, 1];

function HeartFallback() {
  return <div className="heart-fallback" aria-hidden="true"><Heart fill="currentColor" strokeWidth={1} /></div>;
}

function DeferredHeartScene() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let idleId = null;
    let timeoutId = null;
    const load = () => setReady(true);

    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(load, { timeout: 400 });
    } else {
      timeoutId = window.setTimeout(load, 120);
    }

    return () => {
      if (idleId !== null && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
      if (timeoutId !== null) window.clearTimeout(timeoutId);
    };
  }, []);

  if (!ready) return <HeartFallback />;
  return <Suspense fallback={<HeartFallback />}><HeartScene /></Suspense>;
}

function RotatingPetName() {
  const reduceMotion = useReducedMotion();
  const [petIndex, setPetIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion) return undefined;
    const interval = window.setInterval(() => {
      setPetIndex((current) => (current + 1) % PET_NAMES.length);
    }, 2800);
    return () => window.clearInterval(interval);
  }, [reduceMotion]);

  return (
    <motion.div
      className="pet-name-line"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.85, duration: 0.7 }}
    >
      <span>моя</span>
      <span className="rotating-name">
        <AnimatePresence initial={false}>
          <motion.span
            key={PET_NAMES[petIndex]}
            initial={reduceMotion ? false : { opacity: 0, y: 12, filter: 'blur(5px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12, filter: 'blur(5px)' }}
            transition={{ duration: 0.35 }}
          >{PET_NAMES[petIndex]}</motion.span>
        </AnimatePresence>
      </span>
      <Heart className="pet-name-heart" size={19} fill="currentColor" />
    </motion.div>
  );
}

const MemoDeferredHeartScene = memo(DeferredHeartScene);
const MemoRotatingPetName = memo(RotatingPetName);

function Reveal({ children, className = '', delay = 0, amount = 0.16 }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 38 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

function SectionHeading({ eyebrow, title, text, align = 'left' }) {
  return (
    <Reveal className={`section-heading ${align === 'center' ? 'is-centered' : ''}`}>
      <span className="eyebrow"><Sparkles size={14} />{eyebrow}</span>
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </Reveal>
  );
}

function TiltCard({ item, index }) {
  const cardRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const Icon = item.icon;

  const handleMove = (event) => {
    if (reduceMotion || !cardRef.current) return;
    const bounds = cardRef.current.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    cardRef.current.style.transform = `perspective(900px) rotateX(${-y * 7}deg) rotateY(${x * 8}deg) translateY(-7px)`;
    cardRef.current.style.setProperty('--shine-x', `${(x + 0.5) * 100}%`);
    cardRef.current.style.setProperty('--shine-y', `${(y + 0.5) * 100}%`);
  };

  const handleLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0)';
  };

  return (
    <article
      className="name-card"
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      <div className="card-shine" aria-hidden="true" />
      <div className="name-card-top">
        <span className="name-icon"><Icon size={23} strokeWidth={1.6} /></span>
        <span className="card-number">0{index + 1}</span>
      </div>
      <h3>{item.name}</h3>
      <p>{item.text}</p>
      <span className="card-note"><Heart size={12} fill="currentColor" />{item.note}</span>
    </article>
  );
}

const MemoTiltCard = memo(TiltCard);

function AmbientBackground() {
  return (
    <div className="ambient" aria-hidden="true">
      <div className="ambient-orb orb-one" />
      <div className="ambient-orb orb-two" />
      <div className="ambient-orb orb-three" />
      <div className="petal-field">
        {Array.from({ length: 16 }, (_, index) => (
          <span
            key={index}
            className={index % 5 === 0 ? 'ambient-heart' : 'petal'}
            style={{
              '--left': `${(index * 37 + 7) % 100}%`,
              '--size': `${8 + (index % 4) * 3}px`,
              '--delay': `-${(index * 1.7) % 15}s`,
              '--duration': `${15 + (index % 5) * 3}s`,
              '--drift': `${-70 + (index % 7) * 24}px`,
            }}
          >
            {index % 5 === 0 ? '♥' : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

const MemoAmbientBackground = memo(AmbientBackground);
const MemoPhotoStory = memo(PhotoStory);
const MemoMemoryCollage = memo(MemoryCollage);
const MemoPoems = memo(Poems);
const MemoSongs = memo(Songs);

export default function App() {
  const reduceMotion = useReducedMotion();
  const { theme, toggleTheme } = useTheme();
  const audioRef = useRef(null);
  const songsPauseRef = useRef(null);
  const burstId = useRef(0);
  const timersRef = useRef([]);
  const userPausedRef = useRef(false);
  const lastTimeUpdateRef = useRef(0);
  const [openReason, setOpenReason] = useState(0);
  const [letterOpen, setLetterOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [playerOpen, setPlayerOpen] = useState(() => !window.matchMedia('(max-width: 640px)').matches);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState(false);
  const [bursts, setBursts] = useState([]);
  const [loveNote, setLoveNote] = useState(0);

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

  useEffect(() => () => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const pauseBackgroundMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    userPausedRef.current = true;
    if (!audio.paused) audio.pause();
  }, []);

  const toggleMusic = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setPlayerOpen(true);
    setAudioError(false);

    if (audio.paused) {
      userPausedRef.current = false;
      songsPauseRef.current?.();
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
  }, []);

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

  const celebrate = useCallback(() => {
    setLoveNote((current) => (current + 1) % LOVE_NOTES.length);
    if (reduceMotion) return;
    burstId.current += 1;
    const id = burstId.current;
    setBursts((current) => [...current.slice(-1), id]);
    const timer = window.setTimeout(() => {
      setBursts((current) => current.filter((burst) => burst !== id));
    }, 2700);
    timersRef.current.push(timer);
  }, [reduceMotion]);

  const handleHeartKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      celebrate();
    }
  };

  return (
    <div className="site" id="top">
      <MemoAmbientBackground />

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

      <header className="site-header section-shell">
        <a className="brand" href="#top" aria-label="В начало страницы">
          <span className="brand-mark">в<Heart size={13} fill="currentColor" /></span>
          <span className="brand-copy">для Вики<small>и только для неё</small></span>
        </a>
        <nav className="main-nav" aria-label="Основная навигация">
          <a href="#names">Твои имена</a>
          <a href="#photo">Твоя фотография</a>
          <a href="#poems">Стихи</a>
          <a href="#songs">Песни</a>
          <a href="#reasons">За что я люблю</a>
          <a href="#letter">Письмо</a>
        </nav>
        <div className="header-actions">
          <motion.button
            className="theme-button"
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
            aria-pressed={theme === 'dark'}
            title={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
            whileHover={reduceMotion ? undefined : { scale: 1.06, rotate: 4 }}
            whileTap={{ scale: 0.94 }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                className="theme-icon"
                key={theme}
                initial={reduceMotion ? false : { opacity: 0, rotate: -35, scale: 0.7 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, rotate: 35, scale: 0.7 }}
                transition={{ duration: 0.22 }}
              >
                {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
          <button className={`sound-button ${playing ? 'is-playing' : ''}`} type="button" onClick={toggleMusic}>
            {playing ? <Volume2 size={17} /> : <VolumeX size={17} />}
            <span>{playing ? 'Звук вкл' : 'Включить звук'}</span>
            <i aria-hidden="true" />
          </button>
        </div>
      </header>

      <main>
        <section className="hero section-shell" aria-labelledby="hero-title">
          <div className="hero-copy">
            <motion.div
              className="eyebrow hero-eyebrow"
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.15 }}
            >
              <span className="eyebrow-dot" />ЭТА СТРАНИЦА — ТОЛЬКО ДЛЯ ТЕБЯ
            </motion.div>

            <h1 id="hero-title" className="hero-title">
              <span className="title-mask">
                <motion.span
                  initial={reduceMotion ? false : { y: '110%' }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.9, delay: 0.2, ease: EASE }}
                >Вика, ты —</motion.span>
              </span>
              <span className="title-mask">
                <motion.span
                  initial={reduceMotion ? false : { y: '110%' }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.9, delay: 0.3, ease: EASE }}
                >моё <em>любимое</em></motion.span>
              </span>
              <span className="title-mask">
                <motion.span
                  initial={reduceMotion ? false : { y: '110%' }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.9, delay: 0.4, ease: EASE }}
                >чудо<span className="title-period">.</span></motion.span>
              </span>
            </h1>

            <MemoRotatingPetName />

            <motion.p
              className="hero-description"
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.75, duration: 0.8 }}
            >
              Здесь — немного моего сердца: в словах, свете и маленьких чудесах.
              Чтобы ты знала: рядом есть человек, для которого ты значишь больше, чем можно выразить.
            </motion.p>

            <motion.div
              className="hero-actions"
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9, duration: 0.8 }}
            >
              <a className="primary-button" href="#letter">
                Прочитать признание<ArrowDown size={17} />
              </a>
              <button className="soft-button" type="button" onClick={celebrate}>
                <Heart size={17} />Подарить тебе звезду
              </button>
            </motion.div>

            <motion.div
              className="hero-footnote"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.15, duration: 0.8 }}
            >
              <div className="mini-monogram" aria-hidden="true"><span>В</span><Heart size={12} fill="currentColor" /><span>Я</span></div>
              <p><strong>Два сердца. Одна вселенная.</strong><br />И ни одной секунды сомнений.</p>
            </motion.div>
          </div>

          <motion.div
            className="hero-visual"
            initial={reduceMotion ? false : { opacity: 0, scale: 0.9, rotate: -3 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 1.25, delay: 0.35, ease: EASE }}
          >
            <div className="visual-backdrop" aria-hidden="true" />
            <svg className="orbit-type" viewBox="0 0 500 500" aria-hidden="true">
              <defs>
                <path id="orbitPath" d="M250,250 m-211,0 a211,211 0 1,1 422,0 a211,211 0 1,1 -422,0" />
              </defs>
              <text>
                <textPath href="#orbitPath" startOffset="0%">ВИКУСЯ • МОЁ СЧАСТЬЕ • МОЙ ЛУЧИК СВЕТА • ВИКУСЯ • МОЁ СЧАСТЬЕ • </textPath>
              </text>
            </svg>
            <div
              className="heart-interactive"
              role="button"
              tabIndex={0}
              aria-label="Подарить Вике каскад сердец"
              onClick={celebrate}
              onKeyDown={handleHeartKeyDown}
            >
              <MemoDeferredHeartScene />
            </div>
            <motion.div
              className="floating-note note-one"
              animate={reduceMotion ? undefined : { y: [0, -10, 0], rotate: [-4, -2, -4] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <span className="note-icon"><Sun size={18} /></span>
              <span><small>ты для меня</small>мой лучик света</span>
            </motion.div>
            <motion.div
              className="floating-note note-two"
              animate={reduceMotion ? undefined : { y: [0, 9, 0], rotate: [4, 2, 4] }}
              transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
            >
              <Heart size={19} fill="currentColor" />
              <span><small>и это навсегда</small>я люблю тебя</span>
            </motion.div>
            <div className="visual-caption"><MousePointer2 size={14} />нажми на сердце</div>
            <span className="visual-star star-one" aria-hidden="true">✦</span>
            <span className="visual-star star-two" aria-hidden="true">✧</span>
          </motion.div>

          <a className="scroll-cue" href="#names" aria-label="Листать к следующему разделу">
            <span>листай нежно</span>
            <span className="scroll-mouse"><i /></span>
          </a>
        </section>

        <div className="marquee" aria-label="Моя маленькая девочка, моя ляля, моя хорошая, мой лучик света, моё счастье">
          <div className="marquee-track">
            {[0, 1].map((copy) => (
              <div className="marquee-group" key={copy} aria-hidden={copy === 1 ? 'true' : undefined}>
                <span>МАЛЕНЬКАЯ ДЕВОЧКА</span><Heart size={15} fill="currentColor" />
                <span>МОЯ ЛЯЛЯ</span><Sparkles size={15} />
                <span>МОЯ ХОРОШАЯ</span><Heart size={15} fill="currentColor" />
                <span>ЛУЧИК СВЕТА</span><Sun size={16} />
                <span>МОЁ СЧАСТЬЕ</span><Sparkles size={15} />
              </div>
            ))}
          </div>
        </div>

        <section className="names-section section-shell" id="names" aria-labelledby="names-title">
          <SectionHeading
            eyebrow="ТВОИ ИМЕНА В МОЁМ СЕРДЦЕ"
            title={<span id="names-title">Ты — целая вселенная <em>нежности</em></span>}
            text="У каждого моего чувства к тебе есть своё имя. А у каждого имени — целая история тепла."
          />
          <div className="names-grid">
            {NAMES.map((item, index) => (
              <Reveal key={item.name} delay={(index % 3) * 0.09}>
                <MemoTiltCard item={item} index={index} />
              </Reveal>
            ))}
          </div>
          <Reveal className="quote-banner" delay={0.1}>
            <Quote size={30} strokeWidth={1.2} aria-hidden="true" />
            <p>«Если бы я мог собрать все свои чувства в одно слово,<br className="desktop-break" /> это было бы просто — <em>ты</em>.»</p>
            <span>и это всё ещё не всё <Heart size={13} fill="currentColor" /></span>
          </Reveal>
        </section>

        <MemoPhotoStory />
        <MemoMemoryCollage />
        <MemoPoems />
        <MemoSongs onBeforePlay={pauseBackgroundMusic} pauseRef={songsPauseRef} />

        <section className="reasons-section" id="reasons" aria-labelledby="reasons-title">
          <div className="section-shell reasons-layout">
            <Reveal className="reasons-intro">
              <span className="eyebrow"><Heart size={14} />НЕСКОЛЬКО ИЗ БЕСКОНЕЧНОСТИ</span>
              <h2 id="reasons-title">За что я<br />люблю <em>тебя?</em></h2>
              <p>Можно было бы написать целую книгу. Но начну с нескольких самых тихих и самых важных причин.</p>
              <div className="reason-promise">
                <span><Heart size={22} fill="currentColor" /></span>
                <p><strong>И это только начало списка.</strong><br />Остальные причины я буду коллекционировать всю жизнь.</p>
              </div>
            </Reveal>

            <Reveal className="accordion" delay={0.12}>
              {REASONS.map((reason, index) => {
                const isOpen = openReason === index;
                return (
                  <div className={`accordion-item ${isOpen ? 'is-open' : ''}`} key={reason.title}>
                    <button
                      type="button"
                      onClick={() => setOpenReason(isOpen ? -1 : index)}
                      aria-expanded={isOpen}
                      aria-controls={`reason-panel-${index}`}
                    >
                      <span className="reason-number">0{index + 1}</span>
                      <span className="reason-title">{reason.title}</span>
                      <motion.span className="reason-toggle" animate={{ rotate: isOpen ? 180 : 0 }}>
                        {isOpen ? <Minus size={18} /> : <Plus size={18} />}
                      </motion.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={`reason-panel-${index}`}
                          className="reason-panel"
                          initial={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                          animate={reduceMotion ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                          exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                          transition={{ duration: 0.45, ease: EASE }}
                        >
                          <p>{reason.text}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
              <div className="accordion-footnote"><Sparkles size={14} />нажимай на строки — там ещё немного моего сердца</div>
            </Reveal>
          </div>
        </section>

        <section className="letter-section section-shell" id="letter" aria-labelledby="letter-title">
          <SectionHeading
            eyebrow="ПИСЬМО, КОТОРОЕ ЖИЛО В МОЁМ СЕРДЦЕ"
            title={<span id="letter-title">А теперь — <em>самое главное</em></span>}
            text="Без лишних слов и красивых обещаний. Просто правда, которую я хочу, чтобы ты знала."
            align="center"
          />

          <motion.div
            layout
            className={`letter-card ${letterOpen ? 'is-open' : ''}`}
            initial={reduceMotion ? false : { opacity: 0, y: 45 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 0.85, ease: EASE, layout: { duration: 0.45 } }}
          >
            <div className="letter-visual">
              <div className="envelope-scene" aria-hidden="true">
                <div className="envelope-glow" />
                <AnimatePresence>
                  {letterOpen && (
                    <motion.div
                      className="mini-letter-paper"
                      initial={reduceMotion ? { opacity: 0 } : { y: 35, opacity: 0 }}
                      animate={{ y: -68, opacity: 1 }}
                      exit={{ y: 30, opacity: 0 }}
                      transition={{ duration: 0.65, ease: EASE }}
                    >
                      <span>Для Вики</span>
                      <Heart size={30} fill="currentColor" />
                      <i /><i /><i />
                    </motion.div>
                  )}
                </AnimatePresence>
                <div className="envelope-back" />
                <motion.div
                  className={`envelope-flap ${letterOpen ? 'is-open' : ''}`}
                  animate={{ rotateX: letterOpen ? -178 : 0, z: letterOpen ? -90 : 0 }}
                  transition={{ duration: 0.75, ease: EASE }}
                />
                <div className="envelope-left" />
                <div className="envelope-right" />
                <div className="envelope-front" />
              </div>
              <button
                className={`wax-seal ${letterOpen ? 'is-open' : ''}`}
                type="button"
                onClick={() => setLetterOpen((current) => !current)}
                aria-label={letterOpen ? 'Свернуть письмо' : 'Вскрыть письмо'}
              >
                <Heart size={27} fill="currentColor" />
              </button>
              <span className="handwritten">{letterOpen ? 'специально для тебя' : 'нажми на печать'}</span>
            </div>

            <div className="letter-content">
              <AnimatePresence mode="wait" initial={false}>
                {!letterOpen ? (
                  <motion.div
                    className="letter-closed"
                    key="closed"
                    initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
                    transition={{ duration: 0.35 }}
                  >
                    <span className="eyebrow"><MailOpen size={15} />ЛИЧНОЕ ПОСЛАНИЕ</span>
                    <h3>Вика, здесь есть кое-что,<br />что я храню в сердце</h3>
                    <p>Несколько строк о том, какая ты для меня. О том, что иногда чувствуешь, но не всегда успеваешь сказать вслух.</p>
                    <button className="primary-button" type="button" onClick={() => setLetterOpen(true)}>
                      Вскрыть письмо<MailOpen size={17} />
                    </button>
                    <span className="letter-private">только для твоих глаз <Heart size={12} fill="currentColor" /></span>
                  </motion.div>
                ) : (
                  <motion.div
                    className="open-letter"
                    key="open"
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 22 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
                    transition={{ duration: 0.5, delay: 0.08 }}
                  >
                    <div className="open-letter-heading">
                      <span>Моя родная Викуся,</span>
                      <Heart size={25} fill="currentColor" />
                    </div>
                    <p>Я не всегда умею говорить о главном так, как чувствую. Но с тобой рядом даже обычные слова становятся особенными.</p>
                    <p>Спасибо за твою улыбку, за тепло, за то, что ты — ты. Для меня ты маленькая девочка, которую хочется беречь; мой лучик света в самые серые дни; моя хорошая, моя ляля и моё самое большое счастье.</p>
                    <p>Я люблю тебя не за какой-то один момент, а за всю тебя. И если бы можно было собрать все мои чувства в одно слово, это было бы просто: <em>«родная»</em>.</p>
                    <div className="letter-signature">
                      <span>Тот, кто безумно тебя любит</span>
                      <strong>навсегда с тобой <Heart size={15} fill="currentColor" /></strong>
                    </div>
                    <button className="text-button" type="button" onClick={() => setLetterOpen(false)}>
                      Свернуть письмо<ArrowUpRight size={15} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </section>

        <section className="finale" aria-labelledby="finale-title">
          <div className="finale-stars" aria-hidden="true">
            {Array.from({ length: 18 }, (_, index) => <i key={index} style={{ '--star-left': `${(index * 43) % 100}%`, '--star-top': `${(index * 29) % 90}%`, '--star-delay': `${index * -0.7}s` }}>✦</i>)}
          </div>
          <Reveal className="finale-inner" amount={0.25}>
            <span className="eyebrow eyebrow-light"><Sparkles size={14} />И САМОЕ ГЛАВНОЕ</span>
            <motion.div
              className="finale-heart"
              animate={reduceMotion ? undefined : { scale: [1, 1.09, 1], rotate: [0, -4, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Heart size={35} fill="currentColor" strokeWidth={1.2} />
            </motion.div>
            <h2 id="finale-title">Викуся,<br /><em>я люблю тебя.</em></h2>
            <div className="love-note">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={loveNote}
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
                  transition={{ duration: 0.35 }}
                >{LOVE_NOTES[loveNote]}</motion.p>
              </AnimatePresence>
            </div>
            <motion.button
              className="finale-button"
              type="button"
              onClick={celebrate}
              whileHover={reduceMotion ? undefined : { scale: 1.04, y: -3 }}
              whileTap={{ scale: 0.97 }}
            >
              Признаться ещё раз<Sparkles size={18} />
            </motion.button>
            <span className="finale-subtitle">сегодня, завтра и во все наши завтра</span>
          </Reveal>
          <footer className="site-footer section-shell">
            <span>Сделано с самой нежной любовью <Heart size={12} fill="currentColor" /> специально для Вики</span>
            <a href="#top">Вернуться в начало <ArrowUpRight size={14} /></a>
          </footer>
        </section>
      </main>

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

      <div className="celebration-layer" aria-hidden="true">
        {bursts.map((id) => <Celebration key={id} />)}
      </div>
    </div>
  );
}
