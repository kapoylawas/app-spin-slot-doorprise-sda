import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import PublicRegisterPage from './PublicRegisterPage';
import 'bootstrap/dist/css/bootstrap.min.css';

const isPanitiaDrawRoute = () => {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const mode = (params.get('mode') || '').toLowerCase();

  if (
    path === '/undian' ||
    path === '/spin' ||
    path === '/draw' ||
    path === '/panitia' ||
    path === '/display' ||
    path === '/controller' ||
    path === '/mc'
  ) {
    return true;
  }

  if (
    mode === 'display' ||
    mode === 'controller' ||
    mode === 'mc' ||
    mode === 'spin' ||
    mode === 'undian' ||
    mode === 'panitia'
  ) {
    return true;
  }

  if (
    hash === '#spin' ||
    hash === '#mc' ||
    hash === '#controller' ||
    hash === '#display' ||
    hash === '#undian'
  ) {
    return true;
  }

  return params.has('pin');
};

const RootRouter = () => {
  const [isPanitia, setIsPanitia] = useState(isPanitiaDrawRoute);

  useEffect(() => {
    const syncRoute = () => setIsPanitia(isPanitiaDrawRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  return isPanitia ? <App /> : <PublicRegisterPage />;
};

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RootRouter />
  </React.StrictMode>
);
