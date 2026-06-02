import { collection, doc, query, where, orderBy, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { db, auth } from './firebase';
import { Trip, TripItem } from '../types';
import { handleFirestoreError, OperationType } from './firestore-errors';

export const getTrips = async (): Promise<Trip[]> => {
  if (!auth.currentUser) throw new Error('Not authenticated');
  try {
    const q = query(
      collection(db, 'trips'),
      where('ownerId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Trip));
  } catch (error) {
    handleFirestoreError(auth, error, OperationType.LIST, 'trips');
    return [];
  }
};

export const subscribeToTrips = (callback: (trips: Trip[]) => void) => {
  if (!auth.currentUser) return () => {};
  
  const q = query(
    collection(db, 'trips'),
    where('ownerId', '==', auth.currentUser.uid),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snap) => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() } as Trip)));
  }, (error) => {
    handleFirestoreError(auth, error, OperationType.LIST, 'trips');
  });
};

export const createTrip = async (data: Omit<Trip, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>): Promise<string> => {
  if (!auth.currentUser) throw new Error('Not authenticated');
  const newRef = doc(collection(db, 'trips'));
  const trip: Trip = {
    id: newRef.id,
    ...data,
    ownerId: auth.currentUser.uid,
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

export const subscribeToItems = (tripId: string, callback: (items: TripItem[]) => void) => {
  if (!auth.currentUser) return () => {};

  const q = query(
    collection(db, `trips/${tripId}/items`),
    orderBy('date', 'asc') // Sort by date primarily if there's a date
  );

  return onSnapshot(q, (snap) => {
    const items = snap.docs.map(d => ({ id: d.id, tripId, ...d.data() } as TripItem));
    callback(items);
  }, (error) => {
    handleFirestoreError(auth, error, OperationType.LIST, `trips/${tripId}/items`);
  });
};

export const createTripItem = async (tripId: string, item: Omit<TripItem, 'id' | 'tripId' | 'createdAt' | 'updatedAt'>): Promise<string> => {
  if (!auth.currentUser) throw new Error('Not authenticated');
  const newRef = doc(collection(db, `trips/${tripId}/items`));
  try {
    await setDoc(newRef, {
      ...item,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(auth, error, OperationType.CREATE, `trips/${tripId}/items`);
    throw error;
  }
};

export const deleteTripItem = async (tripId: string, itemId: string): Promise<void> => {
  if (!auth.currentUser) throw new Error('Not authenticated');
  try {
    await deleteDoc(doc(db, `trips/${tripId}/items/${itemId}`));
  } catch (error) {
    handleFirestoreError(auth, error, OperationType.DELETE, `trips/${tripId}/items/${itemId}`);
    throw error;
  }
};
