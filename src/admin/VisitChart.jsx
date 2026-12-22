import { useLayoutEffect, useRef, useState } from 'react';
import { formatDay, formatNumber } from './format.js';

const HEIGHT = 280;
const MARGIN = { top: 20, right: 22, bottom: 44, left: 48 };

export default function VisitChart({ data }) {
  const containerRef = useRef(null);
  const [width, setWidth] = useState(800);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const updateWidth = () => {
      // Keep desktop proportions, but use the real narrow width on phones so the
      // latest days never disappear beyond a horizontal scroll boundary.
      const next = Math.round(Math.max(280, Math.min(800, container.clientWidth)));
      setWidth((current) => current === next ? current : next);
    };
    updateWidth();
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(container);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const innerWidth = width - MARGIN.left - MARGIN.right;
  const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const baseline = MARGIN.top + innerHeight;
  const rawMax = Math.max(0, ...data.map((day) => day.visits));
  const max = Math.max(4, Math.ceil(rawMax / 4) * 4);
  const points = data.map((day, index) => ({
    ...day,
    x: MARGIN.left + (data.length > 1 ? (index / (data.length - 1)) * innerWidth : innerWidth / 2),
    y: MARGIN.top + innerHeight - (day.visits / max) * innerHeight,
  }));
  const line = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ');
  const visitorLine = points.map((point, index) => {
    const y = MARGIN.top + innerHeight - (point.visitors / max) * innerHeight;
    return `${index ? 'L' : 'M'} ${point.x} ${y}`;
  }).join(' ');
  const area = points.length ? `${line} L ${points[points.length - 1].x} ${baseline} L ${points[0].x} ${baseline} Z` : '';
  const labelRatios = width < 500 ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1];
  const labelIndexes = [...new Set(labelRatios.map((ratio) => Math.round((data.length - 1) * ratio)))];
  const total = data.reduce((sum, day) => sum + day.visits, 0);
  const showPoints = points.length <= 14 || (points.length <= 31 && width >= 500);

  return (
    <div className="visit-chart" data-testid="visits-chart" ref={containerRef}>
      <svg viewBox={`0 0 ${width} ${HEIGHT}`} role="img" aria-label={`Динамика посещений: всего ${total} за ${data.length} дней`}>
        <defs>
          <linearGradient id="admin-visits-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#bd4d6c" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#bd4d6c" stopOpacity="0.015" />
          </linearGradient>
        </defs>
        {Array.from({ length: 5 }, (_, index) => {
          const y = MARGIN.top + (index / 4) * innerHeight;
          const value = max - (index / 4) * max;
          return (
            <g key={index}>
              <line className="chart-grid-line" x1={MARGIN.left} x2={width - MARGIN.right} y1={y} y2={y} />
              <text className="chart-axis-label" x={MARGIN.left - 10} y={y + 4} textAnchor="end">{formatNumber(value)}</text>
            </g>
          );
        })}
        {area && <path d={area} fill="url(#admin-visits-area)" />}
        {line && <path className="chart-line" d={line} />}
        {visitorLine && <path className="chart-line chart-line-visitors" d={visitorLine} />}
        {showPoints && points.map((point) => (
          <circle className="chart-point" key={point.date} cx={point.x} cy={point.y} r="4">
            <title>{formatDay(point.date)}: {formatNumber(point.visits)} визитов, {formatNumber(point.visitors)} посетителей</title>
          </circle>
        ))}
        {labelIndexes.map((index) => {
          const point = points[index];
          if (!point) return null;
          const anchor = index === 0 ? 'start' : index === data.length - 1 ? 'end' : 'middle';
          return <text key={point.date} className="chart-axis-label chart-date-label" x={point.x} y={HEIGHT - 14} textAnchor={anchor}>{formatDay(point.date)}</text>;
        })}
      </svg>
      {!total && <div className="chart-empty">Пока нет посещений за этот период</div>}
    </div>
  );
}
