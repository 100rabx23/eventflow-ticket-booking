import type {
  AuthResponse,
  BookingItem,
  EventItem,
  PaymentMethod,
  RazorpayOrder,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  const authToken = token ?? localStorage.getItem('eventflow_token');
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      'Network error: Unable to reach the EventFlow server. Please check your connection.',
      0,
      'NETWORK_ERROR'
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data.message || 'An unexpected error occurred',
      res.status,
      data.code
    );
  }

  return data as T;
}

export const authApi = {
  register: (payload: { name: string; email: string; password: string }) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  sendOtp: (phone: string) =>
    request<{
      phone: string;
      expiresInSeconds: number;
      demoOtp: string;
      message: string;
    }>('/auth/otp/send', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    }),
  verifyOtp: (payload: { phone: string; otp: string; name?: string }) =>
    request<AuthResponse>('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  googleSignIn: (payload: { email: string; name: string }) =>
    request<AuthResponse>('/auth/google', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () =>
    request<{ message: string }>('/auth/logout', {
      method: 'POST',
    }),
};

export interface EventSearchParams {
  q?: string;
  name?: string;
  venue?: string;
  city?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  includePast?: boolean;
}

export const eventsApi = {
  list: (includePast = false) =>
    request<{ events: EventItem[] }>(
      `/events${includePast ? '?includePast=true' : ''}`
    ),
  search: (params: EventSearchParams) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== 'all' && v !== 'All Cities') {
        query.set(k, String(v));
      }
    });
    return request<{ events: EventItem[] }>(`/events/search?${query.toString()}`);
  },
  create: (payload: Omit<EventItem, 'id'>) =>
    request<{ event: EventItem }>('/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: string, payload: Partial<Omit<EventItem, 'id'>>) =>
    request<{ event: EventItem }>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: string) =>
    request<{ message: string }>(`/events/${id}`, {
      method: 'DELETE',
    }),
  addSeats: (id: string, seats: number) =>
    request<{ event: EventItem }>(`/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    }),
  book: (id: string, tickets: number) =>
    request<{ booking: BookingItem }>(`/events/${id}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    }),
};

export const paymentsApi = {
  createOrder: (eventId: string, tickets: number) =>
    request<{ order: RazorpayOrder }>('/payments/create-order', {
      method: 'POST',
      body: JSON.stringify({ eventId, tickets }),
    }),
  demoCheckout: (payload: {
    eventId: string;
    tickets: number;
    orderId: string;
    paymentMethod: PaymentMethod;
  }) =>
    request<{ booking: BookingItem }>('/payments/demo-checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  simulateFailure: (orderId: string, reason = 'UPI_DECLINED') =>
    request<{ code: string; message: string }>('/payments/simulate-failure', {
      method: 'POST',
      body: JSON.stringify({ orderId, reason }),
    }),
};

export const bookingsApi = {
  myBookings: () => request<{ bookings: BookingItem[] }>('/bookings/me'),
  cancel: (id: string) =>
    request<{ booking: BookingItem }>(`/bookings/${id}/cancel`, {
      method: 'POST',
    }),
  verifyTicket: (ticketCode: string) =>
    request<{
      valid: boolean;
      booking: {
        id: string;
        ticketCode: string;
        tickets: number;
        status: string;
        holder: { id: string; name: string; email: string };
        event: {
          id: string;
          name: string;
          venue: string;
          city: string;
          dateTime: string;
        };
      };
    }>('/bookings/verify-ticket', {
      method: 'POST',
      body: JSON.stringify({ ticketCode }),
    }),
};

export interface AdminOverviewResponse {
  stats: {
    totalUsers: number;
    totalEvents: number;
    totalTicketsSold: number;
    totalRevenueInr: number;
    cancelledBookings: number;
  };
  recentBookings: (BookingItem & {
    user: { id: string; name: string; email: string };
  })[];
  auditLogs: {
    id: string;
    actorId: string;
    actorEmail: string;
    action: string;
    targetType: string;
    targetId: string | null;
    details: string | null;
    createdAt: string;
  }[];
}

export const adminApi = {
  overview: () => request<AdminOverviewResponse>('/admin/overview'),
};
