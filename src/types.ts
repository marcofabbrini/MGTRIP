export interface Trip {
  id: string;
  title: string;
  destination?: string;
  startDate?: number; // timestamp
  endDate?: number;
  ownerId: string;
  createdAt: number;
  updatedAt: number;
}

export type ItemType = 'stop' | 'flight' | 'hotel' | 'restaurant' | 'car_rental';

export interface TripItem {
  id: string;
  tripId: string;
  type: ItemType;
  title: string;
  cost?: number;
  date?: number; // timestamp
  lat?: number;
  lng?: number;
  address?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}
