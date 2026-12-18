import { motion, useReducedMotion } from 'framer-motion';
import { Heart, Scissors, Sparkles } from 'lucide-react';

const EASE = [0.22, 1, 0.36, 1];

function PaperTape() {
  return <span className="paper-tape" aria-hidden="true" />;
}

export default function MemoryCollage() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="collage-section section-shell" id="collage" aria-labelledby="collage-title">
      <motion.div
        className="collage-heading"
        initial={reduceMotion ? false : { opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.75, ease: EASE }}
      >
        <span className="eyebrow"><Scissors size={14} />НАШИ СЛОВА, СОХРАНЁННЫЕ НА БУМАГЕ</span>
        <h2 id="collage-title">Вырезано из книг. <em>Оставлено в сердце.</em></h2>
        <p>Небольшой коллаж о тебе — из фотографий, книжных строк и слов, которые хочется повторять снова и снова.</p>
      </motion.div>

      <motion.div
        className="collage-board"
        initial={reduceMotion ? false : { opacity: 0, y: 42, rotate: -1 }}
        whileInView={{ opacity: 1, y: 0, rotate: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.9, ease: EASE }}
      >
        <article className="collage-item collage-photo-main">
          <PaperTape />
          <div className="collage-image-wrap">
            <img src="/images/vika.webp" width="1080" height="1920" loading="lazy" decoding="async" alt="Вика на основной фотографии коллажа" />
          </div>
          <p>моя Викуся <Heart size={15} fill="currentColor" /></p>
        </article>

        <article className="collage-item collage-news">
          <PaperTape />
          <div className="news-masthead">ЛИСТОК НЕЖНОСТИ <span>особый выпуск</span></div>
          <h3>Любовь<br />в каждом дне</h3>
          <p>Вика снова сделала обычный день особенным. Очевидцы сообщают: для этого достаточно просто быть рядом.</p>
          <span className="news-footer">новости моего сердца · читать каждый день</span>
        </article>

        <article className="collage-item collage-photo-side">
          <PaperTape />
          <div className="collage-image-wrap">
            <img className="collage-close-crop" src="/images/vika.webp" width="1080" height="1920" loading="lazy" decoding="async" alt="" />
          </div>
          <p>мой лучик света</p>
        </article>

        <article className="collage-item collage-words">
          <span className="words-kicker">СЛОВА, СОХРАНЁННЫЕ С ЛЮБОВЬЮ</span>
          <div className="words-line">
            <span className="word-serif">нежность</span>
            <span className="word-sans">СЧАСТЬЕ</span>
          </div>
          <div className="words-line words-line-second">
            <span className="word-script">родная</span>
            <span className="word-book">навсегда</span>
          </div>
          <div className="cut-line"><Scissors size={15} /><span>вырезано специально для тебя</span><i /></div>
        </article>

        <article className="collage-item collage-book">
          <span className="book-page-number">глава о тебе · 1</span>
          <p>«Ты — моё самое тихое чудо и самая громкая радость».</p>
          <span className="book-footer">строки, которые хочется перечитывать</span>
        </article>

        <article className="collage-item collage-photo-mini">
          <PaperTape />
          <div className="collage-image-wrap">
            <img src="/images/nemereno-cover.webp" width="640" height="640" loading="lazy" decoding="async" alt="Обложка нашей песни в коллаже" />
          </div>
          <p>наша песня · Немерено</p>
        </article>

        <div className="collage-stamp" aria-hidden="true">
          <Heart size={19} fill="currentColor" />
          <strong>В + Я</strong>
          <span>НАВСЕГДА</span>
        </div>
        <Sparkles className="collage-doodle doodle-one" size={30} strokeWidth={1.2} aria-hidden="true" />
        <Heart className="collage-doodle doodle-two" size={25} fill="currentColor" strokeWidth={1} aria-hidden="true" />
        <span className="collage-board-note">вырезано с любовью · хранится в сердце</span>
      </motion.div>
    </section>
  );
}
