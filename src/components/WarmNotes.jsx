import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Heart, MailOpen, Sparkles } from 'lucide-react';
import { WARM_NOTES, pickWarmNote } from '../data/warmNotes.js';

const EASE = [0.22, 1, 0.36, 1];
const FAVORITES_STORAGE_KEY = 'vika-warm-note-favorites';

const PLACEHOLDER_NOTE = {
  id: 'welcome',
  mood: 'для первого раза',
  title: 'Здесь ждёт твоя записка',
  text: 'Нажми на кнопку ниже — баночка выберет слова именно под твоё настроение.',
};

const STEPS = [
  {
    icon: Sparkles,
    title: 'Нажми на кнопку',
    text: 'Баночка сама выберет записку — сюрприз так и должен работать.',
  },
  {
    icon: MailOpen,
    title: 'Прочитай медленно',
    text: 'Внутри только правда: без повода, без «если» и без условий.',
  },
  {
    icon: Heart,
    title: 'Сохрани, если откликнулась',
    text: 'Нажми на сердечко, и записка останется в твоём маленьком списке тепла.',
  },
];

function getStoredFavoriteIds() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY) || '[]');
    if (!Array.isArray(saved)) return [];
    const validIds = new Set(WARM_NOTES.map((note) => note.id));
    return [...new Set(saved.filter((id) => validIds.has(id)))];
  } catch {
    return [];
  }
}

function WarmNotes() {
  const reduceMotion = useReducedMotion();
  const [currentNote, setCurrentNote] = useState(null);
  const [noteVersion, setNoteVersion] = useState(0);
  const [seenIds, setSeenIds] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState(getStoredFavoriteIds);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Favorites still work for the current visit when storage is unavailable.
    }
  }, [favoriteIds]);

  const displayNote = currentNote ?? PLACEHOLDER_NOTE;
  const isFavorite = currentNote ? favoriteIds.includes(currentNote.id) : false;

  const favoriteNotes = useMemo(
    () => favoriteIds
      .map((id) => WARM_NOTES.find((note) => note.id === id))
      .filter(Boolean),
    [favoriteIds],
  );

  const drawNote = useCallback(() => {
    const excludedIds = [currentNote?.id, ...seenIds].filter(Boolean);
    let nextNote = pickWarmNote(WARM_NOTES, excludedIds);
    let nextSeenIds = nextNote ? [...seenIds, nextNote.id] : null;

    if (!nextNote) {
      nextNote = pickWarmNote(WARM_NOTES, [currentNote?.id].filter(Boolean));
      nextSeenIds = nextNote ? [nextNote.id] : seenIds;
    }

    if (!nextNote) return;
    setCurrentNote(nextNote);
    setSeenIds(nextSeenIds);
    setNoteVersion((version) => version + 1);
  }, [currentNote, seenIds]);

  const openFavorite = useCallback((note) => {
    setCurrentNote(note);
    setSeenIds((current) => (current.includes(note.id) ? current : [...current, note.id]));
    setNoteVersion((version) => version + 1);
  }, []);

  const toggleFavorite = useCallback(() => {
    if (!currentNote) return;
    setFavoriteIds((current) => (
      current.includes(currentNote.id)
        ? current.filter((id) => id !== currentNote.id)
        : [...current, currentNote.id]
    ));
  }, [currentNote]);

  return (
    <section
      className="warm-notes-section section-shell"
      id="warm-notes"
      data-anim-section=""
      aria-labelledby="warm-notes-title"
    >
      <div className="warm-notes-layout">
        <motion.div
          className="warm-notes-copy"
          initial={reduceMotion ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.75, ease: EASE }}
        >
          <span className="eyebrow"><Sparkles size={14} />БАНОЧКА ДЛЯ ХОРОШЕГО НАСТРОЕНИЯ</span>
          <h2 id="warm-notes-title">Когда захочешь<br /><em>немного тепла</em></h2>
          <p>
            Я положил сюда маленькие записки на разные дни: когда ты устала, когда радуешься
            и когда вдруг захотелось услышать что-то нежное. Доставай по одной — у всех один адрес: для тебя.
          </p>

          <ol className="warm-notes-steps">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <li key={step.title}>
                  <span className="warm-step-icon"><Icon size={18} strokeWidth={1.7} /></span>
                  <span>
                    <small>шаг 0{index + 1}</small>
                    <strong>{step.title}</strong>
                    <span>{step.text}</span>
                  </span>
                </li>
              );
            })}
          </ol>

          <p className="warm-notes-promise">
            <Heart size={16} fill="currentColor" aria-hidden="true" />
            <span><strong>После двенадцатой записки ничего не закончится.</strong><br />Баночка начнётся сначала — а слова у меня для тебя не иссякнут.</span>
          </p>
        </motion.div>

        <motion.div
          className="warm-notes-stage"
          initial={reduceMotion ? false : { opacity: 0, y: 34 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.8, delay: 0.08, ease: EASE }}
        >
          <div className="warm-note-card">
            <div className="warm-jar" aria-hidden="true">
              <span className="warm-jar-lid" />
              <span className="warm-jar-neck" />
              <span className="warm-jar-body">
                <i><b /></i><i><b /></i><i><b /></i><i><b /></i><i><b /></i>
                <span className="warm-jar-heart">♥</span>
              </span>
              <span className="warm-jar-sparkle sparkle-one">✦</span>
              <span className="warm-jar-sparkle sparkle-two">✧</span>
            </div>

            <motion.article
              className="warm-note-paper"
              key={`${displayNote.id}-${noteVersion}`}
              initial={reduceMotion ? false : { opacity: 0, y: 16, rotate: -1.2 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.45, ease: EASE }}
              aria-live="polite"
              aria-atomic="true"
              aria-label={`${displayNote.mood}: ${displayNote.title}`}
            >
              <span className="warm-note-mood">{displayNote.mood}</span>
              <h3>{displayNote.title}</h3>
              <p>{displayNote.text}</p>
            </motion.article>

            <div className="warm-note-controls">
              <button className="primary-button warm-draw-button" type="button" onClick={drawNote}>
                <Sparkles size={17} aria-hidden="true" />
                {currentNote ? 'Достать другую записку' : 'Достать записку'}
              </button>
              <button
                className={`soft-button warm-favorite-button${isFavorite ? ' is-favorite' : ''}`}
                type="button"
                onClick={toggleFavorite}
                disabled={!currentNote}
                aria-pressed={isFavorite}
                aria-label={isFavorite ? 'Убрать записку из сердечек' : 'Сохранить записку в сердечки'}
                title={isFavorite ? 'Убрать из сердечек' : 'Сохранить в сердечки'}
              >
                <Heart size={19} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            </div>

            <div className="warm-notes-meta" role="status">
              <span>Открыто {seenIds.length} из {WARM_NOTES.length}</span>
              <span><Heart size={12} fill="currentColor" aria-hidden="true" />в сердечках: {favoriteIds.length}</span>
            </div>

            <div className="warm-notes-dots" aria-hidden="true">
              {WARM_NOTES.map((note) => (
                <i
                  key={note.id}
                  className={`${seenIds.includes(note.id) ? 'is-seen' : ''}${currentNote?.id === note.id ? ' is-current' : ''}`}
                />
              ))}
            </div>

            {favoriteNotes.length > 0 && (
              <div className="warm-favorites">
                <span className="warm-favorites-label">уже в сердечках</span>
                <div className="warm-favorites-list">
                  {favoriteNotes.map((note) => (
                    <button
                      key={note.id}
                      type="button"
                      className={currentNote?.id === note.id ? 'is-active' : ''}
                      onClick={() => openFavorite(note)}
                      aria-current={currentNote?.id === note.id ? 'true' : undefined}
                    >
                      <Heart size={12} fill="currentColor" aria-hidden="true" />
                      {note.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <p className="warm-notes-sign">с любовью, специально для тебя <Heart size={14} fill="currentColor" aria-hidden="true" /></p>
        </motion.div>
      </div>
    </section>
  );
}

export default memo(WarmNotes);
