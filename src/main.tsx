import {StrictMode, useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ParentPortalApp} from './parentPortal/ParentPortalApp.tsx';
import {CoordinatorReviewApp} from './parentPortal/CoordinatorReviewApp.tsx';
import './index.css';

// Laluan berasaskan hash supaya berfungsi pada mana-mana hosting statik:
//   #/ibubapa  -> Portal Ibu Bapa
//   #/semakan  -> Semakan Penyelaras Kokurikulum
function Root() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  if (hash.startsWith('#/ibubapa')) return <ParentPortalApp />;
  if (hash.startsWith('#/semakan')) return <CoordinatorReviewApp />;
  return <App />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
