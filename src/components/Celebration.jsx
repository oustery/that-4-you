import { useMemo } from 'react';
import { useReducedMotion } from 'framer-motion';

const COLORS = ['#c64d70', '#ef8fa9', '#f6bdca', '#a98ac5', '#e7b75f', '#fff4f6'];

export default function Celebration() {
  const reduceMotion = useReducedMotion();
  const pieces = useMemo(() => {
    const count = window.innerWidth < 640 ? 24 : 34;
    return Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * Math.PI * 2 + Math.random() * 0.35;
      const distance = 150 + Math.random() * 330;
      const scale = 0.55 + Math.random() * 0.85;
      return {
        id: index,
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance - 130,
        rotate: Math.round((Math.random() - 0.5) * 520),
        scale,
        endScale: scale * 0.8,
        color: COLORS[index % COLORS.length],
        delay: Math.random() * 0.16,
        heart: index % 3 !== 0,
      };
    });
  }, []);

  if (reduceMotion) return null;

  return (
    <div className="celebration" aria-hidden="true">
      {pieces.map((piece) => (
        <span
          key={piece.id}
          className={piece.heart ? 'confetti-heart' : 'confetti-dot'}
          style={{
            color: piece.color,
            backgroundColor: piece.heart ? 'transparent' : piece.color,
            '--burst-x': `${piece.x}px`,
            '--burst-y': `${piece.y}px`,
            '--burst-mid-x': `${piece.x * 0.72}px`,
            '--burst-mid-y': `${piece.y * 0.72 - 30}px`,
            '--burst-mid-rotate': `${piece.rotate * 0.65}deg`,
            '--burst-rotate': `${piece.rotate}deg`,
            '--burst-scale': piece.scale,
            '--burst-end-scale': piece.endScale,
            '--burst-delay': `${piece.delay}s`,
          }}
        >
          {piece.heart ? '♥' : ''}
        </span>
      ))}
    </div>
  );
}
