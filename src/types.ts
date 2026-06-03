export interface Trip {
  id: string;
  title: string;
  destination: string;
  startDate: number | null; // timestamp ms
  endDate: number | null;
  budget: number;
  ownerId: string;
  editors: string[]; // Object.keys or Array of UIDs
  createdAt: number;
  updatedAt: number;
}

export interface Traveler {
  id: string;
  tripId: string;
  name: string;
  passportData?: string;
  passportImageBase64?: string;
  avatarBase64?: string; // New avatar
  details?: string;      // New traveler details
  createdAt: number;
}

export type ElementType = 'flight' | 'car_rental' | 'day_stage' | 'hotel' | 'meal' | 'park' | 'note' | 'misc';

export interface TripElement {
  id: string;
  tripId: string;
  type: ElementType;
  title: string;
  cost: number;
  date: number | null;
  
  // Specific to Flights
  flightNumber?: string;
  departureTime?: number;
  arrivalTime?: number;         // Note: we can use this for outward flight
  flightReturnDate?: number;    // NEW
  airline?: string;
  checkInTimeFlight?: string;   // NEW
  gate?: string;                // NEW
  boardingPassImage?: string;   // NEW
  flightDetailsAI?: string; // AI extracted gates etc

  // Specific to Car Rental
  carType?: string;
  pickupLocation?: string;
  dropoffLocation?: string;
  pickupTime?: number;
  rentalEndDate?: number;       // NEW (overloading dropoffTime, or just dropoffTime)
  dropoffTime?: number;
  rentalInclusions?: string[];  // NEW string array for selectable insurance options
  rentalClausesAI?: string; // AI highlighted clauses

  // Specific to Day Stage
  image?: string; // base64 or URL
  locationLat?: number;
  locationLng?: number;
  stages?: string; // JSON or text representing intermediate stops and directions
  distanceKm?: number;
  review?: string;

  departureLocation?: string;
  departureTimeStage?: string; // HH:mm format
  arrivalLocation?: string;
  arrivalTimeStage?: string; // HH:mm format
  
  // Hotel
  hotelName?: string;
  checkInTime?: string;
  checkOutTime?: string;
  
  // Common Booking flag
  booked?: boolean;
  
  // AI Maps Link
  mapsLinkAI?: string;
  
  // Park Time
  timeStage?: string;

  address?: string;
  notes?: string;

  createdAt: number;
  updatedAt: number;
}
