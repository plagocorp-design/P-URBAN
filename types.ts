
export type Role = 'superadmin' | 'admin' | 'instructor' | 'portero' | 'resident' | 'supervisor';

export interface ComplexModuleConfig {
  pets: boolean;
  intercom: boolean;
  packages: boolean;
  reservations: boolean;
  parking: boolean;
  marketplace: boolean;
  iot: boolean;
  accounting: boolean;
  security: boolean;
  documents: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: Role;
  complexId?: string;
  apartment?: string;
  tower?: string;
  phone?: string;
  photoURL?: string;
  createdAt?: any;
}

export interface Complex {
  id: string;
  name: string;
  address: string;
  nit?: string; // Tax ID for thermal receipts
  logoUrl?: string;
  modules: ComplexModuleConfig; // Feature flags
  settings?: {
    paymentDay: number; // Day of month
    interestRate: number; // % overdue interest
    bankName?: string;
    bankAccount?: string;
    contactEmail?: string;
    contactPhone?: string;
  };
  parkingSettings?: {
    freeMinutes: number;
    carRatePerMinute: number;
    motoRatePerMinute: number;
  };
  communicationSettings?: {
    whatsapp: boolean;
    sms: boolean;
    email: boolean;
  };
  storageUsage?: number; // In MB, for Super Admin analytics
}

export interface CustodySession {
  id: string;
  complexId: string;
  guardId: string;
  guardName: string;
  supervisorId: string; // Who authorized the shift
  startTime: any;
  endTime?: any;
  status: 'active' | 'completed';
  deviceId?: string; // Optional: Store device fingerprint
}

// ... existing types below (keep them) ...

export interface Zone {
  id: string;
  complexId: string;
  name: string;
  capacity: number;
  type: 'pool' | 'gym' | 'hall' | 'bbq' | 'park' | 'other';
  status: 'active' | 'maintenance' | 'inactive';
  openTime: string;
  closeTime: string;
  description?: string;
  imageUrl?: string;
  instructorId?: string; // Assigned instructor
}

export interface Reservation {
  id: string;
  complexId: string;
  zoneId: string;
  userId: string;
  userName: string;
  date: string;
  startTime: string;
  endTime: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  attendance?: 'pending' | 'attended' | 'no_show'; // For Instructor tracking
  createdAt: any;
}

// Updated Package Interface with Digital Proof
export interface Package {
  id: string;
  complexId: string;
  unit: string;
  recipientName: string;
  carrier: string; // Amazon, Servientrega, etc.
  type: 'box' | 'envelope' | 'food';
  status: 'pending' | 'delivered';
  arrivalDate: any;
  pickupDate?: any;
  pickupBy?: string;
  notes?: string;
  // Proof of Delivery
  signatureUrl?: string; // Base64 or URL
  proofPhotoUrl?: string; // URL of photo taken
}

// --- MARKETPLACE ---
export interface Classified {
  id: string;
  complexId: string;
  userId: string;
  userName: string;
  title: string;
  description: string;
  price: number;
  type: 'sell' | 'buy' | 'service';
  contactPhone: string;
  imageUrl?: string;
  createdAt: any;
  status: 'active' | 'sold';
}

// --- IOT & ACCESS HARDWARE ---
export interface IoTDevice {
  id: string;
  complexId: string;
  name: string; // "Elevator Tower A", "Main Gate"
  type: 'elevator' | 'gate' | 'barrier' | 'camera';
  status: 'online' | 'offline' | 'error';
  ipAddress: string;
  lastPing: any;
  restrictedTo?: string[]; // Array of User IDs or Roles allowed
}

// --- SECURITY & ALERTS ---

export interface SecurityAlert {
  id: string;
  complexId: string;
  type: 'panic' | 'fire' | 'medical' | 'security';
  userId: string;
  userName: string;
  unit: string;
  createdAt: any;
  status: 'active' | 'resolved';
  resolvedBy?: string;
}

// --- COMMUNITY & PQRS ---

export interface PQRS {
  id: string;
  complexId: string;
  userId: string;
  type: 'petition' | 'complaint' | 'claim' | 'suggestion';
  subject: string;
  description: string;
  status: 'open' | 'in_progress' | 'closed';
  createdAt: any;
  responses?: { author: string; text: string; date: any }[];
}

export interface Poll {
  id: string;
  complexId: string;
  question: string;
  options: { id: string; text: string; votes: string[] }[]; // votes stores userIds
  status: 'active' | 'closed';
  createdAt: any;
  expiresAt: any;
}

export interface Announcement {
  id: string;
  complexId: string;
  title: string;
  content: string;
  category: 'general' | 'maintenance' | 'event' | 'urgent';
  createdAt: any;
  authorName: string;
}

// --- DOCUMENT LIBRARY ---
export interface ComplexDocument {
  id: string;
  complexId: string;
  title: string;
  category: 'regulation' | 'meeting' | 'manual' | 'financial';
  url: string; // Mock URL
  createdAt: any;
  size: string;
}

// --- PARKING ---
export interface ParkingSlot {
  id: string;
  complexId: string;
  number: string;
  type: 'resident' | 'visitor' | 'disabled';
  vehicleType?: 'car' | 'moto';
  status: 'free' | 'occupied' | 'reserved';
  assignedToUnit?: string; // If resident type
  occupiedByPlate?: string; // If visitor type
  entryTime?: any; // For fee calculation
  level?: string; // "Sótano 1", "Plataforma"
}

// --- SERVICES (LOST & FOUND, PETS) ---
export interface LostItem {
  id: string;
  complexId: string;
  name: string;
  description: string;
  location: string;
  date: any;
  type: 'lost' | 'found'; // 'lost' = resident lost it, 'found' = security found it
  status: 'open' | 'resolved';
  contactName: string;
  contactPhone?: string;
  imageUrl?: string;
}

export interface Pet {
  id: string;
  complexId: string;
  ownerId: string;
  ownerName: string;
  unit: string;
  name: string;
  species: 'dog' | 'cat' | 'other';
  breed: string;
  color: string;
  notes?: string;
  photoUrl?: string;
}

// --- CHAT & INTERCOM ---

export interface ChatMessage {
  id: string;
  complexId: string;
  senderId: string;
  senderName: string;
  senderRole: Role;
  text: string;
  createdAt: any;
  channel: 'general' | 'admin' | 'security'; // Simple channel logic for demo
}

// --- INTERCOM & CALLS ---
export interface CallSession {
  id: string;
  complexId: string;
  callerId: string;
  callerName: string;
  receiverId: string; // User UID or 'porteria'
  receiverName: string;
  type: 'audio' | 'video';
  status: 'ringing' | 'active' | 'ended' | 'rejected' | 'missed';
  startedAt: any;
  endedAt?: any;
}

// --- GUARD OPERATIONS ---

export interface GuardShift {
  id: string;
  complexId: string;
  guardId: string;
  guardName: string;
  startTime: any;
  endTime?: any;
  startInventory: string; // JSON string or text description
  endInventory?: string;
  status: 'active' | 'completed';
}

export interface RoundLog {
  id: string;
  complexId: string;
  guardId: string;
  checkpoint: string; // "Parking A", "Lobby", "Pool"
  scanTime: any;
  method: 'QR' | 'NFC' | 'Manual';
  status: 'ok' | 'incident';
  notes?: string;
  synced?: boolean; // For offline mode
}

export interface AccessLog {
  id: string;
  complexId: string;
  visitorName: string;
  destinationUnit: string;
  type: 'guest' | 'delivery' | 'service' | 'resident';
  method: 'qr' | 'plate' | 'manual';
  data: string; // The plate or code used
  timestamp: any;
  guardName: string;
}

// --- ACCOUNTING ---

export interface Invoice {
  id: string;
  complexId: string;
  userId: string;
  userName?: string; // For admin view
  userUnit?: string; // For admin view
  period: string; // "Octubre 2023"
  amount: number;
  status: 'paid' | 'pending' | 'overdue';
  dueDate: any; // Timestamp or string
  pdfUrl?: string;
  concept: string;
}

// --- ACCESS CONTROL ---

export interface Vehicle {
  id: string;
  complexId: string;
  userId: string;
  licensePlate: string;
  brand: string;
  color: string;
  status: 'active' | 'pending'; // Approved by admin
}

export interface GuestPass {
  id: string;
  complexId: string;
  userId: string;
  guestName: string;
  validUntil: any;
  code: string; // The QR payload
  status: 'active' | 'used' | 'expired';
  type: 'qr' | 'pin';
}

// --- NOTIFICATIONS ---
export interface Notification {
  id: string;
  complexId: string;
  userId: string; // Target user
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  read: boolean;
  createdAt: any;
}