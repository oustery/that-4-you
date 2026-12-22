import { AlertCircle, Database, KeyRound } from 'lucide-react';

export default function SetupNotice({ config }) {
  const needsStorage = !config?.available;
  const needsPassword = !config?.adminConfigured;
  return (
    <div className="setup-notice" data-testid="setup-notice">
      <div className="setup-notice-title"><AlertCircle size={20} /><h2>Требуется настройка</h2></div>
      <p>Панель не открыта публично. Добавьте переменные в Vercel → Settings → Environment Variables и заново задеплойте проект.</p>
      <ul className="setup-list">
        {needsPassword && <li><KeyRound size={17} /><span>Задайте <code>ADMIN_PASSWORD</code>. Опционально добавьте длинный случайный <code>ADMIN_SESSION_SECRET</code>.</span></li>}
        {needsStorage && <li><Database size={17} /><span>Задайте <code>SUPABASE_URL</code> и <code>SUPABASE_SERVICE_ROLE_KEY</code> (или <code>SUPABASE_SECRET_KEY</code>). Используйте только server-side key, не anon key.</span></li>}
      </ul>
      {needsStorage && <p className="setup-migration">Сначала выполните SQL из <code>supabase/migrations/20261218000000_analytics.sql</code> в Supabase SQL Editor.</p>}
      {config?.demoMode && <p className="setup-migration">Сейчас включён локальный memory-режим: данные исчезнут после перезапуска. Для production выберите Supabase.</p>}
    </div>
  );
}
