import { StrictMode, useCallback, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AppProvider } from '@/lib/store';
import Toaster, { type ToastItem } from '@/components/Toaster';
import UpdatePrompt from '@/components/UpdatePrompt';
import './styles/globals.css';

function Root() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const n = useRef(0);
  const toast = useCallback((msg: string, kind: 'ok' | 'error' = 'ok') => {
    const id = ++n.current;
    setToasts((t) => [...t.slice(-2), { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <>
      <AppProvider onToast={toast}>
        <App />
      </AppProvider>
      <Toaster items={toasts} />
      <UpdatePrompt />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
