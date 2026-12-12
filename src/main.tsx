import {StrictMode, useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {CoordinatorReviewApp} from './parentPortal/CoordinatorReviewApp.tsx';
import {TeacherGate} from './parentPortal/TeacherGate.tsx';
import './index.css';

// Laluan berasaskan hash supaya berfungsi pada mana-mana hosting statik:
//   (utama)   -> App guru (perlu kod guru jika Script Property GURU_KOD ditetapkan)
//   #/semakan -> Semakan Penyelaras Kokurikulum
// Portal ibu bapa ialah laman berasingan: repo kokurikulum-sekolah-tinta-ibubapa.
function Root() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  if (hash.startsWith('#/semakan')) return <CoordinatorReviewApp />;
  return (
    <TeacherGate>
      <App />
    </TeacherGate>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
