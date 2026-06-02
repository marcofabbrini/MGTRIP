import { useState, useEffect } from 'react';
import { subscribeToTrips, createTrip, getTrips } from '../lib/api';
import { Trip } from '../types';
import { MapPin, Plus, Calendar, Settings } from 'lucide-react';
import { logout } from '../lib/firebase';

export function Dashboard({ onSelectTrip }: { onSelectTrip: (trip: Trip) => void }) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDest, setNewDest] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let unsubscribe = () => {};
    // Setup listener
    unsubscribe = subscribeToTrips((data) => {
      setTrips(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setIsSubmitting(true);
    try {
      await createTrip({ title: newTitle, destination: newDest });
      setShowAdd(false);
      setNewTitle('');
      setNewDest('');
    } catch (err) {
      console.error(err);
      alert('Erroe creando viaggio');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold glow-text mb-1">I tuoi Viaggi</h1>
          <p className="text-slate-400">Pianifica e monitora il tuo prossimo itinerario</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowAdd(true)}
            className="bg-brand-600 hover:bg-brand-500 text-white px-5 py-2.5 rounded-xl font-medium transition-colors flex items-center gap-2 glow"
          >
            <Plus className="w-5 h-5" /> Nuovo Viaggio
          </button>
          <button 
            onClick={() => logout()}
            className="p-2.5 bg-slate-800 text-slate-300 rounded-xl hover:bg-slate-700 transition"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="bg-slate-800/50 border border-slate-700 p-6 rounded-2xl mb-8">
          <h2 className="text-xl font-semibold mb-4">Aggiungi nuovo viaggio</h2>
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-400 mb-1">Titolo viaggio (es. Estate 2026)</label>
              <input 
                autoFocus
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-brand-500" 
                value={newTitle} onChange={e => setNewTitle(e.target.value)} required 
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-400 mb-1">Destinazione Principale</label>
              <input 
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-brand-500" 
                value={newDest} onChange={e => setNewDest(e.target.value)} 
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 text-slate-400 hover:text-white">Annulla</button>
            <button disabled={isSubmitting} type="submit" className="bg-brand-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-brand-500">
              Crea Viaggio
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center p-12">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : trips.length === 0 ? (
        <div className="text-center py-20 bg-slate-800/30 rounded-3xl border border-slate-800 border-dashed">
          <MapPin className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <h3 className="text-xl font-medium text-slate-300 mb-2">Nessun viaggio pianificato</h3>
          <p className="text-slate-500">Crea il tuo primo viaggio per iniziare ad aggiungere tappe e monitorare le spese.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {trips.map(trip => (
            <button 
              key={trip.id} 
              onClick={() => onSelectTrip(trip)}
              className="text-left group bg-slate-800/80 border border-slate-700 p-6 rounded-2xl hover:bg-slate-800 hover:border-brand-500 transition-all hover:glow"
            >
              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-brand-400 transition-colors">{trip.title}</h3>
              {trip.destination && (
                <div className="flex items-center gap-2 text-slate-400 mb-2">
                  <MapPin className="w-4 h-4" /> <span>{trip.destination}</span>
                </div>
              )}
              <div className="flex justify-between items-center mt-6 pt-4 border-t border-slate-700/50">
                <span className="text-xs font-mono text-slate-500">
                  CREATO IL {new Date(trip.createdAt).toLocaleDateString()}
                </span>
                <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center group-hover:bg-brand-500 group-hover:text-white transition-colors">
                  <span className="text-xl leading-none">→</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
