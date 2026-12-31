import { memo, useEffect, useRef, useState } from 'react';
import { Heart, Sparkles } from 'lucide-react';
import { getNewYearCountdown } from '../data/newYear.js';
import useActiveInViewport from '../hooks/useActiveInViewport.js';

const UNITS = [
  { key: 'days', label: 'дней' },
  { key: 'hours', label: 'часов' },
  { key: 'minutes', label: 'минут' },
  { key: 'seconds', label: 'секунд' },
];

const BULBS = Array.from({ length: 13 }, (_, index) => index);

function NewYear() {
  const sectionRef = useRef(null);
  const active = useActiveInViewport(sectionRef, '120px');
  const [countdown, setCountdown] = useState(() => getNewYearCountdown());

  useEffect(() => {
    if (!active) return undefined;

    let timeoutId = null;
    const tick = () => {
      setCountdown(getNewYearCountdown());
      // Align to the next whole second so a throttled tab never shows stale digits.
      timeoutId = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 20);
    };
    tick();

    return () => window.clearTimeout(timeoutId);
  }, [active]);

  return (
    <section
      className="new-year-section section-shell"
      id="new-year"
      ref={sectionRef}
      data-anim-section=""
      aria-labelledby="new-year-title"
    >
      <div className="new-year-card">
        <div className="new-year-garland" aria-hidden="true">
          {BULBS.map((index) => (
            <i
              key={index}
              style={{ '--bulb-delay': `${(index % 5) * -0.7}s` }}
              className={index % 2 === 0 ? 'bulb bulb-warm' : 'bulb bulb-rose'}
            />
          ))}
        </div>

        <div className="new-year-inner">
          <div className="new-year-heading">
            <span className="eyebrow"><Sparkles size={14} />НЕМНОГО НОВОГОДНЕГО ТЕПЛА</span>
            <h2 id="new-year-title">До нового года <em>совсем чуть‑чуть</em></h2>
            <p>Пока часы считают последние дни года, я хочу сказать тебе самое главное.</p>
          </div>

          <div
            className={`new-year-countdown${countdown.celebrating ? ' is-celebrating' : ''}`}
            role="timer"
            aria-live="off"
            aria-label={countdown.celebrating
              ? `С новым ${countdown.year} годом`
              : `До ${countdown.year} года: ${countdown.days} дней, ${countdown.hours} часов, ${countdown.minutes} минут, ${countdown.seconds} секунд`}
          >
            {UNITS.map(({ key, label }) => (
              <div className="countdown-unit" key={key}>
                <strong>{String(countdown[key]).padStart(2, '0')}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>

          <p className="new-year-caption">
            {countdown.celebrating
              ? <>С новым <strong>{countdown.year}</strong> годом, моя Викуся! <Heart size={13} fill="currentColor" /></>
              : <>до <strong>{countdown.year}</strong> года осталось...</>}
          </p>

          <div className="new-year-note">
            <span className="new-year-note-label">моё новогоднее послание тебе</span>
            <p>
              Викуся, моя маленькая девочка, мой лучик света... пусть новый год придёт к тебе тихо —
              с тёплым светом в окне, лёгким дыханием и тем самым чувством, что ты любима просто так,
              без «если» и «когда».
            </p>
            <p>
              Я не буду просить у него ничего большого. Только чтобы у тебя было больше улыбок,
              меньше усталости и всегда рядом кто-то, кто бережёт твоё сердце. Спойлер: этот кто-то — я.
            </p>
            <p>
              С новым годом, моя ляля. Пусть всё самое тёплое в этом году начинается с тебя,
              а все наши завтра будут вместе.
            </p>
            <span className="new-year-note-sign">твой, навсегда <Heart size={13} fill="currentColor" /></span>
          </div>

          <span className="new-year-snow" aria-hidden="true">❄ ✧ ❄</span>
        </div>
      </div>
    </section>
  );
}

export default memo(NewYear);
