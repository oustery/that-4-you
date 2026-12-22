import { DEVICE_LABELS, formatNumber, percent } from './format.js';

const COLORS = {
  desktop: '#bd4d6c',
  mobile: '#7c6bb0',
  tablet: '#d69a45',
  unknown: '#b8adb1',
};

export default function DeviceChart({ data }) {
  const total = data.reduce((sum, item) => sum + item.visits, 0);
  let offset = 0;

  return (
    <div className="device-chart" data-testid="device-chart">
      <div className="donut-wrap">
        <svg viewBox="0 0 140 140" role="img" aria-label={`Устройства: ${total} визитов`}>
          <circle className="donut-track" cx="70" cy="70" r="54" pathLength="100" />
          {total > 0 && data.map((item) => {
            const share = (item.visits / total) * 100;
            const currentOffset = offset;
            offset += share;
            return (
              <circle
                key={item.name}
                cx="70"
                cy="70"
                r="54"
                pathLength="100"
                fill="none"
                stroke={COLORS[item.name] || COLORS.unknown}
                strokeWidth="18"
                strokeDasharray={`${share} ${100 - share}`}
                strokeDashoffset={-currentOffset}
                transform="rotate(-90 70 70)"
              >
                <title>{DEVICE_LABELS[item.name] || item.name}: {item.visits}</title>
              </circle>
            );
          })}
          <text className="donut-total" x="70" y="68" textAnchor="middle">{formatNumber(total)}</text>
          <text className="donut-caption" x="70" y="86" textAnchor="middle">визитов</text>
        </svg>
      </div>
      <div className="device-legend">
        {data.length ? data.map((item) => (
          <div className="device-legend-row" key={item.name}>
            <span className="legend-dot" style={{ background: COLORS[item.name] || COLORS.unknown }} />
            <span>{DEVICE_LABELS[item.name] || item.name}</span>
            <strong>{formatNumber(item.visits)}</strong>
            <small>{percent(item.visits, total)}%</small>
          </div>
        )) : <p className="admin-empty">Данные появятся после первых визитов.</p>}
      </div>
    </div>
  );
}
