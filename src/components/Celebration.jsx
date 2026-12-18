import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const COLORS = ['#c64d70', '#ef8fa9', '#f6bdca', '#a98ac5', '#e7b75f', '#fff4f6'];

export default function Celebration() {
  const reduceMotion = useReducedMotion();
  const pieces = useMemo(
    () =>
      Array.from({ length: 34 }, (_, index) => {
        const angle = (index / 34) * Math.PI * 2 + Math.random() * 0.35;
        const distance = 150 + Math.random() * 330;
        return {
          id: index,
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance - 130,
          rotate: Math.round((Math.random() - 0.5) * 520),
          scale: 0.55 + Math.random() * 0.85,
          color: COLORS[index % COLORS.length],
          delay: Math.random() * 0.16,
          heart: index % 3 !== 0,
        };
      }),
    [],
  );

  if (reduceMotion) return null;

  return (
    <div className="celebration" aria-hidden="true">
      {pieces.map((piece) => (
        <motion.span
          key={piece.id}
          className={piece.heart ? 'confetti-heart' : 'confetti-dot'}
          style={{ color: piece.color, backgroundColor: piece.heart ? 'transparent' : piece.color }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0, rotate: 0 }}
          animate={{
            x: piece.x,
            y: piece.y,
            opacity: [0, 1, 1, 0],
            scale: [0, piece.scale, piece.scale * 0.8],
            rotate: piece.rotate,
          }}
          transition={{ duration: 2.25, delay: piece.delay, ease: [0.16, 0.7, 0.25, 1] }}
        >
          {piece.heart ? '♥' : ''}
        </motion.span>
      ))}
    </div>
  );
}
