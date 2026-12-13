import { useState } from 'react';
import { Calendar, MapPin, Minus, Plus, X } from 'lucide-react';
import type { EventItem } from '../types';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: string, tickets: number) => Promise<void>;
}

export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = (tickets * event.ticketPrice).toFixed(2);
  const maxTickets = Math.max(1, event.availableSeats);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(tickets) || tickets < 1) {
      setError('Please select at least 1 whole ticket.');
      return;
    }
    if (tickets > event.availableSeats) {
      setError(`Only ${event.availableSeats} seats are available.`);
      return;
    }

    try {
      setSubmitting(true);
      await onConfirm(event.id, tickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete booking');
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-indigo-600">
              {event.category}
            </span>
            <h2
              id="booking-modal-title"
              className="mt-1 text-xl font-semibold text-slate-900"
            >
              {event.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span>{new Date(event.dateTime).toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            <span>{event.venue}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="ticket-quantity"
              className="block text-sm font-medium text-slate-700"
            >
              Number of tickets
            </label>
            <div className="mt-2 flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
              <button
                type="button"
                aria-label="Decrease tickets"
                onClick={() => setTickets((t) => Math.max(1, t - 1))}
                disabled={tickets <= 1 || submitting}
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="ticket-quantity"
                type="number"
                min={1}
                max={maxTickets}
                step={1}
                value={tickets}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setTickets(Number.isNaN(val) ? 1 : val);
                }}
                className="w-20 text-center text-base font-semibold text-slate-900 focus:outline-none"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                onClick={() => setTickets((t) => Math.min(maxTickets, t + 1))}
                disabled={tickets >= maxTickets || submitting}
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              {event.availableSeats} seats available at ${event.ticketPrice.toFixed(2)} each
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="text-sm font-medium text-slate-600">Total due</span>
            <span className="text-2xl font-semibold tracking-tight text-slate-900">
              ${total}
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
