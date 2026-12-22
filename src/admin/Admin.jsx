import { useCallback, useEffect, useState } from 'react';
import { Heart, LoaderCircle, RefreshCw } from 'lucide-react';
import { apiFetch } from './api.js';
import Dashboard from './Dashboard.jsx';
import Login from './Login.jsx';
import './admin.css';

export default function Admin() {
  const [state, setState] = useState({ loading: true, authenticated: false, config: null });
  const [fatalError, setFatalError] = useState('');
  const [authMessage, setAuthMessage] = useState('');

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Аналитика · That 4 You';
    return () => { document.title = previousTitle; };
  }, []);

  const checkSession = useCallback(async () => {
    setState((current) => ({ ...current, loading: true }));
    setFatalError('');
    try {
      const data = await apiFetch('/api/admin/session');
      setState({ loading: false, authenticated: data.authenticated, config: data.config });
    } catch {
      setState((current) => ({ ...current, loading: false }));
      setFatalError('Не удалось связаться с сервером аналитики.');
    }
  }, []);

  useEffect(() => { checkSession(); }, [checkSession]);

  const handleExpired = useCallback(() => {
    setAuthMessage('Сессия истекла. Войдите снова.');
    setState((current) => ({ ...current, authenticated: false }));
  }, []);

  if (state.loading) {
    return <div className="admin-app admin-center" role="status"><LoaderCircle className="admin-spin" size={28} /><span>Открываем панель…</span></div>;
  }

  if (fatalError) {
    return (
      <div className="admin-app admin-center">
        <Heart size={28} />
        <h1>Панель временно недоступна</h1>
        <p>{fatalError}</p>
        <button className="admin-primary-button" onClick={checkSession}><RefreshCw size={17} /> Повторить</button>
      </div>
    );
  }

  if (state.authenticated) {
    return (
      <Dashboard
        config={state.config}
        onExpired={handleExpired}
        onLogout={() => {
          setAuthMessage('');
          setState((current) => ({ ...current, authenticated: false }));
        }}
      />
    );
  }

  return <Login config={state.config} initialError={authMessage} onAuthenticated={(config) => {
    setAuthMessage('');
    setState({ loading: false, authenticated: true, config });
  }} />;
}
