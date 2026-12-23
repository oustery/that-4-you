import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Heart, Sparkles } from 'lucide-react';
import { MEMORY_PHOTOS } from '../data/photos.js';

const EASE = [0.22, 1, 0.36, 1];

export default function PhotoStory() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="photo-section section-shell" id="photo" aria-labelledby="photo-title">
      <motion.div
        className="photo-card"
        initial={reduceMotion ? false : { opacity: 0, y: 42 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: 0.9, ease: EASE }}
      >
        <div className="photo-frame">
          <img
            src="/images/vika.webp"
            width="1080"
            height="1920"
            loading="lazy"
            decoding="async"
            alt="Вика — девушка, для которой создан этот сайт"
          />
          <div className="photo-vignette" aria-hidden="true" />
          <span className="photo-top-note"><Sparkles size={13} />только для тебя</span>
          <div className="photo-caption">
            <span className="photo-caption-heart"><Heart size={20} fill="currentColor" /></span>
            <span><strong>Моя Викуся</strong><small>моя маленькая девочка</small></span>
          </div>
        </div>

        <div className="photo-content">
          <span className="eyebrow"><Heart size={14} />РАДИ ТЕБЯ СОЗДАНА ЭТА СТРАНИЦА</span>
          <h2 id="photo-title">Вот она —<br /><em>моя Викуся</em></h2>
          <p>
            Эта фотография теперь тоже живёт здесь — рядом со словами,
            которые я не всегда успеваю сказать вслух. Пусть она напоминает тебе,
            как сильно ты важна для меня.
          </p>
          <blockquote>
            «Ты — моя маленькая девочка, мой лучик света
            и моё самое большое счастье».
          </blockquote>
          <span className="photo-signature">И я буду выбирать тебя в каждом нашем завтра</span>
          <a className="photo-link" href="#letter">Перейти к моему письму<ArrowUpRight size={17} /></a>
        </div>
      </motion.div>

      <div className="memory-gallery" aria-labelledby="memory-gallery-title">
        <motion.div
          className="memory-gallery-heading"
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          <div>
            <span className="eyebrow"><Sparkles size={14} />НАШИ МАЛЕНЬКИЕ МОМЕНТЫ</span>
            <h3 id="memory-gallery-title">И ещё немного <em>тебя</em></h3>
          </div>
          <p>Пять кадров, которые хочется сохранить.<br />Здесь — твои улыбки, взгляды и тепло.</p>
        </motion.div>

        <ul className="memory-gallery-grid">
          {MEMORY_PHOTOS.map((photo, index) => (
            <motion.li
              className="memory-photo"
              key={photo.src}
              initial={reduceMotion ? false : { opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 0.65, delay: (index % 3) * 0.08, ease: EASE }}
            >
              <figure>
                <div className="memory-photo-frame">
                  <img
                    src={photo.src}
                    width={photo.width}
                    height={photo.height}
                    loading="lazy"
                    decoding="async"
                    alt={photo.alt}
                  />
                  <span className="memory-photo-number" aria-hidden="true">0{index + 1}</span>
                </div>
                <figcaption><Heart size={13} fill="currentColor" />{photo.caption}</figcaption>
              </figure>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
