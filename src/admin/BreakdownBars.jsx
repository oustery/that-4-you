import { formatNumber, percent } from './format.js';

export default function BreakdownBars({ items, getLabel, testId }) {
  const visible = items.slice(0, 6);
  const total = items.reduce((sum, item) => sum + item.visits, 0);
  const max = Math.max(1, ...visible.map((item) => item.visits));

  if (!visible.length) return <p className="admin-empty">Пока недостаточно данных.</p>;
  return (
    <div className="breakdown-bars" data-testid={testId}>
      {visible.map((item) => {
        const key = item.code || item.name;
        return (
          <div className="breakdown-row" key={key}>
            <div className="breakdown-meta">
              <span>{getLabel(item)}</span>
              <span><strong>{formatNumber(item.visits)}</strong> · {percent(item.visits, total)}%</span>
            </div>
            <div className="breakdown-track" aria-hidden="true">
              <span style={{ width: `${(item.visits / max) * 100}%` }} />
            </div>
            <small>{formatNumber(item.visitors)} уник.</small>
          </div>
        );
      })}
    </div>
  );
}
