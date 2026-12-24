import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { store } from './store';
import './style.css';

// Once there's something to keep, ask the browser to clear other things first when space runs short.
// Some agree by themselves and some ask, so not before there's a reason to.
const saved = store.get();
if ('doc' in saved && saved.doc.matters.length) void navigator.storage?.persist?.().catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
