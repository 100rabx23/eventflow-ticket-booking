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
    eventCode: 'CONC-01',
    name: 'Symphony Night',
    description: 'Orchestral concert',
    venue: 'Grand Hall',
    category: 'concert',
    dateTime: futureIso,
    ticketPrice: 75,
    availableSeats: 20,
  },
  {
    id: 'evt-2',
    eventCode: 'CONF-02',
    name: 'Tech Summit',
    description: 'Engineering conference',
    venue: 'Convention Center',
    category: 'conference',
    dateTime: futureIso,
    ticketPrice: 150,
    availableSeats: 50,
  },
];

describe('EventFlow Frontend Tests', () => {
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
  });

  describe('Event Display & Search/Filter', () => {
    it('disables Book Now button when event is sold out or already started', () => {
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

    it('renders upcoming events and triggers search API on category filter', async () => {
      const user = userEvent.setup();
      const listSpy = vi
        .spyOn(apiModule.eventsApi, 'list')
        .mockResolvedValue({ events: sampleEvents });
      const searchSpy = vi
        .spyOn(apiModule.eventsApi, 'search')
        .mockResolvedValue({ events: [sampleEvents[1]] });

      render(
        <MemoryRouter>
          <EventsPage />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(listSpy).toHaveBeenCalled();
      });
      expect(screen.getAllByText('Symphony Night').length).toBeGreaterThan(0);

      await user.click(screen.getByRole('button', { name: /^conference$/i }));
      await waitFor(() => {
        expect(searchSpy).toHaveBeenCalledWith(
          expect.objectContaining({ category: 'conference' })
        );
      });
    });
  });

  describe('Booking Interaction', () => {
    it('calculates total price dynamically and submits booking', async () => {
      const user = userEvent.setup();
      const onConfirm = vi.fn().mockResolvedValue(undefined);
      const onClose = vi.fn();

      render(
        <BookingModal
          event={sampleEvents[0]}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      );

      expect(screen.getByText('$75.00')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /increase tickets/i }));
      expect(screen.getByText('$150.00')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /confirm booking/i }));
      await waitFor(() => {
        expect(onConfirm).toHaveBeenCalledWith('evt-1', 2);
      });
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
        ticketPriceAtBooking: 75,
        totalPrice: 150,
        status: 'CONFIRMED',
        bookedAt: new Date().toISOString(),
        event: sampleEvents[0],
      };

      const cancelledBooking: BookingItem = {
        ...confirmedBooking,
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
        expect(screen.getByText('Symphony Night')).toBeInTheDocument();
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
