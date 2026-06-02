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

  useEffect(() => {
    const unsub = initAuth(
      (user, token) => {
        setNeedsAuth(false);
        setInitializing(false);
      },
      () => {
        setNeedsAuth(true);
        setInitializing(false);
      }
    );
    return () => unsub();
  }, []);

  if (initializing) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (needsAuth) {
    return <Login onSuccess={() => setNeedsAuth(false)} />;
  }

  return (
    <div className="min-h-screen bg-[#0f172a]">
      {selectedTrip ? (
        <TripDetail trip={selectedTrip} onBack={() => setSelectedTrip(null)} />
      ) : (
        <Dashboard onSelectTrip={setSelectedTrip} />
      )}
    </div>
  );
}
