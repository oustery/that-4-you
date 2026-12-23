import { motion, useReducedMotion } from 'framer-motion';
import { BookOpen, Feather, Heart, Sparkles } from 'lucide-react';
import { POEMS } from '../data/poems.js';

const EASE = [0.22, 1, 0.36, 1];

export default function Poems() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="poems-section section-shell" id="poems" aria-labelledby="poems-title">
      <motion.div
        className="poems-heading"
        initial={reduceMotion ? false : { opacity: 0, y: 26 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{ duration: 0.75, ease: EASE }}
      >
        <span className="eyebrow"><Feather size={14} />СТИХИ, КОТОРЫЕ Я СОХРАНИЛ ДЛЯ ТЕБЯ</span>
        <h2 id="poems-title">Иногда любовь<br /><em>говорит стихами</em></h2>
        <p>{POEMS.length} стихотворений о нежности, рассвете, признаниях, зиме, родном городе и скучающих сердцах. Читай в любом порядке — здесь каждое слово адресовано тебе.</p>
      </motion.div>

      <nav className="poems-nav" aria-label="Перейти к стихотворению">
        {POEMS.map((poem) => (
          <a key={poem.id} href={`#poem-${poem.id}`} className="poems-nav-link">
            <span>{String(poem.id).padStart(2, '0')}</span>{poem.navLabel}
          </a>
        ))}
      </nav>

      <div className="poems-grid">
        {POEMS.map((poem, index) => (
          <motion.article
            key={poem.id}
            id={`poem-${poem.id}`}
            data-poem-id={poem.id}
            lang={poem.language}
            className={`poem-card poem-card-${poem.id} ${poem.language === 'be' ? 'poem-card-belarusian' : ''}`}
            aria-labelledby={`poem-title-${poem.id}`}
            initial={reduceMotion ? false : { opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.06 }}
            transition={{ duration: 0.72, delay: (index % 2) * 0.08, ease: EASE }}
          >
            <span className="poem-card-mark" aria-hidden="true">“</span>
            <header className="poem-card-header">
              <span className="poem-number">{String(poem.id).padStart(2, '0')}</span>
              <span className="poem-language">{poem.language === 'be' ? 'беларуская мова' : 'русский язык'}</span>
              <Feather size={17} strokeWidth={1.4} aria-hidden="true" />
            </header>
            <h3 id={`poem-title-${poem.id}`}>
              {poem.language === 'be' ? 'Верш' : 'Стихотворение'} <span>{String(poem.id).padStart(2, '0')}</span>
            </h3>
            <div className="poem-stanzas">
              {poem.stanzas.map((stanza, stanzaIndex) => (
                <p className="poem-stanza" key={`${poem.id}-${stanzaIndex}`}>{stanza}</p>
              ))}
            </div>
            {poem.attribution && <p className="poem-attribution">{poem.attribution}</p>}
            <footer className="poem-card-footer">
              <Heart size={13} fill="currentColor" aria-hidden="true" />
              <span>для Вики</span>
              <span className="poem-page">{String(poem.id).padStart(2, '0')} / {String(POEMS.length).padStart(2, '0')}</span>
            </footer>
          </motion.article>
        ))}
      </div>

      <div className="poems-footnote">
        <BookOpen size={18} strokeWidth={1.4} aria-hidden="true" />
        <p>{POEMS.length} стихотворений. Одно чувство — <em>к тебе</em>.</p>
        <Sparkles size={15} strokeWidth={1.4} aria-hidden="true" />
      </div>
    </section>
  );
}
