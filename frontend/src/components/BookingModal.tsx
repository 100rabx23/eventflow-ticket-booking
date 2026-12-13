import { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { ApiError, paymentsApi } from '../services/api';
import { TicketQrPass } from './TicketQrPass';
import type {
  BookingItem,
  EventItem,
  PaymentMethod,
  RazorpayOrder,
} from '../types';
import { formatINR } from '../utils/currency';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (booking: BookingItem) => void;
}

type CheckoutStep = 'summary' | 'razorpay' | 'success';

const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  subtitle: string;
  icon: typeof Smartphone;
}[] = [
  { id: 'UPI', label: 'UPI / QR', subtitle: 'GPay, PhonePe, Paytm', icon: Smartphone },
  { id: 'CARD', label: 'Card', subtitle: 'Visa, Mastercard, RuPay', icon: CreditCard },
  { id: 'NETBANKING', label: 'Netbanking', subtitle: 'HDFC, ICICI, SBI, Axis', icon: Building2 },
  { id: 'WALLET', label: 'Wallets', subtitle: 'Paytm, Amazon Pay', icon: Wallet },
];

export function BookingModal({ event, onClose, onBooked }: BookingModalProps) {
  const [step, setStep] = useState<CheckoutStep>('summary');
  const [tickets, setTickets] = useState(1);
  const [order, setOrder] = useState<RazorpayOrder | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiId, setUpiId] = useState('alex@okaxis');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalInr = tickets * event.ticketPrice;
  const maxTickets = Math.max(1, event.availableSeats);

  const handleProceedToRazorpay = async (e: React.FormEvent) => {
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
      setLoading(true);
      const res = await paymentsApi.createOrder(event.id, tickets);
      setOrder(res.order);
      setStep('razorpay');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to initialize Razorpay checkout. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRazorpayPay = async () => {
    if (!order) return;
    setError(null);

    if (paymentMethod === 'UPI' && !upiId.includes('@')) {
      setError('Please enter a valid UPI ID (e.g., name@okaxis).');
      return;
    }

    try {
      setLoading(true);
      const res = await paymentsApi.demoCheckout({
        eventId: event.id,
        tickets,
        orderId: order.orderId,
        paymentMethod,
      });
      setConfirmedBooking(res.booking);
      setStep('success');
      onBooked(res.booking);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Payment verification failed. No seats were booked.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateFailure = async () => {
    if (!order) return;
    setError(null);

    try {
      setLoading(true);
      await paymentsApi.simulateFailure(order.orderId, 'UPI_DECLINED');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(`Razorpay Demo Error (${err.code || 'PAYMENT_FAILED'}): ${err.message}`);
      } else {
        setError('Simulated payment gateway failure.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="animate-modal-pop w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Step 1: Ticket Quantity & Order Summary */}
        {step === 'summary' && (
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-block rounded-full bg-[#F84464]/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#F84464]">
                  {event.category}
                </span>
                <h2
                  id="booking-modal-title"
                  className="mt-1.5 text-xl font-bold text-slate-900"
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
                <span>
                  {new Date(event.dateTime).toLocaleString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                <span>
                  {event.venue}
                  {event.city ? `, ${event.city}` : ''}
                </span>
              </div>
            </div>

            <form onSubmit={handleProceedToRazorpay} className="mt-5 space-y-5">
              <div>
                <label
                  htmlFor="ticket-quantity"
                  className="block text-sm font-medium text-slate-700"
                >
                  How many seats?
                </label>
                <div className="mt-2 flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
                  <button
                    type="button"
                    aria-label="Decrease tickets"
                    onClick={() => setTickets((t) => Math.max(1, t - 1))}
                    disabled={tickets <= 1 || loading}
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
                    className="w-20 text-center text-base font-bold text-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Increase tickets"
                    onClick={() => setTickets((t) => Math.min(maxTickets, t + 1))}
                    disabled={tickets >= maxTickets || loading}
                    className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  {event.availableSeats} seats available at {formatINR(event.ticketPrice)} per ticket
                </p>
              </div>

              <div className="space-y-1.5 border-t border-slate-100 pt-4 text-sm">
                <div className="flex justify-between text-slate-500">
                  <span>
                    Tickets ({tickets} × {formatINR(event.ticketPrice)})
                  </span>
                  <span>{formatINR(totalInr)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Convenience Fee (Demo)</span>
                  <span className="text-emerald-600">₹0 (Waived)</span>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="font-semibold text-slate-900">Amount Payable</span>
                  <span className="text-2xl font-bold tracking-tight text-slate-900">
                    {formatINR(totalInr)}
                  </span>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={loading}
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 rounded-xl bg-[#F84464] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E03454] disabled:opacity-60"
                >
                  {loading ? 'Creating Order...' : `Proceed to Pay ${formatINR(totalInr)}`}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Step 2: Razorpay Demo Checkout (India / INR) */}
        {step === 'razorpay' && order && (
          <div>
            <div className="bg-[#072654] px-6 py-4 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={`${import.meta.env.BASE_URL}logo.jpg`}
                    alt="EventFlow"
                    className="h-10 w-10 rounded-lg object-cover ring-1 ring-white/20"
                  />
                  <div>
                    <p className="text-sm font-bold">EventFlow India</p>
                    <p className="text-[11px] text-blue-200">
                      Razorpay Trusted Business · Demo Mode
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Razorpay checkout"
                  className="rounded-lg p-1 text-blue-200 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 flex items-baseline justify-between border-t border-white/15 pt-3">
                <span className="text-xs text-blue-200">
                  Order: <code className="font-mono">{order.orderId}</code>
                </span>
                <span className="text-xl font-bold">{formatINR(order.amountInr)}</span>
              </div>
            </div>

            <div className="space-y-4 p-6">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Select Payment Method (INR)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_METHODS.map((method) => {
                    const Icon = method.icon;
                    const active = paymentMethod === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(method.id);
                          setError(null);
                        }}
                        className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                          active
                            ? 'border-[#3395FF] bg-blue-50/70'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <Icon
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            active ? 'text-[#072654]' : 'text-slate-400'
                          }`}
                        />
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            {method.label}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {method.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {paymentMethod === 'UPI' && (
                <div>
                  <label
                    htmlFor="upi-id-input"
                    className="block text-xs font-medium text-slate-700"
                  >
                    UPI ID / VPA
                  </label>
                  <input
                    id="upi-id-input"
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourname@okaxis"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#3395FF] focus:outline-none"
                  />
                </div>
              )}

              {paymentMethod === 'NETBANKING' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Select Indian Bank
                  </label>
                  <select
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#3395FF] focus:outline-none"
                  >
                    <option>HDFC Bank</option>
                    <option>ICICI Bank</option>
                    <option>State Bank of India</option>
                    <option>Axis Bank</option>
                  </select>
                </div>
              )}

              {paymentMethod === 'CARD' && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  Demo RuPay / Visa Card ending in <span className="font-semibold">4242</span> · Expiry <span className="font-semibold">12/28</span>
                </div>
              )}

              {paymentMethod === 'WALLET' && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  Paytm / Amazon Pay instant demo wallet authorization
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={handleRazorpayPay}
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3395FF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E82EE] disabled:opacity-60"
                >
                  <Lock className="h-4 w-4" />
                  {loading ? 'Verifying Payment...' : `Pay ${formatINR(order.amountInr)}`}
                </button>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('summary');
                      setError(null);
                    }}
                    disabled={loading}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800"
                  >
                    ← Back to summary
                  </button>
                  <button
                    type="button"
                    onClick={handleSimulateFailure}
                    disabled={loading}
                    className="text-xs font-medium text-rose-600 hover:text-rose-700"
                  >
                    Simulate Payment Failure
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>256-bit HMAC-SHA256 Verified Demo Gateway</span>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Booking & Payment Confirmation */}
        {step === 'success' && confirmedBooking && (
          <div className="p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900">
              Tickets Confirmed!
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your Razorpay payment was verified and seats are reserved.
            </p>

            <div className="mt-5 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Event</span>
                <span className="font-semibold text-slate-900">{event.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tickets</span>
                <span className="font-semibold text-slate-900">{confirmedBooking.tickets}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount Paid</span>
                <span className="font-semibold text-slate-900">
                  {formatINR(confirmedBooking.totalPrice)} ({confirmedBooking.paymentMethod})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Razorpay Payment ID</span>
                <code className="font-mono text-slate-700">
                  {confirmedBooking.paymentId}
                </code>
              </div>
            </div>

            {confirmedBooking.ticketCode && (
              <div className="mt-4">
                <TicketQrPass
                  ticketCode={confirmedBooking.ticketCode}
                  eventName={event.name}
                  tickets={confirmedBooking.tickets}
                />
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="mt-6 w-full rounded-xl bg-[#F84464] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E03454]"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
