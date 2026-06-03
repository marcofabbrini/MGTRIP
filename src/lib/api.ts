import { collection, doc, query, orderBy, onSnapshot, getDocs, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db, auth } from './firebase';
import { Trip, TripElement, Traveler } from '../types';
import { handleFirestoreError, OperationType } from './firestore-errors';

export const subscribeToTrips = (callback: (trips: Trip[]) => void) => {
  if (!auth.currentUser) return () => {};
  
  // All authenticated users can read all trips due to our firestore rules.
  // We'll filter in memory.
  const q = query(
    collection(db, 'trips'),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snap) => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() } as Trip)));
  }, (error) => {
    handleFirestoreError(auth, error, OperationType.LIST, 'trips');
  });
};

export const createTrip = async (data: Omit<Trip, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'editors'>): Promise<string> => {
  if (!auth.currentUser) throw new Error('Not authenticated');
  const newRef = doc(collection(db, 'trips'));
  const trip: Trip = {
    id: newRef.id,
    ...data,
    ownerId: auth.currentUser.uid,
    editors: [auth.currentUser.uid], // Owner is an editor by default
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  
  try {
    const { id, ...dataToSave } = trip;
    await setDoc(newRef, dataToSave);
    return newRef.id;
  } catch (error) {
    handleFirestoreError(auth, error, OperationType.CREATE, 'trips');
    throw error;
  }
};

export const subscribeToElements = (tripId: string, callback: (items: TripElement[]) => void) => {
  if (!auth.currentUser) return () => {};

  const q = query(collection(db, `trips/${tripId}/elements`), orderBy('date', 'asc'));

  return onSnapshot(q, (snap) => {
    const items = snap.docs.map(d => ({ id: d.id, tripId, ...d.data() } as TripElement));
    callback(items);
  }, (error) => {
    handleFirestoreError(auth, error, OperationType.LIST, `trips/${tripId}/elements`);
  });
};

export const createElement = async (tripId: string, item: Omit<TripElement, 'id' | 'tripId' | 'createdAt' | 'updatedAt'>): Promise<string> => {
  if (!auth.currentUser) throw new Error('Not authenticated');
  const newRef = doc(collection(db, `trips/${tripId}/elements`));
  try {
    await setDoc(newRef, {
      ...item,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(auth, error, OperationType.CREATE, `trips/${tripId}/elements`);
    throw error;
  }
};

export const deleteElement = async (tripId: string, itemId: string): Promise<void> => {
  if (!auth.currentUser) throw new Error('Not authenticated');
  try {
    await deleteDoc(doc(db, `trips/${tripId}/elements/${itemId}`));
  } catch (error) {
    handleFirestoreError(auth, error, OperationType.DELETE, `trips/${tripId}/elements/${itemId}`);
    throw error;
  }
};

export const subscribeToTravelers = (tripId: string, callback: (travelers: Traveler[]) => void) => {
  if (!auth.currentUser) return () => {};

  const q = query(collection(db, `trips/${tripId}/travelers`), orderBy('createdAt', 'asc'));

  return onSnapshot(q, (snap) => {
    const items = snap.docs.map(d => ({ id: d.id, tripId, ...d.data() } as Traveler));
    callback(items);
  }, (error) => {
    handleFirestoreError(auth, error, OperationType.LIST, `trips/${tripId}/travelers`);
  });
};

export const createTraveler = async (tripId: string, traveler: Omit<Traveler, 'id' | 'tripId' | 'createdAt'>): Promise<string> => {
  if (!auth.currentUser) throw new Error('Not authenticated');
  const newRef = doc(collection(db, `trips/${tripId}/travelers`));
  try {
    await setDoc(newRef, {
      ...traveler,
      createdAt: Date.now()
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(auth, error, OperationType.CREATE, `trips/${tripId}/travelers`);
    throw error;
  }
};

export const deleteTraveler = async (tripId: string, travelerId: string): Promise<void> => {
  if (!auth.currentUser) throw new Error('Not authenticated');
  try {
    await deleteDoc(doc(db, `trips/${tripId}/travelers/${travelerId}`));
  } catch (error) {
    handleFirestoreError(auth, error, OperationType.DELETE, `trips/${tripId}/travelers/${travelerId}`);
    throw error;
  }
};

export const updateTraveler = async (tripId: string, travelerId: string, updates: Partial<Omit<Traveler, 'id' | 'tripId'>>): Promise<void> => {
  if (!auth.currentUser) throw new Error('Not authenticated');
  try {
    await updateDoc(doc(db, `trips/${tripId}/travelers/${travelerId}`), {
      ...updates,
      updatedAt: Date.now()
    });
  } catch (error) {
    handleFirestoreError(auth, error, OperationType.UPDATE, `trips/${tripId}/travelers/${travelerId}`);
    throw error;
  }
};

export const updateElement = async (tripId: string, elementId: string, updates: Partial<Omit<TripElement, 'id' | 'tripId'>>): Promise<void> => {
  if (!auth.currentUser) throw new Error('Not authenticated');
  try {
    await updateDoc(doc(db, `trips/${tripId}/elements/${elementId}`), {
      ...updates,
      updatedAt: Date.now()
    });
  } catch (error) {
    handleFirestoreError(auth, error, OperationType.UPDATE, `trips/${tripId}/elements/${elementId}`);
    throw error;
  }
};

export const deleteTrip = async (tripId: string): Promise<void> => {
  if (!auth.currentUser) throw new Error('Not authenticated');
  try {
    await deleteDoc(doc(db, `trips/${tripId}`));
  } catch (error) {
    handleFirestoreError(auth, error, OperationType.DELETE, `trips/${tripId}`);
    throw error;
  }
};

export const fetchAllTripsElements = async (trips: Trip[]): Promise<TripElement[]> => {
  let allElements: TripElement[] = [];
  for (const t of trips) {
    try {
      const qSnapshot = await getDocs(collection(db, `trips/${t.id}/elements`));
      qSnapshot.forEach((d) => {
        allElements.push({ id: d.id, ...d.data() } as TripElement);
      });
    } catch(e) {
      console.error(e);
    }
  }
  return allElements;
};

