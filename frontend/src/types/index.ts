export type Role = 'USER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt?: string;
}

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  description?: string | null;
  venue: string;
  city?: string;
  category: string;
  language?: string;
  rating?: number;
  dateTime: string;
  ticketPrice: number;
  availableSeats: number;
  imageUrl?: string | null;
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';
export type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING' | 'WALLET';

export interface BookingItem {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  ticketPriceAtBooking: number;
  totalPrice: number;
  currency?: string;
  ticketCode?: string | null;
  paymentOrderId?: string | null;
  paymentId?: string | null;
  paymentMethod?: string | null;
  paymentStatus?: string | null;
  status: BookingStatus;
  bookedAt: string;
  event: EventItem;
}

export interface RazorpayOrder {
  orderId: string;
  keyId: string;
  currency: string;
  tickets: number;
  amountInr: number;
  amountPaise: number;
  eventName: string;
  venue: string;
  city: string;
  demoMode: boolean;
}

export interface AuthResponse {
  user: User;
  token: string;
}
