import { useState, useEffect } from 'react';
import { initAuth, getAccessToken } from './lib/firebase';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';
import { TripDetail } from './components/TripDetail';
import { Trip } from './types';

export default function App() {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [initializing, setInitializing] = useState(true);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [debugLog, setDebugLog] = useState<string>("Inizializzazione...");

  useEffect(() => {
    const t = localStorage.getItem('theme') || 'dark';
    const f = localStorage.getItem('font') || 'sans';
    document.documentElement.classList.add(`theme-${t}`);
    document.documentElement.classList.add(`font-${f}`);
  }, []);

  useEffect(() => {
    let timeout: any;
    try {
      setDebugLog("Chiamata a initAuth in corso...");
      const unsub = initAuth(
        (user, token) => {
          clearTimeout(timeout);
          setDebugLog("Auth success");
          setNeedsAuth(false);
          setInitializing(false);
        },
        () => {
          clearTimeout(timeout);
          setDebugLog("Auth failure (necessario login)");
          setNeedsAuth(true);
          setInitializing(false);
        }
      );
      setDebugLog("initAuth completata, in attesa callback Firebase...");
      
      timeout = setTimeout(() => {
        setDebugLog("Firebase Auth non risponde. Se stai usando l'anteprima, IndexedDB potrebbe essere bloccato (es. cookie/dati di terze parti disabilitati). Prova ad aprire l'app in un'altra scheda.");
      }, 5000);
      
      return () => {
        unsub();
        clearTimeout(timeout);
      };
    } catch (e: any) {
      setDebugLog("Errore useEffect: " + e.message);
      setInitializing(false);
    }
  }, []);

  if (initializing) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
        <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <div className="text-white text-xs bg-slate-800 p-2 rounded shadow max-w-sm overflow-auto">
          {debugLog}
        </div>
      </div>
    );
  }

  if (needsAuth) {
    return <Login onSuccess={() => setNeedsAuth(false)} />;
  }

  return (
    <div className="min-h-screen bg-transparent">
      {selectedTrip ? (
        <TripDetail trip={selectedTrip} onBack={() => setSelectedTrip(null)} />
      ) : (
        <Dashboard onSelectTrip={setSelectedTrip} />
      )}
    </div>
  );
}
