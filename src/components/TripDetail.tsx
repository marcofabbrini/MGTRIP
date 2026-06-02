import { useState, useEffect } from 'react';
import { subscribeToItems, createTripItem, deleteTripItem } from '../lib/api';
import { exportToGoogleSheets, exportToGoogleCalendar } from '../lib/workspace';
import { Trip, TripItem, ItemType } from '../types';
import { ArrowLeft, Car, Plane, Hotel, Utensils, MapPin, Download, Calendar as CalIcon, Plus, Trash2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

interface TripDetailProps {
  trip: Trip;
  onBack: () => void;
}

const TYPE_ICONS: Record<ItemType, any> = {
  flight: Plane,
  hotel: Hotel,
  car_rental: Car,
  restaurant: Utensils,
  stop: MapPin,
};

const TYPE_LABELS: Record<ItemType, string> = {
  flight: 'Volo',
  hotel: 'Hotel',
  car_rental: 'Noleggio Auto',
  restaurant: 'Ristorante',
  stop: 'Tappa',
};

const COLORS = ['#38bdf8', '#818cf8', '#34d399', '#fbbf24', '#f87171'];

export function TripDetail({ trip, onBack }: TripDetailProps) {
  const [items, setItems] = useState<TripItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [exportingToSheets, setExportingToSheets] = useState(false);
  const [exportingToCal, setExportingToCal] = useState(false);

  // Form State
  const [type, setType] = useState<ItemType>('stop');
  const [title, setTitle] = useState('');
  const [cost, setCost] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const unsub = subscribeToItems(trip.id, (data) => {
      setItems(data);
      setLoading(false);
    });
    return () => unsub();
  }, [trip.id]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;
    try {
      await createTripItem(trip.id, {
        type,
        title,
        cost: cost ? parseFloat(cost) : undefined,
        date: dateStr ? new Date(dateStr).getTime() : undefined,
        address,
        notes
      });
      setShowAdd(false);
      setTitle(''); setCost(''); setDateStr(''); setAddress(''); setNotes('');
    } catch (err) {
      console.error(err);
      alert('Errore aggiunta tappa');
    }
  };

  const handleDel = async (itemId: string) => {
    if (confirm('Eliminare elemento e costi associati?')) {
      try {
        await deleteTripItem(trip.id, itemId);
      } catch(err) {
        console.error(err);
      }
    }
  };

  const onExportSheets = async () => {
    setExportingToSheets(true);
    try {
      const url = await exportToGoogleSheets(trip, items);
      if (confirm('Esportazione completata. Aprire Google Sheets?')) {
        window.open(url, '_blank');
      }
    } catch (err: any) {
      alert('Errore esportazione: ' + err.message);
    } finally {
      setExportingToSheets(false);
    }
  };

  const onExportCal = async () => {
    if (!confirm('Creare gli eventi in Google Calendar delle tappe programmate?')) return;
    setExportingToCal(true);
    try {
      const count = await exportToGoogleCalendar(trip, items);
      alert(`Creati ${count} eventi in Google Calendar.`);
    } catch (err: any) {
      alert('Errore esportazione: ' + err.message);
    } finally {
      setExportingToCal(false);
    }
  };

  const totalBudget = items.reduce((sum, item) => sum + (item.cost || 0), 0);
  
  // Data for chart
  const costByType = items.reduce((acc, item) => {
    if (item.cost) {
      acc[item.type] = (acc[item.type] || 0) + item.cost;
    }
    return acc;
  }, {} as Record<string, number>);

  const chartData = Object.entries(costByType).map(([k, v]) => ({
    name: TYPE_LABELS[k as ItemType],
    value: v
  }));

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      <button onClick={onBack} className="text-brand-400 flex items-center gap-2 mb-6 hover:text-brand-300 transition-colors inline-block cursor-pointer">
        <ArrowLeft className="w-5 h-5" /> Torna ai viaggi
      </button>

      <div className="flex flex-col lg:flex-row justify-between items-start gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-display font-bold glow-text mb-2 text-white">{trip.title}</h1>
          {trip.destination && <p className="text-xl text-slate-400">{trip.destination}</p>}
        </div>
        <div className="flex flex-wrap gap-3">
          <button onClick={onExportSheets} disabled={exportingToSheets} className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-medium transition-colors cursor-pointer">
            <Download className="w-4 h-4" /> {exportingToSheets ? 'Esportando...' : 'Esporta in Sheets'}
          </button>
          <button onClick={onExportCal} disabled={exportingToCal} className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-medium transition-colors cursor-pointer">
            <CalIcon className="w-4 h-4" /> {exportingToCal ? 'Sincronizzando...' : 'Sincronizza Calendar'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Itinerario & Spese</h2>
              <button onClick={() => setShowAdd(!showAdd)} className="bg-brand-600 hover:bg-brand-500 rounded-lg p-2 text-white transition-colors cursor-pointer">
                <Plus className="w-5 h-5" />
              </button>
            </div>

            {showAdd && (
              <form onSubmit={handleAdd} className="bg-slate-900/50 p-4 rounded-xl border border-slate-700 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Tipo</label>
                    <select value={type} onChange={e => setType(e.target.value as ItemType)} className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white">
                      {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Titolo/Descrizione</label>
                    <input autoFocus value={title} onChange={e => setTitle(e.target.value)} required className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white" placeholder="Es. Cena di pesce" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Costo (€)</label>
                    <input type="number" step="0.01" value={cost} onChange={e => setCost(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white" placeholder="Es. 45.50" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Data (opzionale)</label>
                    <input type="datetime-local" value={dateStr} onChange={e => setDateStr(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs text-slate-400 mb-1">Indirizzo / Luogo</label>
                    <input value={address} onChange={e => setAddress(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white" placeholder="Es. Via Roma 1, Milano" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs text-slate-400 mb-1">Note aggiuntive (es. chilometri, codici conferma, etc)</label>
                    <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white" placeholder="Note..."></textarea>
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <button type="submit" className="bg-white text-slate-900 px-4 py-2 rounded-lg font-medium cursor-pointer">Aggiungi</button>
                </div>
              </form>
            )}

            <div className="space-y-4">
              {loading ? (
                <div className="animate-pulse flex space-x-4">
                  <div className="flex-1 space-y-4 py-1">
                    <div className="h-4 bg-slate-700 rounded w-3/4"></div>
                    <div className="h-4 bg-slate-700 rounded"></div>
                  </div>
                </div>
              ) : items.length === 0 ? (
                <p className="text-center text-slate-500 py-6">Nessuna tappa o spesa aggiunta.</p>
              ) : (
                items.map(item => {
                  const Icon = TYPE_ICONS[item.type];
                  return (
                    <div key={item.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-slate-900/50 rounded-xl border border-slate-700/50 hover:bg-slate-800/80 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-slate-800 rounded-xl">
                          <Icon className="w-6 h-6 text-brand-400" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-white text-lg">{item.title}</h4>
                          <div className="text-sm text-slate-400 flex flex-wrap items-center gap-x-4">
                            <span>{TYPE_LABELS[item.type]}</span>
                            {item.date && <span>• {new Date(item.date).toLocaleString()}</span>}
                            {item.address && <span>• {item.address}</span>}
                          </div>
                        </div>
                      </div>
                      <div className="mt-4 sm:mt-0 flex items-center justify-between w-full sm:w-auto gap-6 sm:pl-4">
                        {item.cost ? <div className="text-xl font-bold text-emerald-400">€{item.cost.toFixed(2)}</div> : <div></div>}
                        <button onClick={() => handleDel(item.id)} className="text-slate-500 hover:text-red-400 p-2 transition-colors cursor-pointer" aria-label="Elimina">
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6 glow relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-10">
                <PieChart className="w-24 h-24" />
             </div>
             <h2 className="text-lg font-medium text-slate-300 mb-1">Budget Totale</h2>
             <div className="text-5xl font-display font-bold text-white tracking-tighter">
               €{totalBudget.toFixed(2)}
             </div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6">
             <h3 className="font-medium text-slate-300 mb-6">Spese per Categoria</h3>
             {chartData.length > 0 ? (
               <div className="h-64 w-full">
                 <ResponsiveContainer width="100%" height="100%">
                   <PieChart>
                     <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                       {chartData.map((entry, index) => (
                         <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                       ))}
                     </Pie>
                     <Tooltip 
                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }} 
                        itemStyle={{ color: '#f8fafc' }}
                        formatter={(val: number) => [`€${val.toFixed(2)}`, '']}
                      />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                   </PieChart>
                 </ResponsiveContainer>
               </div>
             ) : (
               <div className="flex items-center justify-center h-48 bg-slate-900/50 rounded-xl text-slate-500 text-sm">
                 Nessuna spesa
               </div>
             )}
          </div>
        </div>
      </div>
    </div>
  );
}
