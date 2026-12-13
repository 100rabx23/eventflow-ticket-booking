import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { EventsPage } from '../pages/EventsPage';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { EventCard } from '../components/EventCard';
import { BookingModal } from '../components/BookingModal';
import * as apiModule from '../services/api';
import type { EventItem, BookingItem } from '../types';

const futureIso = new Date(Date.now() + 7 * 86400000).toISOString();
const pastIso = new Date(Date.now() - 2 * 86400000).toISOString();

const sampleEvents: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'MUM-CONC-01',
    name: 'Arijit Singh Live',
    description: 'Bollywood concert',
    venue: 'Jio World Garden',
    city: 'Mumbai',
    category: 'concert',
    language: 'Hindi',
    rating: 4.9,
    dateTime: futureIso,
    ticketPrice: 1500,
    availableSeats: 20,
  },
  {
    id: 'evt-2',
    eventCode: 'BLR-CONF-02',
    name: 'India SaaS Summit',
    description: 'Engineering conference',
    venue: 'KTPO Centre',
    city: 'Bengaluru',
    category: 'conference',
    language: 'English',
    rating: 4.7,
    dateTime: futureIso,
    ticketPrice: 2500,
    availableSeats: 50,
  },
];

describe('EventFlow BookMyShow & Razorpay Frontend Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  describe('Authentication Forms', () => {
    it('validates empty login submission and shows error message', async () => {
      const user = userEvent.setup();
      render(
        <MemoryRouter>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </MemoryRouter>
      );

      await user.click(screen.getByRole('button', { name: /sign in/i }));
      expect(screen.getByRole('alert')).toHaveTextContent(
        /enter both your email and password/i
      );
    });

    it('toggles password visibility on RegisterPage and validates short password', async () => {
      const user = userEvent.setup();
      render(
        <MemoryRouter>
          <AuthProvider>
            <RegisterPage />
          </AuthProvider>
        </MemoryRouter>
      );

      const passwordInput = screen.getByLabelText(/^password$/i) as HTMLInputElement;
      expect(passwordInput.type).toBe('password');

      await user.click(screen.getByRole('button', { name: /show password/i }));
      expect(passwordInput.type).toBe('text');

      await user.type(screen.getByLabelText(/full name/i), 'Alex Rivera');
      await user.type(screen.getByLabelText(/email address/i), 'alex@example.com');
      await user.type(passwordInput, '123');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      expect(screen.getByRole('alert')).toHaveTextContent(/at least 6 characters/i);
    });

    it('supports Mobile OTP (+91) send and verify flow on LoginPage', async () => {
      const user = userEvent.setup();
      const sendOtpSpy = vi
        .spyOn(apiModule.authApi, 'sendOtp')
        .mockResolvedValue({
          phone: '+919876543210',
          expiresInSeconds: 300,
          demoOtp: '654321',
          message: 'OTP sent',
        });

      const verifyOtpSpy = vi
        .spyOn(apiModule.authApi, 'verifyOtp')
        .mockResolvedValue({
          user: {
            id: 'usr-otp',
            name: 'Priya Nair',
            email: 'mobile_919876543210@eventflow.local',
            role: 'USER',
          },
          token: 'jwt-otp-token',
        });

      render(
        <MemoryRouter>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </MemoryRouter>
      );

      await user.click(screen.getByRole('button', { name: /mobile otp/i }));
      await user.type(screen.getByLabelText(/indian mobile number/i), '9876543210');
      await user.click(screen.getByRole('button', { name: /send 6-digit otp/i }));

      await waitFor(() => {
        expect(sendOtpSpy).toHaveBeenCalledWith('9876543210');
      });

      await user.type(screen.getByLabelText(/enter 6-digit otp/i), '654321');
      await user.click(screen.getByRole('button', { name: /verify & continue/i }));

      await waitFor(() => {
        expect(verifyOtpSpy).toHaveBeenCalledWith({
          phone: '9876543210',
          otp: '654321',
          name: undefined,
        });
      });
    });
  });

  describe('Event Display & Search/Filter', () => {
    it('disables Book Tickets button when event is sold out or already started', () => {
      const onBook = vi.fn();
      render(
        <>
          <EventCard
            event={{ ...sampleEvents[0], availableSeats: 0 }}
            onBook={onBook}
          />
          <EventCard
            event={{ ...sampleEvents[1], dateTime: pastIso }}
            onBook={onBook}
          />
        </>
      );

      const soldOutBtn = screen.getByRole('button', { name: /sold out/i });
      const startedBtn = screen.getByRole('button', { name: /event started/i });

      expect(soldOutBtn).toBeDisabled();
      expect(startedBtn).toBeDisabled();
    });

    it('renders upcoming events in INR and triggers search API on category filter', async () => {
      const user = userEvent.setup();
      const listSpy = vi
        .spyOn(apiModule.eventsApi, 'list')
        .mockResolvedValue({ events: sampleEvents });
      const searchSpy = vi
        .spyOn(apiModule.eventsApi, 'search')
        .mockResolvedValue({ events: [sampleEvents[1]] });

      render(
        <MemoryRouter>
          <AuthProvider>
            <EventsPage />
          </AuthProvider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(listSpy).toHaveBeenCalled();
      });
      expect(screen.getAllByText('Arijit Singh Live').length).toBeGreaterThan(0);

      await user.click(screen.getByRole('button', { name: /^conferences$/i }));
      await waitFor(() => {
        expect(searchSpy).toHaveBeenCalledWith(
          expect.objectContaining({ category: 'conference' })
        );
      });
    });
  });

  describe('Razorpay Demo Checkout & Exception Handling', () => {
    it('creates Razorpay INR order, completes payment, and handles simulated gateway failure', async () => {
      const user = userEvent.setup();
      const onBooked = vi.fn();
      const onClose = vi.fn();

      const createOrderSpy = vi
        .spyOn(apiModule.paymentsApi, 'createOrder')
        .mockResolvedValue({
          order: {
            orderId: 'order_rzp_demo_1',
            keyId: 'rzp_test_eventflow_demo',
            currency: 'INR',
            tickets: 2,
            amountInr: 3000,
            amountPaise: 300000,
            eventName: 'Arijit Singh Live',
            venue: 'Jio World Garden',
            city: 'Mumbai',
            demoMode: true,
          },
        });

      const simulateFailureSpy = vi
        .spyOn(apiModule.paymentsApi, 'simulateFailure')
        .mockRejectedValue(
          new apiModule.ApiError(
            'UPI collect request was declined.',
            402,
            'PAYMENT_FAILED'
          )
        );

      const confirmedBooking: BookingItem = {
        id: 'bkg-rzp-1',
        userId: 'usr-1',
        eventId: 'evt-1',
        tickets: 2,
        ticketPriceAtBooking: 1500,
        totalPrice: 3000,
        currency: 'INR',
        paymentOrderId: 'order_rzp_demo_1',
        paymentId: 'pay_rzp_demo_99',
        paymentMethod: 'UPI',
        paymentStatus: 'PAID',
        status: 'CONFIRMED',
        bookedAt: new Date().toISOString(),
        event: sampleEvents[0],
      };

      const demoCheckoutSpy = vi
        .spyOn(apiModule.paymentsApi, 'demoCheckout')
        .mockResolvedValue({ booking: confirmedBooking });

      render(
        <BookingModal
          event={sampleEvents[0]}
          onClose={onClose}
          onBooked={onBooked}
        />
      );

      await user.click(screen.getByRole('button', { name: /increase tickets/i }));
      await user.click(screen.getByRole('button', { name: /proceed to pay/i }));

      await waitFor(() => {
        expect(createOrderSpy).toHaveBeenCalledWith('evt-1', 2);
      });

      expect(screen.getByText(/order_rzp_demo_1/i)).toBeInTheDocument();

      // Test exception handling on simulated payment failure
      await user.click(screen.getByRole('button', { name: /simulate payment failure/i }));
      await waitFor(() => {
        expect(simulateFailureSpy).toHaveBeenCalled();
      });
      expect(screen.getByRole('alert')).toHaveTextContent(/PAYMENT_FAILED/i);

      // Retry and succeed with UPI
      await user.click(screen.getByRole('button', { name: /pay ₹3,000/i }));
      await waitFor(() => {
        expect(demoCheckoutSpy).toHaveBeenCalledWith({
          eventId: 'evt-1',
          tickets: 2,
          orderId: 'order_rzp_demo_1',
          paymentMethod: 'UPI',
        });
        expect(onBooked).toHaveBeenCalledWith(confirmedBooking);
      });
      expect(screen.getByText(/tickets confirmed!/i)).toBeInTheDocument();
    });
  });

  describe('My Bookings & Cancellation', () => {
    it('displays bookings and cancels a confirmed booking via confirmation dialog', async () => {
      const user = userEvent.setup();
      const confirmedBooking: BookingItem = {
        id: 'bkg-1',
        userId: 'usr-1',
        eventId: 'evt-1',
        tickets: 2,
        ticketPriceAtBooking: 1500,
        totalPrice: 3000,
        currency: 'INR',
        paymentId: 'pay_rzp_123',
        paymentMethod: 'UPI',
        paymentStatus: 'PAID',
        status: 'CONFIRMED',
        bookedAt: new Date().toISOString(),
        event: sampleEvents[0],
      };

      const cancelledBooking: BookingItem = {
        ...confirmedBooking,
        paymentStatus: 'REFUNDED',
        status: 'CANCELLED',
      };

      const myBookingsSpy = vi
        .spyOn(apiModule.bookingsApi, 'myBookings')
        .mockResolvedValueOnce({ bookings: [confirmedBooking] })
        .mockResolvedValueOnce({ bookings: [cancelledBooking] });

      const cancelSpy = vi
        .spyOn(apiModule.bookingsApi, 'cancel')
        .mockResolvedValue({ booking: cancelledBooking });

      render(
        <MemoryRouter>
          <MyBookingsPage />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Arijit Singh Live')).toBeInTheDocument();
      });
      expect(screen.getByText('CONFIRMED')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /cancel booking/i }));
      expect(screen.getByText(/cancel this booking\?/i)).toBeInTheDocument();

      const confirmButtons = screen.getAllByRole('button', { name: /cancel booking/i });
      await user.click(confirmButtons[confirmButtons.length - 1]);

      await waitFor(() => {
        expect(cancelSpy).toHaveBeenCalledWith('bkg-1');
        expect(myBookingsSpy).toHaveBeenCalledTimes(2);
      });
      expect(screen.getByText('CANCELLED')).toBeInTheDocument();
    });
  });
});
