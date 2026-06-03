import React, { useState, useEffect, useRef } from 'react';
import { subscribeToElements, createElement, deleteElement, subscribeToTravelers, createTraveler, deleteTraveler, updateElement, updateTraveler } from '../lib/api';
import { Trip, TripElement, ElementType, Traveler } from '../types';
import { ArrowLeft, Car, Plane, Hotel, Utensils, MapPin, Download, Calendar as CalIcon, Plus, Trash2, Upload, Users, Info, Settings, Paperclip, Ticket, ShoppingCart, CreditCard } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

interface TripDetailProps {
  trip: Trip;
  onBack: () => void;
}

const TYPE_ICONS: Record<ElementType, any> = {
  flight: Plane,
  car_rental: Car,
  day_stage: MapPin,
  hotel: Hotel,
  note: Info,
  meal: Utensils,
  park: Ticket,
  misc: ShoppingCart
};

const TYPE_LABELS: Record<ElementType, string> = {
  flight: 'Volo',
  car_rental: 'Auto',
  day_stage: 'Tappa Giornaliera',
  hotel: 'Hotel',
  note: 'Nota/Appunto',
  meal: 'Pasto',
  park: 'Parco/Attrazione',
  misc: 'Varie'
};

const COLORS = ['#38bdf8', '#818cf8', '#34d399', '#fbbf24', '#f87171'];

export function TripDetail({ trip, onBack }: TripDetailProps) {
  const [elements, setElements] = useState<TripElement[]>([]);
  const [travelers, setTravelers] = useState<Traveler[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modals / Forms
  const [showAddElement, setShowAddElement] = useState(false);
  const [editingElementId, setEditingElementId] = useState<string | null>(null);
  const [showAddTraveler, setShowAddTraveler] = useState(false);
  const [isExtractingAI, setIsExtractingAI] = useState(false);

  // Element Form State
  const [type, setType] = useState<ElementType>('day_stage');
  const [title, setTitle] = useState('');
  const [cost, setCost] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [file, setFile] = useState<File | null>(null);

  // Day Stage detailed fields & All other complex fields
  const [dsData, setDsData] = useState({
    departureLocation: '', departureTimeStage: '', arrivalLocation: '', arrivalTimeStage: '',
    distanceKm: '', overnightCity: '', hotelName: '', hotelCost: '', hotelBooked: false,
    mealsSuggested: '', lunchCost: '', dinnerCost: '', attractionsCost: '', miscCost: '', image: '', notes: '',
    // Flight
    flightReturnDate: '', airline: '', checkInTimeFlight: '', gate: '', boardingPassImage: '', flightNumber: '',
    // Rental
    rentalEndDate: '', rentalInclusions: [] as string[]
  });

  // Traveler Form State
  const [travName, setTravName] = useState('');
  const [travAvatar, setTravAvatar] = useState('');
  const [travDetails, setTravDetails] = useState('');

  // Image Upload helper
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, callback: (base64: string) => void) => {
     if (e.target.files && e.target.files.length > 0) {
        const reader = new FileReader();
        reader.onloadend = () => callback(reader.result as string);
        reader.readAsDataURL(e.target.files[0]);
     }
  };

  useEffect(() => {
    let unsubs: any[] = [];
    unsubs.push(subscribeToElements(trip.id, (data) => {
      setElements(data);
      setLoading(false);
    }));
    unsubs.push(subscribeToTravelers(trip.id, (data) => setTravelers(data)));
    return () => unsubs.forEach(u => u());
  }, [trip.id]);

  const resetForm = () => {
      setShowAddElement(false);
      setEditingElementId(null);
      setTitle(''); setCost(''); setDateStr(''); setFile(null);
      setDsData({
        departureLocation: '', departureTimeStage: '', arrivalLocation: '', arrivalTimeStage: '',
        distanceKm: '', overnightCity: '', hotelName: '', hotelCost: '', hotelBooked: false,
        mealsSuggested: '', lunchCost: '', dinnerCost: '', attractionsCost: '', miscCost: '', image: '', notes: '',
        flightReturnDate: '', airline: '', checkInTimeFlight: '', gate: '', boardingPassImage: '', flightNumber: '',
        rentalEndDate: '', rentalInclusions: []
      });
  };

  const handleEditClick = (el: TripElement) => {
     setType(el.type);
     setTitle(el.title);
     setCost(el.cost?.toString() || '0');
     
     const dateStrVal = el.date ? new Date(el.date - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
     setDateStr(dateStrVal);

     setDsData({
        departureLocation: el.departureLocation || '',
        departureTimeStage: el.departureTimeStage || (el.type==='hotel'?el.checkInTime:el.type==='park'?el.timeStage:'') || '',
        arrivalLocation: el.arrivalLocation || '',
        arrivalTimeStage: el.arrivalTimeStage || (el.type==='hotel'?el.checkOutTime:'') || '',
        distanceKm: el.distanceKm?.toString() || '',
        overnightCity: '', hotelName: '', hotelCost: '', 
        hotelBooked: !!el.booked,
        mealsSuggested: '', lunchCost: '', dinnerCost: '', attractionsCost: '', miscCost: '',
        image: el.image || '',
        notes: el.notes || '',
        flightReturnDate: el.flightReturnDate ? new Date(el.flightReturnDate - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '',
        airline: el.airline || '', checkInTimeFlight: el.checkInTimeFlight || '', 
        gate: el.gate || '', boardingPassImage: el.boardingPassImage || '', flightNumber: el.flightNumber || '',
        rentalEndDate: el.rentalEndDate ? new Date(el.rentalEndDate - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '',
        rentalInclusions: el.rentalInclusions || []
     });

     setEditingElementId(el.id);
     setShowAddElement(true);
     
     // Scroll to top to see form
     window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAIFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selected = e.target.files[0];
      setFile(selected);
      
      // Auto-extract if it's flight or car_rental
      if (type === 'flight' || type === 'car_rental') {
        setIsExtractingAI(true);
        try {
          const formData = new FormData();
          formData.append('file', selected);
          formData.append('type', type);

          const res = await fetch('/api/extract', {
            method: 'POST',
            body: formData
          });
          const data = await res.json();
          if (res.ok) {
            // Apply extracted info to form title/cost etc if possible, or just build the element details
            // The prompt asks for JSON back. Let's create the element directly with the AI data!
            await createElement(trip.id, {
              type,
              title: data.airline ? `Volo ${data.airline} ${data.flightNumber || ''}` :
                     data.carType ? `Noleggio ${data.carType}` : 'Elemento importato',
              cost: 0,
              date: data.departureTime || data.pickupTime || null,
              flightNumber: data.flightNumber,
              departureTime: data.departureTime,
              arrivalTime: data.arrivalTime,
              airline: data.airline,
              flightDetailsAI: data.flightDetailsAI,
              carType: data.carType,
              pickupLocation: data.pickupLocation,
              dropoffLocation: data.dropoffLocation,
              pickupTime: data.pickupTime,
              dropoffTime: data.dropoffTime,
              rentalClausesAI: data.rentalClausesAI,
              notes: 'Estratto in automatico tramite IA'
            });
            setShowAddElement(false);
            setFile(null);
            alert('Importazione completata con successo!');
          } else {
            alert('Errore IA: ' + data.error);
          }
        } catch(err) {
           console.error(err);
           alert('Si è verificato un errore durante l\'estrazione IA.');
        } finally {
          setIsExtractingAI(false);
        }
      }
    }
  };

  const handleAddElement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;
    try {
      let finalCost = parseFloat(cost) || 0;
      let extraPayload: any = {};
      
      // Auto AI extraction for Maps link based on title
      if (['hotel', 'meal', 'park'].includes(type)) {
         try {
           setIsExtractingAI(true);
           const res = await fetch('/api/maps-link', {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify({ title, context: trip.destination })
           });
           const aiData = await res.json();
           if (aiData.mapsLinkAI) extraPayload.mapsLinkAI = aiData.mapsLinkAI;
         } catch(err) { console.error('Maps error', err); }
         finally { setIsExtractingAI(false); }
      }
      
      if (type === 'day_stage') {
        extraPayload = {
          ...extraPayload,
          departureLocation: dsData.departureLocation,
          departureTimeStage: dsData.departureTimeStage,
          arrivalLocation: dsData.arrivalLocation,
          arrivalTimeStage: dsData.arrivalTimeStage,
          distanceKm: parseFloat(dsData.distanceKm) || 0,
          image: dsData.image
        };
      } else if (type === 'hotel') {
        extraPayload = {
          ...extraPayload,
          checkInTime: dsData.departureTimeStage,  // using forms fields efficiently
          checkOutTime: dsData.arrivalTimeStage,
          booked: dsData.hotelBooked
        };
      } else if (type === 'meal') {
        extraPayload = { ...extraPayload, booked: dsData.hotelBooked };
      } else if (type === 'park') {
        extraPayload = { ...extraPayload, timeStage: dsData.departureTimeStage, booked: dsData.hotelBooked };
      } else if (type === 'note') {
        extraPayload = { ...extraPayload, notes: dsData.notes }; // actually using dsData for notes
      } else if (type === 'misc') {
        extraPayload = { ...extraPayload, notes: dsData.notes };
      } else if (type === 'flight') {
        extraPayload = { ...extraPayload, 
           flightReturnDate: dsData.flightReturnDate ? new Date(dsData.flightReturnDate).getTime() : null,
           airline: dsData.airline, checkInTimeFlight: dsData.checkInTimeFlight,
           gate: dsData.gate, boardingPassImage: dsData.boardingPassImage, flightNumber: dsData.flightNumber
        };
      } else if (type === 'car_rental') {
        extraPayload = { ...extraPayload,
           rentalEndDate: dsData.rentalEndDate ? new Date(dsData.rentalEndDate).getTime() : null,
           rentalInclusions: dsData.rentalInclusions
        };
      }

      if (editingElementId) {
         await updateElement(trip.id, editingElementId, {
            type,
            title,
            cost: finalCost,
            date: dateStr ? new Date(dateStr).getTime() : null,
            ...extraPayload
         });
      } else {
         await createElement(trip.id, {
           type,
           title,
           cost: finalCost,
           date: dateStr ? new Date(dateStr).getTime() : null,
           ...extraPayload
         });
      }

      resetForm();
    } catch (err) {
      console.error(err);
      alert('Errore salvataggio elemento');
    }
  };

  const [editingTravelerId, setEditingTravelerId] = useState<string | null>(null);

  const resetTravelerForm = () => {
    setShowAddTraveler(false);
    setEditingTravelerId(null);
    setTravName('');
    setTravAvatar('');
    setTravDetails('');
  };

  const handleEditTravelerClick = (t: Traveler) => {
    setTravName(t.name);
    setTravDetails(t.details || '');
    setTravAvatar(t.avatarBase64 || '');
    setEditingTravelerId(t.id);
    setShowAddTraveler(true);
  };

  const handleAddTraveler = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!travName) return;
    try {
      if (editingTravelerId) {
        await updateTraveler(trip.id, editingTravelerId, {
          name: travName,
          details: travDetails,
          avatarBase64: travAvatar
        });
      } else {
        await createTraveler(trip.id, {
          name: travName,
          details: travDetails,
          avatarBase64: travAvatar
        });
      }
      resetTravelerForm();
    } catch (err) {
      console.error(err);
    }
  };

  const totalSpent = elements.reduce((sum, el) => sum + (el.cost || 0), 0);
  const remaining = trip.budget - totalSpent;
  const isOverBudget = remaining < 0;

  const costByType = elements.reduce((acc, el) => {
    if (el.cost) {
      acc[el.type] = (acc[el.type] || 0) + el.cost;
    }
    return acc;
  }, {} as Record<string, number>);

  const chartData = Object.entries(costByType).map(([k, v]) => ({
    name: TYPE_LABELS[k as ElementType],
    value: v
  }));

  type GroupedElementsType = {dayStage: TripElement | null, mainElements: TripElement[], nestedElements: TripElement[]};
  const groupedDates = elements.reduce((acc, el) => {
    const ts = el.date || el.departureTime || el.pickupTime;
    const dk = ts ? new Date(ts).toLocaleDateString() : 'Non Programmati';
    if(!acc[dk]) acc[dk] = { dayStage: null, mainElements: [], nestedElements: [] };
    
    if (el.type === 'flight' || el.type === 'car_rental') {
      acc[dk].mainElements.push(el);
    } else if(el.type === 'day_stage' && !acc[dk].dayStage) {
      acc[dk].dayStage = el;
    } else if (el.type === 'day_stage') {
      acc[dk].mainElements.push(el);
    } else {
      acc[dk].nestedElements.push(el);
    }
    return acc;
  }, {} as Record<string, GroupedElementsType>);

  const sortedGroups = (Object.entries(groupedDates) as [string, GroupedElementsType][]).sort(([aK, aV], [bK, bV]) => {
     if(aK === 'Non Programmati') return 1;
     if(bK === 'Non Programmati') return -1;
     const tA = aV.dayStage?.date || aV.mainElements[0]?.date || aV.nestedElements[0]?.date || 0;
     const tB = bV.dayStage?.date || bV.mainElements[0]?.date || bV.nestedElements[0]?.date || 0;
     return tA - tB;
  });

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <button onClick={onBack} className="text-brand-400 flex items-center gap-2 mb-6 hover:text-brand-300 transition-colors cursor-pointer font-medium">
        <ArrowLeft className="w-5 h-5" /> Torna a tutti i viaggi
      </button>

      <div className="flex flex-col lg:flex-row justify-between items-start gap-4 mb-8 bg-slate-800/50 p-6 rounded-3xl border border-slate-700/50 backdrop-blur-md relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-4xl sm:text-5xl font-display font-bold glow-text mb-2 text-white">{trip.title}</h1>
          <div className="flex flex-wrap items-center gap-4 text-slate-400 font-medium">
            {trip.destination && <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-brand-500" /> {trip.destination}</span>}
            {trip.startDate && <span className="flex items-center gap-1.5"><CalIcon className="w-4 h-4 text-brand-400" /> {new Date(trip.startDate).toLocaleDateString()}</span>}
            <span className="flex items-center gap-1.5"><Users className="w-4 h-4" /> {travelers.length} Persone</span>
          </div>
        </div>
        <div className="relative z-10 flex items-center gap-8 bg-slate-900/80 px-6 py-4 rounded-2xl border border-slate-700">
           <div>
              <p className="text-xs text-slate-400 mb-1 uppercase tracking-wider">Budget Iniziale</p>
              <p className="text-xl font-bold font-mono">€{trip.budget.toFixed(2)}</p>
           </div>
           <div className="w-px h-10 bg-slate-700"></div>
           <div>
              <p className="text-xs text-slate-400 mb-1 uppercase tracking-wider">Spesa Attuale</p>
              <p className="text-xl font-bold font-mono text-white glow">€{totalSpent.toFixed(2)}</p>
           </div>
           <div className="w-px h-10 bg-slate-700"></div>
           <div>
              <p className="text-xs text-slate-400 mb-1 uppercase tracking-wider">Rimangono</p>
              <p className={`text-xl font-bold font-mono ${isOverBudget ? 'text-red-400' : 'text-emerald-400'}`}>€{remaining.toFixed(2)}</p>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        
        {/* Main Content Pane */}
        <div className="xl:col-span-3 space-y-6">
          <div className="flex items-center justify-between">
             <h2 className="text-2xl font-bold font-display text-white">Roadmap & Tappe</h2>
             <button onClick={() => setShowAddElement(true)} className="bg-brand-600 hover:bg-brand-500 rounded-xl px-4 py-2 text-white font-medium flex items-center gap-2 glow cursor-pointer transition-transform hover:scale-105">
                <Plus className="w-5 h-5" /> Aggiungi Elemento
             </button>
          </div>

          {showAddElement && (
            <div className="bg-slate-800 border border-brand-500/50 p-6 rounded-2xl relative overflow-hidden shadow-2xl block">
              <h3 className="text-lg font-semibold text-white mb-4">Nuovo Elemento</h3>
              <form onSubmit={handleAddElement}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs text-slate-400 mb-3">Tipologia di elemento da aggiungere</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                       {(Object.entries(TYPE_LABELS) as [ElementType, string][]).map(([k, v]) => {
                         const Icon = TYPE_ICONS[k];
                         return (
                           <button type="button" key={k} onClick={() => setType(k)} className={`p-4 rounded-xl flex flex-col items-center justify-center gap-2 transition-all border ${type === k ? 'bg-brand-600 border-brand-500 text-white shadow-lg shadow-brand-500/20' : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-700 hover:text-white cursor-pointer'}`}>
                              <Icon className="w-6 h-6" />
                              <span className="text-xs font-medium text-center">{v}</span>
                           </button>
                         )
                       })}
                    </div>
                  </div>

                  {/* AI Upload Section for Flights and Cars */}
                  {(type === 'flight' || type === 'car_rental') && (
                     <div className="md:col-span-2 bg-gradient-to-r from-indigo-900/50 to-brand-900/50 p-6 rounded-xl border border-brand-500/30 flex flex-col items-center justify-center text-center border-dashed">
                        {isExtractingAI ? (
                           <div className="flex flex-col items-center gap-3">
                             <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
                             <p className="text-brand-300 font-medium animate-pulse">L'Intelligenza Artificiale sta estraendo i dati dal documento...</p>
                           </div>
                        ) : (
                           <>
                             <Paperclip className="w-8 h-8 text-brand-400 mb-2" />
                             <h4 className="text-lg font-semibold text-white mb-1">Upload Intelligente (Consigliato)</h4>
                             <p className="text-slate-300 text-sm mb-4">Carica il biglietto PDF o l'immagine di prenotazione. L'IA estrarrà orari, date e dettagli in automatico.</p>
                             <label className="bg-brand-600 hover:bg-brand-500 px-6 py-2.5 rounded-xl text-white font-medium cursor-pointer transition">
                                Scegli File (PDF/Image)
                                <input type="file" className="hidden" accept="application/pdf,image/*" onChange={handleAIFileUpload} />
                             </label>
                           </>
                        )}
                     </div>
                  )}

                  <div className="md:col-span-2 flex items-center gap-4 text-slate-500 mt-2 mb-2">
                    <div className="flex-1 h-px bg-slate-700"></div>
                    <span className="text-xs uppercase tracking-widest font-mono">Oppure inserisci manualmente</span>
                    <div className="flex-1 h-px bg-slate-700"></div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs text-slate-400 mb-1">
                      {type === 'hotel' ? 'Nome Hotel/Struttura' : type === 'meal' ? 'Nome Locale' : type === 'park' ? 'Nome Parco/Attrazione' : type === 'misc' ? 'Tipo di spesa' : type === 'note' ? 'Oggetto / Titolo' : 'Titolo Elemento'}
                    </label>
                    <input disabled={isExtractingAI} value={title} onChange={e => setTitle(e.target.value)} required className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                  </div>
                  
                  {type !== 'note' && type !== 'day_stage' && (
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Costo Previsto/Sostenuto (€)</label>
                      <input disabled={isExtractingAI} type="number" step="0.01" value={cost} onChange={e => setCost(e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      {type === 'hotel' ? 'Data e Orario Check-in' : type === 'day_stage' ? 'Giorno della Tappa' : 'Data / Orario'}
                    </label>
                    <input disabled={isExtractingAI} type={type === 'day_stage' ? 'date' : 'datetime-local'} required value={dateStr} onChange={e => setDateStr(e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                  </div>

                  {type === 'hotel' && (
                    <>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Data e Orario Check-out</label>
                        <input type="datetime-local" value={dsData.arrivalTimeStage} onChange={e => setDsData({...dsData, arrivalTimeStage: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                      </div>
                      <div className="flex items-center">
                        <label className="flex items-center gap-2 text-sm text-white cursor-pointer bg-slate-900 p-2.5 rounded-lg border border-slate-700 w-full">
                           <input type="checkbox" checked={dsData.hotelBooked} onChange={e => setDsData({...dsData, hotelBooked: e.target.checked})} className="rounded text-brand-500 w-4 h-4 cursor-pointer" />
                           Prenotato?
                        </label>
                      </div>
                    </>
                  )}

                  {(type === 'meal' || type === 'park') && (
                    <div className="flex items-center">
                       <label className="flex items-center gap-2 text-sm text-white cursor-pointer bg-slate-900 p-2.5 rounded-lg border border-slate-700 w-full">
                         <input type="checkbox" checked={dsData.hotelBooked} onChange={e => setDsData({...dsData, hotelBooked: e.target.checked})} className="rounded text-brand-500 w-4 h-4 cursor-pointer" />
                         Prenotato?
                       </label>
                    </div>
                  )}

                  {type === 'park' && (
                    <div>
                        <label className="block text-xs text-slate-400 mb-1">Orario Visita/Attrazione</label>
                        <input type="time" value={dsData.departureTimeStage} onChange={e => setDsData({...dsData, departureTimeStage: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                    </div>
                  )}

                  {(type === 'note' || type === 'misc') && (
                    <div className="md:col-span-2">
                        <label className="block text-xs text-slate-400 mb-1">Note e Dettagli</label>
                        <textarea value={dsData.notes || ''} onChange={e => setDsData({...dsData, notes: e.target.value})} rows={3} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                    </div>
                  )}

                  {type === 'day_stage' && (
                    <>
                      <div>
                          <label className="block text-xs text-slate-400 mb-1">Distanza stimata viaggio (km)</label>
                          <input type="number" value={dsData.distanceKm} onChange={e => setDsData({...dsData, distanceKm: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                      </div>
                      
                      <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-700/50 pt-4 mt-2">
                        <div>
                          <label className="block text-xs text-slate-400 mb-1">Città/Luogo di Partenza</label>
                          <input value={dsData.departureLocation} onChange={e => setDsData({...dsData, departureLocation: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-400 mb-1">Orario Partenza</label>
                          <input type="time" value={dsData.departureTimeStage} onChange={e => setDsData({...dsData, departureTimeStage: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-400 mb-1">Città/Luogo di Arrivo</label>
                          <input value={dsData.arrivalLocation} onChange={e => setDsData({...dsData, arrivalLocation: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-400 mb-1">Orario Arrivo (Stimato)</label>
                          <input type="time" value={dsData.arrivalTimeStage} onChange={e => setDsData({...dsData, arrivalTimeStage: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-xs text-slate-400 mb-2">Immagine di Sfondo (Upload Locale)</label>
                          <div className="flex items-center gap-4">
                             <label className="bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg text-white font-medium cursor-pointer transition">
                                Carica Immagine
                                <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, (base64) => setDsData({...dsData, image: base64}))} />
                             </label>
                             {dsData.image && <div className="h-10 w-10 relative overflow-hidden rounded"><img src={dsData.image} alt="preview" className="object-cover w-full h-full" /></div>}
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {type === 'flight' && (
                    <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-700/50 pt-4 mt-2">
                       <div>
                         <label className="block text-xs text-slate-400 mb-1">Data / Orario Ritorno</label>
                         <input type="datetime-local" value={dsData.flightReturnDate} onChange={e => setDsData({...dsData, flightReturnDate: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                       </div>
                       <div>
                         <label className="block text-xs text-slate-400 mb-1">Compagnia Aerea</label>
                         <select value={dsData.airline} onChange={e => setDsData({...dsData, airline: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white">
                            <option value="">Seleziona...</option>
                            <option value="Ryanair">Ryanair</option>
                            <option value="EasyJet">EasyJet</option>
                            <option value="Emirates">Emirates</option>
                            <option value="ITA Airways">ITA Airways</option>
                            <option value="Lufthansa">Lufthansa</option>
                            <option value="Wizz Air">Wizz Air</option>
                            <option value="Air France">Air France</option>
                            <option value="KLM">KLM</option>
                            <option value="British Airways">British Airways</option>
                            <option value="Delta">Delta</option>
                         </select>
                       </div>
                       <div>
                         <label className="block text-xs text-slate-400 mb-1">Numero di Volo</label>
                         <input value={dsData.flightNumber} onChange={e => setDsData({...dsData, flightNumber: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                       </div>
                       <div className="grid grid-cols-2 gap-2">
                         <div>
                           <label className="block text-xs text-slate-400 mb-1">Orario Check-in</label>
                           <input type="time" value={dsData.checkInTimeFlight} onChange={e => setDsData({...dsData, checkInTimeFlight: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                         </div>
                         <div>
                           <label className="block text-xs text-slate-400 mb-1">Gate Selezionato</label>
                           <input value={dsData.gate} onChange={e => setDsData({...dsData, gate: e.target.value})} placeholder="es. A12" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                         </div>
                       </div>
                       <div className="md:col-span-2">
                         <label className="block text-xs text-slate-400 mb-2">Carta d'Imbarco (Scannerizza/Upload)</label>
                         <div className="flex items-center gap-4">
                            <label className="bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg text-white font-medium cursor-pointer transition">
                               Carica File / Immagine
                               <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, (base64) => setDsData({...dsData, boardingPassImage: base64}))} />
                            </label>
                            {dsData.boardingPassImage && <div className="text-emerald-400 text-xs font-bold">✓ Carta caricata</div>}
                         </div>
                       </div>
                    </div>
                  )}

                  {type === 'car_rental' && (
                    <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-700/50 pt-4 mt-2">
                       <div>
                         <label className="block text-xs text-slate-400 mb-1">Data / Orario Fine Noleggio</label>
                         <input type="datetime-local" value={dsData.rentalEndDate} onChange={e => setDsData({...dsData, rentalEndDate: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white" />
                       </div>
                       <div className="md:col-span-2">
                          <label className="block text-xs text-slate-400 mb-2">Pacchetti Assicurativi e Servizi Extra</label>
                          <div className="flex flex-wrap gap-2">
                             {['Full Coverage (Kasko)', 'Guidatore Addizionale', 'Seggiolino Bimbi', 'Navigatore GPS', 'Protezione Vetri e Gomme', 'Chilometraggio Illimitato'].map(inc => {
                                const isSelected = dsData.rentalInclusions?.includes(inc);
                                return (
                                   <label key={inc} className={`cursor-pointer px-3 py-1.5 rounded-lg border text-sm font-medium transition ${isSelected ? 'bg-brand-600/20 border-brand-500 text-brand-400' : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'}`}>
                                      <input 
                                         type="checkbox" 
                                         className="hidden"
                                         checked={isSelected}
                                         onChange={(e) => {
                                            if(e.target.checked) setDsData({...dsData, rentalInclusions: [...(dsData.rentalInclusions || []), inc]});
                                            else setDsData({...dsData, rentalInclusions: (dsData.rentalInclusions || []).filter(i => i !== inc)});
                                         }}
                                      />
                                      {inc}
                                   </label>
                                );
                             })}
                          </div>
                       </div>
                    </div>
                  )}
                </div>
                <div className="flex justify-end gap-3 mt-4">
                  <button type="button" disabled={isExtractingAI} onClick={() => setShowAddElement(false)} className="px-4 py-2 text-slate-400 hover:text-white cursor-pointer">Annulla</button>
                  <button type="submit" disabled={isExtractingAI} className="bg-brand-600 hover:bg-brand-500 text-white px-6 py-2 rounded-lg font-medium cursor-pointer glow">Salva {type === 'day_stage' ? 'Tappa' : 'Manualmente'}</button>
                </div>
              </form>
            </div>
          )}

          {/* Timeline of Elements */}
          <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-brand-500 before:via-slate-700 before:to-transparent">
             {elements.length === 0 && !loading && (
                <div className="relative z-10 bg-slate-800/80 p-8 rounded-2xl border border-slate-700/50 text-center text-slate-400 my-8 backdrop-blur-md">
                   La tua roadmap inizia qui. Aggiungi i voli, i noleggi e pianifica le tappe giornaliere del tour.
                </div>
             )}
             
             {sortedGroups.map(([dateKey, group]) => (
                <div key={dateKey} className="relative z-10 space-y-6">
                   {dateKey !== 'Non Programmati' && (
                      <div className="sticky top-4 z-30 inline-block bg-slate-900 border border-slate-700 text-brand-400 font-mono text-sm px-4 py-1.5 rounded-full shadow-lg ml-10 md:mx-auto md:left-1/2 md:-translate-x-1/2 mb-6">
                         {dateKey}
                      </div>
                   )}
                   
                   {[...(group.dayStage ? [group.dayStage] : []), ...group.mainElements].map(el => {
                      const Icon = TYPE_ICONS[el.type];
                      const isDayStage = el.type === 'day_stage';
                      return (
                        <div key={el.id} className="relative z-20 flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group">
                           {/* Timeline Marker */}
                           <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-slate-900 bg-brand-500 text-slate-900 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-lg glow shrink-0 mx-[-2px] md:mx-auto z-30">
                              <Icon className="w-4 h-4" />
                           </div>

                           {/* Content Card */}
                           <div className={`w-[calc(100%-4rem)] md:w-[calc(50%-3rem)] bg-slate-800/80 border border-slate-700/50 rounded-2xl p-5 hover:border-brand-500/50 transition-all shadow-xl hover:-translate-y-1 overflow-hidden relative ${el.type === 'day_stage' ? 'md:w-full md:col-span-2' : ''}`}>
                              
                              {/* Background Image for Day Stage */}
                              {el.type === 'day_stage' && el.image && (
                                 <div className="absolute inset-0 z-0 pointer-events-none">
                                    <div className="w-full h-[250px] relative">
                                      <img src={el.image} alt="Sfondo tappa" className="w-full h-full object-cover" />
                                      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-800/80 to-slate-800"></div>
                                    </div>
                                 </div>
                              )}
                              
                              <div className="relative z-10 flex justify-between items-start mb-2">
                                 <h4 className="text-xl font-bold text-white leading-tight drop-shadow-md">{el.title}</h4>
                                 <div className="flex items-center gap-2">
                                    <button onClick={() => handleEditClick(el)} className="text-slate-400 hover:text-brand-400 bg-slate-900/50 p-1.5 rounded-lg transition" aria-label="Modifica">
                                      <Settings className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => deleteElement(trip.id, el.id)} className="text-slate-400 hover:text-red-400 bg-slate-900/50 p-1.5 rounded-lg transition" aria-label="Elimina">
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                 </div>
                              </div>
                              
                              <div className="relative z-10">
                              {(el.date || el.departureTime) && el.type !== 'day_stage' && (
                                 <div className="inline-flex items-center gap-1.5 text-xs font-medium bg-slate-900 text-brand-400 px-2 py-1 rounded-md mb-3">
                                    <CalIcon className="w-3 h-3" />
                                    {new Date(el.date || el.departureTime!).toLocaleString()}
                                 </div>
                              )}

                              {/* Day Stage Rich Card */}
                              {el.type === 'day_stage' && (
                                 <div className="mt-4 space-y-4">
                                    <div className="flex items-center justify-between bg-slate-900/50 p-3 rounded-xl border border-slate-700/30">
                                       <div className="flex items-center gap-2">
                                         <CalIcon className="w-4 h-4 text-brand-400" />
                                         <span className="text-sm font-medium text-white">{el.date ? new Date(el.date).toLocaleDateString() : 'Data non impostata'}</span>
                                       </div>
                                       <div className="text-xs text-slate-400">
                                          Distanza: <span className="text-white font-medium">{el.distanceKm || 0} km</span>
                                       </div>
                                    </div>
                                   
                                   {(el.departureLocation || el.arrivalLocation) && (
                                     <div className="grid grid-cols-2 gap-4 relative">
                                       <div className="bg-slate-900/30 p-3 rounded-lg border border-slate-700/30">
                                          <p className="text-xs text-slate-500 mb-1">Partenza</p>
                                          <p className="text-sm text-white font-medium">{el.departureLocation || '-'}</p>
                                          <p className="text-xs text-brand-400">{el.departureTimeStage || '--:--'}</p>
                                       </div>
                                       {el.departureTimeStage && el.arrivalTimeStage && (
                                          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-800 text-slate-400 text-[10px] px-2 py-0.5 rounded-full border border-slate-700 hidden sm:block">
                                             {(() => {
                                               try {
                                                 const [h1, m1] = el.departureTimeStage.split(':').map(Number);
                                                 const [h2, m2] = el.arrivalTimeStage.split(':').map(Number);
                                                 let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
                                                 if (diff < 0) diff += 24 * 60;
                                                 const dh = Math.floor(diff / 60);
                                                 const dm = diff % 60;
                                                 return `${dh}h ${dm}m`;
                                               } catch(e) { return '-'; }
                                             })()}
                                          </div>
                                       )}
                                       <div className="bg-slate-900/30 p-3 rounded-lg border border-slate-700/30 text-right">
                                          <p className="text-xs text-slate-500 mb-1">Arrivo</p>
                                          <p className="text-sm text-white font-medium">{el.arrivalLocation || '-'}</p>
                                          <p className="text-xs text-brand-400">{el.arrivalTimeStage || '--:--'}</p>
                                       </div>
                                     </div>
                                   )}
                                 </div>
                              )}

                              {/* Rich Card Details (for Flights / Car Rentals) */}
                              {el.type === 'flight' && (
                                 <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                                    {el.airline && <div className="bg-slate-900/50 p-2 rounded-lg border border-slate-700/50"><span className="text-slate-400 block text-xs">Compagnia</span><span className="text-white font-medium">{el.airline} {el.flightNumber}</span></div>}
                                    {el.flightReturnDate && <div className="bg-slate-900/50 p-2 rounded-lg border border-slate-700/50"><span className="text-slate-400 block text-xs">Ritorno</span><span className="text-white font-medium">{new Date(el.flightReturnDate).toLocaleDateString()}</span></div>}
                                    {el.checkInTimeFlight && <div className="bg-slate-900/50 p-2 rounded-lg border border-slate-700/50"><span className="text-slate-400 block text-xs">Check-in</span><span className="text-white font-medium">{el.checkInTimeFlight}</span></div>}
                                    {el.gate && <div className="bg-slate-900/50 p-2 rounded-lg border border-slate-700/50"><span className="text-slate-400 block text-xs">Gate</span><span className="text-white font-medium text-lg text-emerald-400">{el.gate}</span></div>}
                                    {el.boardingPassImage && (
                                       <div className="col-span-2 mt-2">
                                          <div className="text-xs text-slate-400 mb-1">Carta d'Imbarco</div>
                                          <img src={el.boardingPassImage} alt="Boarding pass" className="w-full max-h-32 object-contain bg-white rounded-lg p-2" />
                                       </div>
                                    )}
                                 </div>
                              )}

                              {el.type === 'car_rental' && (
                                 <div className="mt-4 space-y-3 text-sm">
                                    {el.rentalEndDate && <div className="bg-slate-900/50 p-2 rounded-lg border border-slate-700/50"><span className="text-slate-400 block text-xs">Fine Noleggio</span><span className="text-white font-medium">{new Date(el.rentalEndDate).toLocaleString()}</span></div>}
                                    {el.rentalInclusions && el.rentalInclusions.length > 0 && (
                                       <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-700/50">
                                          <span className="text-slate-400 block text-xs mb-2">Servizi Inclusi</span>
                                          <div className="flex flex-wrap gap-1.5">
                                             {el.rentalInclusions.map(inc => (
                                                <span key={inc} className="bg-brand-500/20 text-brand-300 text-[10px] px-2 py-0.5 rounded-full border border-brand-500/30">✓ {inc}</span>
                                             ))}
                                          </div>
                                       </div>
                                    )}
                                 </div>
                              )}

                              {/* Smart AI Detail Views */}
                              {el.type === 'flight' && el.flightDetailsAI && (
                                <div className="bg-indigo-900/30 border border-indigo-500/30 p-3 rounded-xl mb-3 text-sm text-indigo-200 mt-4">
                                   <div className="flex items-center gap-2 font-medium mb-1"><Plane className="w-4 h-4" /> Scanner IA</div>
                                   <p>{el.flightDetailsAI}</p>
                                </div>
                              )}

                              {el.type === 'car_rental' && el.rentalClausesAI && (
                                <div className="bg-amber-900/30 border border-amber-500/30 p-3 rounded-xl mb-3 text-sm text-amber-200 mt-4">
                                   <div className="flex items-center gap-2 font-medium mb-1"><Car className="w-4 h-4" /> Clausole in evidenza (IA)</div>
                                   <p>{el.rentalClausesAI}</p>
                                </div>
                              )}

                              <div className="text-right text-emerald-400 font-mono font-bold mt-2">
                                 €{el.cost.toFixed(2)}
                              </div>

                              {/* NESTED ELEMENTS IF THIS IS A DAY STAGE */}
                              {isDayStage && group.nestedElements.length > 0 && (
                                 <div className="mt-6 pt-4 border-t border-slate-700/50 space-y-4">
                                    <h5 className="text-sm font-semibold text-slate-400 mb-2">Attività e Dettagli della Tappa</h5>
                                    {group.nestedElements.map(nel => {
                                      const NIcon = TYPE_ICONS[nel.type] || Info;
                                      return (
                                        <div key={nel.id} className="bg-slate-900/60 p-4 rounded-xl border border-slate-700/50 relative hover:border-brand-500/30 transition-colors">
                                           <div className="flex justify-between items-start mb-2">
                                               <div className="flex items-center gap-3">
                                                  <NIcon className="w-5 h-5 text-brand-400" />
                                                  <span className="font-semibold text-white text-base">{nel.title}</span>
                                                  {nel.booked !== undefined && (
                                                     <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${nel.booked ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-red-500/10 text-red-400 border-red-500/30 font-bold'}`}>
                                                        {nel.booked ? '✓ Confermata' : '! Da Prenotare'}
                                                     </span>
                                                  )}
                                               </div>
                                               <div className="flex items-center gap-3">
                                                  <span className="text-emerald-400 font-mono font-medium text-sm">€{nel.cost?.toFixed(2) || '0.00'}</span>
                                                  <button onClick={() => handleEditClick(nel)} className="text-slate-400 hover:text-brand-400 transition" aria-label="Modifica">
                                                     <Settings className="w-3.5 h-3.5" />
                                                  </button>
                                                  <button onClick={() => deleteElement(trip.id, nel.id)} className="text-slate-500 hover:text-red-400 transition" aria-label="Elimina">
                                                     <Trash2 className="w-3.5 h-3.5" />
                                                  </button>
                                               </div>
                                           </div>
                                           
                                           <div className="space-y-1.5 mt-2 ml-8">
                                               {nel.type === 'hotel' && (
                                                  <div className="text-sm text-slate-400">
                                                     <span className="mr-3">Check-in: <strong className="text-slate-300">{nel.date ? new Date(nel.date).toLocaleString([], {hour: '2-digit', minute:'2-digit'}) : '-'}</strong></span>
                                                     <span>Check-out: <strong className="text-slate-300">{nel.checkOutTime ? new Date(nel.checkOutTime).toLocaleString([], {hour: '2-digit', minute:'2-digit'}) : '-'}</strong></span>
                                                  </div>
                                               )}
                                               {nel.type === 'park' && nel.timeStage && (
                                                  <div className="text-sm text-slate-400">
                                                     Orario: <strong className="text-slate-300">{nel.timeStage}</strong>
                                                  </div>
                                               )}
                                               {nel.notes && (
                                                  <div className="text-sm text-slate-300 bg-slate-800/80 p-3 rounded-lg border border-slate-700/50 mt-2">
                                                     {nel.notes}
                                                  </div>
                                               )}
                                               {nel.mapsLinkAI && (
                                                  <a href={nel.mapsLinkAI} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] text-brand-400 hover:text-brand-300 bg-brand-500/10 px-2 py-1 rounded">
                                                     <MapPin className="w-3 h-3" /> Visita Mappa (IA)
                                                  </a>
                                               )}
                                           </div>
                                        </div>
                                      );
                                    })}
                                 </div>
                              )}
                           </div>
                        </div>
                       </div>
                      )
                   })}

                   {/* Fallback if no day stage exists but we have nested elements */}
                   {!group.dayStage && group.nestedElements.length > 0 && (
                      <div className="relative z-20 flex items-center justify-between md:justify-normal group">
                           {/* Empty Timeline Marker */}
                           <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-slate-900 bg-slate-800 text-slate-500 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-lg shrink-0 mx-[-2px] md:mx-auto z-30">
                              <Info className="w-4 h-4" />
                           </div>
                           <div className="w-[calc(100%-4rem)] md:w-[calc(50%-3rem)] bg-slate-800/40 border border-slate-700/50 rounded-2xl p-5 hover:border-brand-500/50 transition-all">
                               <h5 className="text-sm font-semibold text-slate-400 mb-4">Elementi Extra Assegnati a questa Data</h5>
                               <div className="space-y-4">
                                  {group.nestedElements.map(nel => {
                                      const NIcon = TYPE_ICONS[nel.type] || Info;
                                      return (
                                        <div key={nel.id} className="bg-slate-900/60 p-4 rounded-xl border border-slate-700/50 relative hover:border-brand-500/30 transition-colors">
                                            <div className="flex justify-between items-start mb-2">
                                                <div className="flex items-center gap-3">
                                                   <NIcon className="w-5 h-5 text-brand-400" />
                                                   <span className="font-semibold text-white text-base">{nel.title}</span>
                                                   {nel.booked !== undefined && (
                                                      <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${nel.booked ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-red-500/10 text-red-400 border-red-500/30 font-bold'}`}>
                                                         {nel.booked ? '✓ Confermata' : '! Da Prenotare'}
                                                      </span>
                                                   )}
                                                </div>
                                                <div className="flex items-center gap-3">
                                                   <span className="text-emerald-400 font-mono font-medium text-sm">€{nel.cost?.toFixed(2) || '0.00'}</span>
                                                   <button onClick={() => handleEditClick(nel)} className="text-slate-400 hover:text-brand-400 transition" aria-label="Modifica">
                                                      <Settings className="w-3.5 h-3.5" />
                                                   </button>
                                                   <button onClick={() => deleteElement(trip.id, nel.id)} className="text-slate-500 hover:text-red-400 transition" aria-label="Elimina">
                                                      <Trash2 className="w-3.5 h-3.5" />
                                                   </button>
                                                </div>
                                            </div>
                                            
                                            <div className="space-y-1.5 mt-2 ml-8">
                                                {nel.type === 'hotel' && (
                                                   <div className="text-sm text-slate-400">
                                                      <span className="mr-3">Check-in: <strong className="text-slate-200">{nel.date ? new Date(nel.date).toLocaleString([], {hour: '2-digit', minute:'2-digit'}) : '-'}</strong></span>
                                                      <span>Check-out: <strong className="text-slate-200">{nel.checkOutTime ? new Date(nel.checkOutTime).toLocaleString([], {hour: '2-digit', minute:'2-digit'}) : '-'}</strong></span>
                                                   </div>
                                                )}
                                                {nel.type === 'park' && nel.timeStage && (
                                                   <div className="text-sm text-slate-400">
                                                      Orario Ingresso: <strong className="text-slate-200">{nel.timeStage}</strong>
                                                   </div>
                                                )}
                                                {nel.notes && (
                                                   <div className="text-sm text-slate-300 bg-slate-800/80 p-3 rounded-lg border border-slate-700/50 mt-2">
                                                      {nel.notes}
                                                   </div>
                                                )}
                                                {nel.mapsLinkAI && (
                                                   <a href={nel.mapsLinkAI} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] text-brand-400 hover:text-brand-300 bg-brand-500/10 px-2 py-1 rounded">
                                                      <MapPin className="w-3 h-3" /> Visita Mappa (IA)
                                                   </a>
                                                )}
                                                {nel.booked !== undefined && (
                                                   <div className={`mt-2 inline-block text-[10px] px-1.5 py-0.5 rounded ${nel.booked ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400 font-medium'}`}>
                                                      {nel.booked ? '✓ Prenotato' : '! DA PRENOTARE'}
                                                   </div>
                                                )}
                                            </div>
                                        </div>
                                      );
                                  })}
                               </div>
                           </div>
                      </div>
                   )}
                </div>
             ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
           
           {/* Chart */}
           <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6">
              <h3 className="font-semibold text-white mb-4">Grafico Spese</h3>
              {chartData.length > 0 ? (
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={chartData} cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={2} dataKey="value">
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} itemStyle={{ color: '#f8fafc' }} formatter={(val: number) => [`€${val}`, '']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-xs text-slate-500 text-center py-6">Inizia ad aggiungere tappe e spese per generare il grafico.</p>
              )}
           </div>

           {/* Travelers */}
           <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6">
              <div className="flex justify-between items-center mb-4">
                 <h3 className="font-semibold text-white">Compagni di Viaggio</h3>
                 <button onClick={() => { resetTravelerForm(); setShowAddTraveler(true); }} className="p-1 rounded-lg bg-slate-700 text-white hover:bg-slate-600"><Plus className="w-4 h-4" /></button>
              </div>
              
              {showAddTraveler && (
                 <form onSubmit={handleAddTraveler} className="mb-4 bg-slate-900/50 p-3 rounded-lg border border-slate-700">
                    <input autoFocus required value={travName} onChange={(e) => setTravName(e.target.value)} placeholder="Nome Persona" className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-sm text-white mb-2 focus:ring-1 focus:ring-brand-500" />
                    <input value={travDetails} onChange={(e) => setTravDetails(e.target.value)} placeholder="Note / Dettagli (es. Num. Documento)" className="w-full bg-slate-800 border border-slate-600 rounded-lg p-2 text-sm text-white mb-2 focus:ring-1 focus:ring-brand-500" />
                    <div className="mb-2">
                       <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer bg-slate-800 border border-slate-600 p-2 rounded-lg hover:bg-slate-700 transition">
                          <Upload className="w-4 h-4" />
                          {travAvatar ? 'Fai click per cambiare Avatar' : 'Carica Avatar'}
                          <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, setTravAvatar)} />
                       </label>
                    </div>
                    {travAvatar && (
                        <div className="flex justify-center mb-3">
                           <div className="h-16 w-16 rounded-full overflow-hidden border-2 border-brand-500">
                               <img src={travAvatar} alt="avatar" className="w-full h-full object-cover" />
                           </div>
                        </div>
                    )}
                    <div className="flex gap-2">
                       <button type="button" onClick={resetTravelerForm} className="w-1/3 bg-slate-700 hover:bg-slate-600 text-white py-1.5 rounded-lg text-sm font-medium">Annulla</button>
                       <button type="submit" className="w-2/3 bg-brand-600 hover:bg-brand-500 text-white py-1.5 rounded-lg text-sm font-medium">Salva</button>
                    </div>
                 </form>
              )}

              <div className="space-y-2">
                 {travelers.length === 0 ? (
                    <p className="text-xs text-slate-500">Nessun compagno registrato.</p>
                 ) : (
                    travelers.map(t => (
                       <div key={t.id} className="flex justify-between items-center bg-slate-900/50 p-2.5 rounded-xl border border-slate-700/30 group">
                          <div className="flex items-center gap-3">
                             {t.avatarBase64 ? (
                                <img src={t.avatarBase64} alt={t.name} className="w-10 h-10 rounded-full object-cover border border-slate-600" />
                             ) : (
                                <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-bold text-white shadow-inner">{t.name.substring(0, 2).toUpperCase()}</div>
                             )}
                             <div>
                                <span className="block text-sm font-medium text-slate-200">{t.name}</span>
                                {t.details && <span className="block text[11px] text-slate-400 leading-tight">{t.details}</span>}
                             </div>
                          </div>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                             <button onClick={() => handleEditTravelerClick(t)} className="text-slate-500 hover:text-brand-400 p-1.5 rounded bg-slate-800"><Settings className="w-3.5 h-3.5" /></button>
                             <button onClick={() => deleteTraveler(trip.id, t.id)} className="text-slate-500 hover:text-red-400 p-1.5 rounded bg-slate-800"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                       </div>
                    ))
                 )}
              </div>
           </div>

        </div>

      </div>
    </div>
  );
}
