import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Eye,
  Globe2,
  Heart,
  LoaderCircle,
  LogOut,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tablet,
  UserCheck,
  Users,
} from 'lucide-react';
import { apiFetch } from './api.js';
import BreakdownBars from './BreakdownBars.jsx';
import DeviceChart from './DeviceChart.jsx';
import { DEVICE_LABELS, formatDateTime, formatNumber, percent } from './format.js';
import SetupNotice from './SetupNotice.jsx';
import VisitChart from './VisitChart.jsx';

const RANGES = [7, 30, 90, 365];

function DeviceIcon({ type, size = 16 }) {
  if (type === 'mobile') return <Smartphone size={size} />;
  if (type === 'tablet') return <Tablet size={size} />;
  if (type === 'desktop') return <Monitor size={size} />;
  return <Monitor size={size} />;
}

function StatCard({ icon: Icon, label, value, children }) {
  return (
    <article className="stat-card">
      <div className="stat-card-top"><span>{label}</span><span className="stat-icon"><Icon size={19} /></span></div>
      <strong className="stat-value">{formatNumber(value)}</strong>
      <div className="stat-description">{children}</div>
    </article>
  );
}

function Header({ config, onLogout, loggingOut }) {
  return (
    <header className="admin-topbar">
      <a className="admin-brand" href="/" aria-label="That 4 You — на главную">
        <span className="admin-brand-mark"><Heart size={19} fill="currentColor" /></span>
        <span>that 4 you <small>analytics</small></span>
      </a>
      <div className="admin-header-actions">
        <span className={`storage-badge ${config.demoMode ? 'is-local' : ''}`}>{config.demoMode ? 'Local memory' : 'Supabase'}</span>
        <a className="admin-site-link" href="/">Открыть сайт <ArrowUpRight size={16} /></a>
        <button className="admin-logout" type="button" onClick={onLogout} disabled={loggingOut} aria-label="Выйти">
          {loggingOut ? <LoaderCircle className="admin-spin" size={17} /> : <LogOut size={17} />}
          <span>Выйти</span>
        </button>
      </div>
    </header>
  );
}

export default function Dashboard({ config, onExpired, onLogout }) {
  const [days, setDays] = useState(30);
  const [refreshKey, setRefreshKey] = useState(0);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(config.available);
  const [error, setError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!config.available) {
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError('');
    apiFetch(`/api/admin/stats?days=${days}`, { signal: controller.signal }).then((data) => {
      if (!active) return;
      setStats(data.stats);
    }).catch((requestError) => {
      if (!active || requestError.name === 'AbortError') return;
      if (requestError.status === 401) {
        onExpired();
        return;
      }
      setError(requestError.code === 'storage_error' || requestError.code === 'analytics_unavailable'
        ? 'Хранилище статистики недоступно. Проверьте Supabase и SQL-миграцию.'
        : 'Не удалось загрузить статистику. Попробуйте обновить данные.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [days, refreshKey, config.available, onExpired]);

  async function logout() {
    setLoggingOut(true);
    setError('');
    try {
      await apiFetch('/api/admin/logout', { method: 'POST', body: '{}' });
      onLogout();
    } catch {
      setError('Не удалось завершить сессию. Проверьте соединение.');
      setLoggingOut(false);
    }
  }

  const totals = stats?.totals;
  const returningShare = totals ? percent(totals.returningVisitors, totals.visitors) : 0;

  return (
    <div className="admin-app">
      <Header config={config} onLogout={logout} loggingOut={loggingOut} />
      <main className="admin-main">
        <div className="admin-heading">
          <div>
            <p className="admin-eyebrow">ОБЗОР АУДИТОРИИ</p>
            <h1>Статистика посещений</h1>
            <p>Анонимные визиты, возвращения и приблизительная география.</p>
          </div>
          {config.available && (
            <div className="range-switch" role="group" aria-label="Период статистики">
              {RANGES.map((range) => (
                <button key={range} type="button" aria-pressed={days === range} onClick={() => setDays(range)}>
                  {range === 365 ? 'Год' : `${range} дней`}
                </button>
              ))}
            </div>
          )}
        </div>

        {config.demoMode && <div className="admin-notice local-notice"><AlertCircle size={18} /><span><strong>Локальный режим.</strong> Данные хранятся только в памяти этого процесса и исчезнут после перезапуска.</span></div>}
        {!config.available && <SetupNotice config={config} />}
        {error && <div className="admin-notice error-notice" role="alert"><AlertCircle size={18} /><span>{error}</span></div>}

        {config.available && loading && !stats && (
          <div className="admin-loading-grid" role="status"><LoaderCircle className="admin-spin" size={25} /><span>Загружаем статистику…</span></div>
        )}

        {config.available && stats && (
          <>
            <section className="stat-grid" aria-label="Основные показатели">
              <StatCard icon={Eye} label="Всего визитов" value={totals.visits}>
                <span>Сегодня: <strong>{formatNumber(totals.today)}</strong></span>
                <span>За 7 дней: <strong>{formatNumber(totals.last7Days)}</strong></span>
              </StatCard>
              <StatCard icon={Users} label="Уникальные посетители" value={totals.visitors}>
                <span>Случайные анонимные ID</span>
              </StatCard>
              <StatCard icon={UserCheck} label="Вернувшиеся" value={totals.returningVisitors}>
                <span>{returningShare}% от уникальных посетителей</span>
              </StatCard>
              <StatCard icon={Globe2} label="Страны" value={totals.countries}>
                <span>Приблизительно, по IP на сервере</span>
              </StatCard>
            </section>

            <section className="admin-card chart-card">
              <div className="admin-card-header">
                <div><p className="admin-eyebrow">ДИНАМИКА</p><h2>Посещения по дням</h2></div>
                <div className="chart-header-side">
                  <div className="chart-legend" aria-label="Обозначения графика">
                    <span><i className="legend-line visits" />Визиты</span>
                    <span><i className="legend-line visitors" />Посетители</span>
                  </div>
                  <button className="admin-icon-button" type="button" onClick={() => setRefreshKey((value) => value + 1)} disabled={loading} aria-label="Обновить статистику" title="Обновить">
                    <RefreshCw className={loading ? 'admin-spin' : ''} size={18} />
                  </button>
                </div>
              </div>
              <VisitChart data={stats.daily} />
              <p className="chart-footnote">Дни группируются по UTC · Обновлено {formatDateTime(stats.generatedAt)}</p>
            </section>

            <section className="insights-grid">
              <article className="admin-card insight-card">
                <div className="admin-card-header"><div><p className="admin-eyebrow">ТЕХНОЛОГИИ</p><h2>Устройства</h2></div></div>
                <DeviceChart data={stats.devices} />
              </article>
              <article className="admin-card insight-card">
                <div className="admin-card-header"><div><p className="admin-eyebrow">ГЕОГРАФИЯ</p><h2>Страны</h2></div><Globe2 size={20} /></div>
                <BreakdownBars items={stats.countries} getLabel={(item) => item.name} testId="country-chart" />
              </article>
              <article className="admin-card insight-card">
                <div className="admin-card-header"><div><p className="admin-eyebrow">БРАУЗЕРЫ</p><h2>Откуда заходят</h2></div></div>
                <BreakdownBars items={stats.browsers} getLabel={(item) => item.name} testId="browser-chart" />
              </article>
            </section>

            <section className="admin-card journal-card">
              <div className="admin-card-header journal-header">
                <div><p className="admin-eyebrow">ЖУРНАЛ</p><h2>Последние визиты</h2><p>Последние 50 событий; выбор периода фильтрует графики выше.<span className="table-scroll-hint">На телефоне таблицу можно прокручивать вбок →</span></p></div>
                <span className="anonymous-badge"><ShieldCheck size={15} /> Анонимно</span>
              </div>
              <div className="admin-table-scroll">
                <table className="visits-table">
                  <caption className="admin-sr-only">Журнал анонимных посещений</caption>
                  <thead><tr><th>Посетитель</th><th>Дата и время</th><th>Страна</th><th>Устройство</th><th>Браузер / ОС</th><th>Страница</th><th>Тип</th></tr></thead>
                  <tbody>
                    {stats.recentVisits.length ? stats.recentVisits.map((visit) => (
                      <tr key={visit.id} data-testid="visit-row">
                        <td><strong>{visit.visitor}</strong></td>
                        <td><time dateTime={visit.visitedAt || undefined}>{formatDateTime(visit.visitedAt)}</time></td>
                        <td><span className="country-cell">{visit.countryCode && <code>{visit.countryCode}</code>}{visit.country}</span></td>
                        <td><span className="device-cell"><DeviceIcon type={visit.deviceType} />{DEVICE_LABELS[visit.deviceType] || visit.deviceType}</span></td>
                        <td><strong>{visit.browser}</strong><small className="table-subline">{visit.os}</small></td>
                        <td><code className="page-code">{visit.page}</code></td>
                        <td><span className={`visit-type ${visit.isReturning ? 'returning' : ''}`}>{visit.isReturning ? 'Вернулся' : 'Новый'}</span></td>
                      </tr>
                    )) : <tr><td colSpan="7"><div className="journal-empty">Визитов пока нет. Откройте главную страницу в обычном или инкогнито-окне.</div></td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
      <footer className="admin-footer"><ShieldCheck size={15} /><span>Сырые IP и User-Agent не сохраняются · Страна приблизительная · Имена не собираются</span></footer>
    </div>
  );
}
