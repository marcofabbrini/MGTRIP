import React, { useState, useEffect } from 'react';
import { subscribeToTrips, createTrip, fetchAllTripsElements, deleteTrip } from '../lib/api';
import { Trip, TripElement } from '../types';
import { MapPin, Plus, Calendar, Settings, DollarSign, Filter, Trash2 } from 'lucide-react';
import { logout } from '../lib/firebase';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const COLORS = ['#38bdf8', '#818cf8', '#34d399', '#fbbf24', '#f87171'];
const TYPE_LABELS: Record<string, string> = {
  flight: 'Volo',
  car_rental: 'Auto',
  day_stage: 'Tappa Giornaliera',
  hotel: 'Hotel',
  meal: 'Pasto',
  park: 'Parco/Attrazione',
  note: 'Appunto',
  misc: 'Spese Varie'
};

export function Dashboard({ onSelectTrip }: { onSelectTrip: (trip: Trip) => void }) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [globalElements, setGlobalElements] = useState<TripElement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  
  // Trip Form States
  const [newTitle, setNewTitle] = useState('');
  const [newDest, setNewDest] = useState('');
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [newBudget, setNewBudget] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter States
  const [activeTypeFilter, setActiveTypeFilter] = useState<string>('all');

  // Settings State
  const [showSettings, setShowSettings] = useState(false);
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>(() => (localStorage.getItem('theme') as any) || 'dark');
  const [fontPref, setFontPref] = useState<'sans' | 'serif' | 'mono'>(() => (localStorage.getItem('font') as any) || 'sans');
  const [iconSize, setIconSize] = useState<'sm' | 'md' | 'lg'>(() => (localStorage.getItem('iconSize') as any) || 'md');

  useEffect(() => {
    localStorage.setItem('theme', themeMode);
    document.documentElement.classList.remove('theme-dark', 'theme-light');
    document.documentElement.classList.add(`theme-${themeMode}`);
  }, [themeMode]);

  useEffect(() => {
    localStorage.setItem('font', fontPref);
    document.documentElement.classList.remove('font-sans', 'font-serif', 'font-mono');
    document.documentElement.classList.add(`font-${fontPref}`);
  }, [fontPref]);

  useEffect(() => {
    localStorage.setItem('iconSize', iconSize);
    document.documentElement.classList.remove('icon-size-sm', 'icon-size-md', 'icon-size-lg');
    document.documentElement.classList.add(`icon-size-${iconSize}`);
  }, [iconSize]);

  useEffect(() => {
    let unsubscribe = () => {};
    unsubscribe = subscribeToTrips(async (data) => {
      setTrips(data);
      const allElements = await fetchAllTripsElements(data);
      setGlobalElements(allElements);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setIsSubmitting(true);
    try {
      await createTrip({ 
        title: newTitle, 
        destination: newDest,
        startDate: newStartDate ? new Date(newStartDate).getTime() : null,
        endDate: newEndDate ? new Date(newEndDate).getTime() : null,
        budget: parseFloat(newBudget) || 0,
      });
      setShowAdd(false);
      setNewTitle('');
      setNewDest('');
      setNewStartDate('');
      setNewEndDate('');
      setNewBudget('');
    } catch (err) {
      console.error(err);
      alert('Errore creando viaggio');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredElements = globalElements.filter(el => activeTypeFilter === 'all' || el.type === activeTypeFilter);
  const totalGlobalSpent = filteredElements.reduce((sum, el) => sum + (el.cost || 0), 0);

  const costByType = filteredElements.reduce((acc, el) => {
    if (el.cost) {
      acc[el.type] = (acc[el.type] || 0) + el.cost;
    }
    return acc;
  }, {} as Record<string, number>);
  const chartData = Object.entries(costByType).map(([k, v]) => ({
    name: TYPE_LABELS[k] || k,
    value: v
  }));

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold glow-text mb-1 text-white">I tuoi Viaggi</h1>
          <p className="text-slate-400">Pianifica e monitora il tuo prossimo itinerario</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowAdd(true)}
            className="bg-brand-600 hover:bg-brand-500 text-white px-5 py-2.5 rounded-xl font-medium transition-colors flex items-center gap-2 glow cursor-pointer shrink-0"
          >
            <Plus className="w-5 h-5" /> Nuovo
          </button>
          <button 
            onClick={() => setShowSettings(true)}
            className="p-2.5 bg-slate-800 text-slate-300 rounded-xl hover:bg-slate-700 transition cursor-pointer"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {!loading && globalElements.length > 0 && (
        <div className="mb-12 bg-slate-800/40 p-6 sm:p-8 rounded-3xl border border-slate-700/50 backdrop-blur-sm">
           <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
             <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center glow shrink-0">
                  <DollarSign className="w-6 h-6" />
                </div>
                <div>
                   <p className="text-sm text-slate-400 font-medium tracking-wide uppercase">Spesa Globale Totale</p>
                   <h2 className="text-3xl sm:text-4xl font-display font-bold text-white tracking-tighter">€{totalGlobalSpent.toFixed(2)}</h2>
                </div>
             </div>

             <div className="flex items-center gap-2 bg-slate-900/80 p-1 rounded-xl border border-slate-700 overflow-x-auto">
               <div className="px-3 text-slate-500"><Filter className="w-4 h-4" /></div>
               {['all', 'flight', 'car_rental', 'day_stage', 'expense'].map(t => (
                 <button
                   key={t}
                   onClick={() => setActiveTypeFilter(t)}
                   className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${activeTypeFilter === t ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
                 >
                   {t === 'all' ? 'Tutti' : TYPE_LABELS[t]}
                 </button>
               ))}
             </div>
           </div>

           <div className="h-[200px] w-full">
             {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={2} dataKey="value">
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} itemStyle={{ color: '#f8fafc' }} formatter={(val: number) => [`€${val.toFixed(2)}`, '']} />
                    <Legend verticalAlign="middle" align="right" layout="vertical" iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
             ) : (
                <div className="h-full flex items-center justify-center text-slate-500 text-sm border border-slate-700/50 rounded-2xl border-dashed">
                  Nessuna spesa trovata per i filtri selezionati.
                </div>
             )}
           </div>
        </div>
      )}

      {showSettings && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-md p-6 shadow-2xl relative">
             <h2 className="text-2xl font-display font-bold text-white mb-6">Pannello di Controllo</h2>
             
             <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-3">Tema Applicazione</h3>
                  <div className="flex gap-3">
                     <button 
                       onClick={() => setThemeMode('dark')} 
                       className={`flex-1 py-3 px-4 rounded-xl border text-sm font-medium transition cursor-pointer ${themeMode === 'dark' ? 'bg-brand-600 border-brand-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}
                     >
                       Scuro
                     </button>
                     <button 
                       onClick={() => setThemeMode('light')} 
                       className={`flex-1 py-3 px-4 rounded-xl border text-sm font-medium transition cursor-pointer ${themeMode === 'light' ? 'bg-brand-600 border-brand-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}
                     >
                       Chiaro (Beta)
                     </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-3">Tipografia (Font)</h3>
                  <div className="grid grid-cols-3 gap-3">
                     <button 
                       onClick={() => setFontPref('sans')} 
                       className={`py-3 px-2 rounded-xl border font-sans text-sm font-medium transition cursor-pointer ${fontPref === 'sans' ? 'bg-brand-600 border-brand-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}
                     >
                       Modern
                     </button>
                     <button 
                       onClick={() => setFontPref('serif')} 
                       className={`py-3 px-2 rounded-xl border font-serif text-sm transition cursor-pointer ${fontPref === 'serif' ? 'bg-brand-600 border-brand-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}
                     >
                       Elegante
                     </button>
                     <button 
                       onClick={() => setFontPref('mono')} 
                       className={`py-3 px-2 rounded-xl border font-mono text-sm transition cursor-pointer ${fontPref === 'mono' ? 'bg-brand-600 border-brand-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}
                     >
                       Telematico
                     </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-3">Dimensione Icone</h3>
                  <div className="flex gap-3">
                     <button 
                       onClick={() => setIconSize('sm')} 
                       className={`flex-1 py-3 px-4 rounded-xl border text-sm font-medium transition cursor-pointer ${iconSize === 'sm' ? 'bg-brand-600 border-brand-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}
                     >
                       Piccole
                     </button>
                     <button 
                       onClick={() => setIconSize('md')} 
                       className={`flex-1 py-3 px-4 rounded-xl border text-sm font-medium transition cursor-pointer ${iconSize === 'md' ? 'bg-brand-600 border-brand-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}
                     >
                       Medie
                     </button>
                     <button 
                       onClick={() => setIconSize('lg')} 
                       className={`flex-1 py-3 px-4 rounded-xl border text-sm font-medium transition cursor-pointer ${iconSize === 'lg' ? 'bg-brand-600 border-brand-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}
                     >
                       Grandi
                     </button>
                  </div>
                </div>
             </div>

             <div className="mt-8 pt-6 border-t border-slate-800 flex justify-between items-center">
               <button onClick={logout} className="text-sm text-red-400 hover:text-red-300 transition cursor-pointer font-medium px-4 py-2 hover:bg-red-400/10 rounded-lg">
                 Disconnetti Acc.
               </button>
               <button onClick={() => setShowSettings(false)} className="bg-slate-800 text-white hover:bg-slate-700 transition cursor-pointer font-medium px-6 py-2 rounded-xl">
                 Chiudi
               </button>
             </div>
          </div>
        </div>
      )}

      {showAdd && (
        <form onSubmit={handleAdd} className="bg-slate-800/80 border border-slate-700 p-6 rounded-2xl mb-8 shadow-xl">
          <h2 className="text-xl font-semibold mb-4 text-white">Inizializza nuovo viaggio</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Titolo viaggio *</label>
              <input 
                autoFocus
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-brand-500" 
                value={newTitle} onChange={e => setNewTitle(e.target.value)} required 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Destinazione Principale</label>
              <input 
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-brand-500" 
                value={newDest} onChange={e => setNewDest(e.target.value)} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Data Partenza</label>
              <input type="date"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-brand-500" 
                value={newStartDate} onChange={e => setNewStartDate(e.target.value)} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Data Ritorno</label>
              <input type="date"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-brand-500" 
                value={newEndDate} onChange={e => setNewEndDate(e.target.value)} 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Budget Iniziale Previsto (€)</label>
              <input type="number" min="0" step="10"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-brand-500" 
                value={newBudget} onChange={e => setNewBudget(e.target.value)} 
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 text-slate-400 hover:text-white cursor-pointer">Annulla</button>
            <button disabled={isSubmitting} type="submit" className="bg-brand-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-brand-500 glow cursor-pointer transition">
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
        <div className="text-center py-20 bg-slate-800/30 rounded-3xl border border-slate-800 border-dashed backdrop-blur-sm">
          <MapPin className="w-12 h-12 text-brand-500 mx-auto mb-4 animate-bounce" />
          <h3 className="text-xl font-medium text-slate-200 mb-2">Inizia l'avventura</h3>
          <p className="text-slate-500">Crea il tuo primo viaggio per iniziare ad aggiungere voli, auto a noleggio e tappe.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {trips.map(trip => (
            <div key={trip.id} className="relative group">
              <button 
                onClick={() => onSelectTrip(trip)}
                className="w-full text-left bg-slate-800/80 border border-slate-700 p-6 rounded-2xl hover:bg-slate-800 hover:border-brand-500 transition-all hover:glow overflow-hidden cursor-pointer"
              >
                <h3 className="text-xl font-bold text-white mb-2 group-hover:text-brand-400 transition-colors pr-8">{trip.title}</h3>
                {trip.destination && (
                  <div className="flex items-center gap-2 text-slate-400 mb-2">
                    <MapPin className="w-4 h-4 text-brand-500" /> <span>{trip.destination}</span>
                  </div>
                )}
                {trip.startDate && (
                   <div className="flex items-center gap-2 text-slate-400 mb-2 text-sm">
                      <Calendar className="w-4 h-4 text-brand-400" />
                      <span>{new Date(trip.startDate).toLocaleDateString()}</span>
                      {trip.endDate && <span> - {new Date(trip.endDate).toLocaleDateString()}</span>}
                   </div>
                )}
                <div className="flex justify-between items-center mt-6 pt-4 border-t border-slate-700/50">
                  <span className="text-xs font-mono text-slate-500">
                    BUDGET: {trip.budget ? `€${trip.budget}` : 'Da definire'}
                  </span>
                  <div className="w-8 h-8 rounded-full bg-brand-600/20 text-brand-500 flex items-center justify-center group-hover:bg-brand-500 group-hover:text-white transition-colors">
                    <span className="text-xl leading-none">→</span>
                  </div>
                </div>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm('Vuoi davvero eliminare questo viaggio iteramente?')) {
                    deleteTrip(trip.id).catch(err => alert('Errore: ' + err.message));
                  }
                }}
                className="absolute top-4 right-4 p-2 text-slate-500 hover:text-red-400 bg-slate-900/50 hover:bg-red-400/10 rounded-xl opacity-0 group-hover:opacity-100 transition-all cursor-pointer z-10"
                aria-label="Elimina Viaggio"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
