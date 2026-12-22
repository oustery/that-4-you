import { useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Heart, LoaderCircle, LockKeyhole, ShieldCheck } from 'lucide-react';
import { apiFetch } from './api.js';
import SetupNotice from './SetupNotice.jsx';

const ERROR_MESSAGES = {
  invalid_credentials: 'Неверный пароль. Проверьте значение и попробуйте ещё раз.',
  too_many_attempts: 'Слишком много попыток. Подождите немного и попробуйте снова.',
  admin_not_configured: 'Пароль администратора ещё не настроен на сервере.',
  invalid_origin: 'Запрос отклонён сервером. Обновите страницу и попробуйте снова.',
};

export default function Login({ config, onAuthenticated, initialError = '' }) {
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ password }),
      });
      setPassword('');
      onAuthenticated(data.config);
    } catch (requestError) {
      setError(ERROR_MESSAGES[requestError.code] || 'Не удалось войти. Проверьте соединение и попробуйте снова.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-app admin-login-page">
      <header className="login-brand">
        <span className="admin-brand-mark"><Heart size={20} fill="currentColor" /></span>
        <span>that 4 you <small>analytics</small></span>
      </header>
      <main className="login-layout">
        <section className="login-copy">
          <p className="admin-eyebrow">PRIVATE DASHBOARD</p>
          <h1>Аналитика<br />без лишнего.</h1>
          <p>Посещения, устройства и приблизительная география — в одном спокойном интерфейсе.</p>
          <div className="privacy-note"><ShieldCheck size={20} /><span>Без имён, точного IP и точной геолокации. Посетитель остаётся случайным анонимным ID.</span></div>
        </section>
        <section className="login-card" data-testid="admin-login">
          <div className="login-lock"><LockKeyhole size={24} /></div>
          <p className="admin-eyebrow">Ограниченный доступ</p>
          <h2>Вход для администратора</h2>
          <p className="login-description">Введите пароль, заданный в server-side переменной окружения.</p>
          {config?.adminConfigured ? (
            <form onSubmit={submit} className="login-form">
              <label htmlFor="admin-password">Пароль</label>
              <div className="password-field">
                <input
                  id="admin-password"
                  name="password"
                  type={visible ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  maxLength={256}
                  required
                  autoFocus
                  placeholder="Введите пароль"
                />
                <button type="button" onClick={() => setVisible((value) => !value)} aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}>
                  {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {error && <p className="admin-form-error" role="alert">{error}</p>}
              <button className="admin-primary-button login-submit" type="submit" disabled={loading || !password}>
                {loading ? <LoaderCircle className="admin-spin" size={18} /> : <ArrowRight size={18} />}
                {loading ? 'Проверяем…' : 'Войти в панель'}
              </button>
            </form>
          ) : <SetupNotice config={config} />}
          {config?.demoMode && <p className="local-badge">Локальный режим · данные в памяти</p>}
        </section>
      </main>
      <a className="login-back" href="/"><ArrowLeft size={16} /> Вернуться на сайт</a>
    </div>
  );
}
