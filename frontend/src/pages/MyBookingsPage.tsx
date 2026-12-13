import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, MapPin, ShieldCheck, Ticket } from 'lucide-react';
import { bookingsApi } from '../services/api';
import type { BookingItem } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { BookingListSkeleton } from '../components/Skeletons';
import { TicketQrPass } from '../components/TicketQrPass';
import { formatINR } from '../utils/currency';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await bookingsApi.myBookings();
      setBookings(res.bookings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      setCancelling(true);
      await bookingsApi.cancel(cancelTarget.id);
      setCancelTarget(null);
      setSuccessMsg('Booking cancelled, refund initiated, and seats restored.');
      await fetchBookings();
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cancel booking');
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Bookings
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            View your confirmed e-tickets, Razorpay payment receipts, and manage cancellations.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Browse events
        </Link>
      </div>

      {successMsg && (
        <div
          role="status"
          className="mb-6 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          {successMsg}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <BookingListSkeleton />
      ) : bookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white py-16 text-center">
          <Ticket className="h-10 w-10 text-slate-300" />
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            No bookings yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            When you reserve seats for a show, your e-tickets will appear here.
          </p>
          <Link
            to="/"
            className="mt-5 rounded-xl bg-[#F84464] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E03454]"
          >
            Explore upcoming shows
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventStarted =
              new Date(booking.event.dateTime).getTime() <= Date.now();
            const canCancel = booking.status === 'CONFIRMED' && !eventStarted;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {booking.status}
                    </span>
                    {booking.paymentMethod && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700">
                        <ShieldCheck className="h-3 w-3" />
                        {booking.paymentMethod} · {booking.paymentStatus || 'PAID'}
                      </span>
                    )}
                    <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                      {booking.event.eventCode}
                    </span>
                  </div>

                  <h2 className="text-lg font-semibold text-slate-900">
                    {booking.event.name}
                  </h2>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {new Date(booking.event.dateTime).toLocaleString('en-IN')}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {booking.event.venue}
                      {booking.event.city ? `, ${booking.event.city}` : ''}
                    </span>
                  </div>

                  {booking.paymentId && (
                    <p className="text-[11px] text-slate-400">
                      Razorpay Ref: <code className="font-mono">{booking.paymentId}</code>
                    </p>
                  )}

                  {booking.status === 'CONFIRMED' && booking.ticketCode && (
                    <div className="pt-2">
                      <TicketQrPass
                        ticketCode={booking.ticketCode}
                        eventName={booking.event.name}
                        tickets={booking.tickets}
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-6 border-t border-slate-100 pt-4 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-500">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} ×{' '}
                      {formatINR(booking.ticketPriceAtBooking)}
                    </p>
                    <p className="text-lg font-bold text-slate-900">
                      {formatINR(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(booking)}
                      className="rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50"
                    >
                      Cancel Booking
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {cancelTarget && (
        <ConfirmDialog
          title="Cancel this booking?"
          description={`This will cancel your ${cancelTarget.tickets} ticket(s) for "${cancelTarget.event.name}", initiate a Razorpay demo refund, and return seats to available inventory.`}
          confirmLabel="Cancel Booking"
          isLoading={cancelling}
          onCancel={() => setCancelTarget(null)}
          onConfirm={handleConfirmCancel}
        />
      )}
    </main>
  );
}
