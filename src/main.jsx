import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import PublicRegisterPage from './PublicRegisterPage';
import 'bootstrap/dist/css/bootstrap.min.css';

const isPublicRegisterRoute = () => {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const mode = new URLSearchParams(window.location.search).get('mode');
  return (
    path === '/register' ||
    path === '/daftar' ||
    hash === '#register' ||
    hash === '#daftar' ||
    mode === 'register' ||
    mode === 'daftar'
  );
};

const RootRouter = () => {
  const [isRegister, setIsRegister] = useState(isPublicRegisterRoute);

  useEffect(() => {
    const syncRoute = () => setIsRegister(isPublicRegisterRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  return isRegister ? <PublicRegisterPage /> : <App />;
};

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RootRouter />
  </React.StrictMode>
);
