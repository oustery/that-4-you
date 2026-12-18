import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Heart, Sparkles } from 'lucide-react';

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
    </section>
  );
}
