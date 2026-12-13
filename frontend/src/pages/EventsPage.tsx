import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { eventsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { BookingItem, EventItem } from '../types';
import { EventCard } from '../components/EventCard';
import { BookingModal } from '../components/BookingModal';
import { EventGridSkeleton } from '../components/Skeletons';
import { formatINR } from '../utils/currency';

const CATEGORIES = ['all', 'concert', 'comedy', 'sports', 'theatre', 'conference'];

interface EventsPageProps {
  selectedCity?: string;
}

export function EventsPage({ selectedCity = 'All Cities' }: EventsPageProps) {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [spotlightIdx, setSpotlightIdx] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const hasFilters =
        Boolean(searchQuery.trim()) ||
        category !== 'all' ||
        (selectedCity && selectedCity !== 'All Cities') ||
        Boolean(minPrice) ||
        Boolean(maxPrice) ||
        Boolean(startDate) ||
        Boolean(endDate);

      const res = hasFilters
        ? await eventsApi.search({
            q: searchQuery.trim() || undefined,
            city: selectedCity !== 'All Cities' ? selectedCity : undefined,
            category: category !== 'all' ? category : undefined,
            minPrice: minPrice || undefined,
            maxPrice: maxPrice || undefined,
            startDate: startDate ? new Date(startDate).toISOString() : undefined,
            endDate: endDate ? new Date(`${endDate}T23:59:59`).toISOString() : undefined,
          })
        : await eventsApi.list();

      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, category, selectedCity, minPrice, maxPrice, startDate, endDate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvents();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchEvents]);

  const handleBooked = async (booking: BookingItem) => {
    const msg = `Booked ${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''} via Razorpay (${booking.paymentMethod || 'UPI'})!`;
    setSuccessMsg(msg);
    showToast(msg, 'success');
    await fetchEvents();
    setTimeout(() => setSuccessMsg(null), 6000);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setCategory('all');
    setMinPrice('');
    setMaxPrice('');
    setStartDate('');
    setEndDate('');
  };

  const spotlightEvents =
    !searchQuery &&
    category === 'all' &&
    selectedCity === 'All Cities' &&
    !minPrice &&
    !maxPrice &&
    !startDate &&
    !endDate
      ? events.slice(0, 3)
      : [];

  useEffect(() => {
    if (spotlightEvents.length <= 1) return;
    const interval = setInterval(() => {
      setSpotlightIdx((prev) => (prev + 1) % spotlightEvents.length);
    }, 5500);
    return () => clearInterval(interval);
  }, [spotlightEvents.length]);

  const featuredEvent = spotlightEvents[spotlightIdx] || spotlightEvents[0] || null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      {/* BookMyShow-style Hero & Search Bar */}
      <section className="mb-8 rounded-3xl bg-[#1F2533] p-6 text-white shadow-md sm:p-8">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-[#F84464]/20 px-3 py-1 text-xs font-semibold text-[#F84464]">
            <Sparkles className="h-3.5 w-3.5" />
            Live across India · Instant Razorpay Checkout
          </p>
          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-4xl">
            {selectedCity === 'All Cities'
              ? 'Discover Concerts, Comedy & Live Sports'
              : `Trending Live Events in ${selectedCity}`}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Book verified tickets in INR (₹) with UPI, Cards, Netbanking & Wallets.
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              aria-label="Search events"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for concerts, stand-up comedy, stadiums, or cities..."
              className="w-full rounded-xl border border-white/15 bg-[#2B3148] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-400 focus:border-[#F84464] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
              showFilters
                ? 'border-[#F84464] bg-[#F84464]/15 text-[#F84464]'
                : 'border-white/15 bg-[#2B3148] text-slate-200 hover:bg-white/10'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
        </div>

        {/* Category Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                category === cat
                  ? 'bg-[#F84464] text-white'
                  : 'bg-[#2B3148] text-slate-300 hover:bg-white/15 hover:text-white'
              }`}
            >
              {cat === 'all' ? 'All Events' : cat}
            </button>
          ))}
        </div>

        {/* Extended Filters */}
        {showFilters && (
          <div className="mt-5 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Min Price (₹)
              </label>
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="0"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#2B3148] px-3 py-2 text-sm text-white focus:border-[#F84464] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Max Price (₹)
              </label>
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="5000"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#2B3148] px-3 py-2 text-sm text-white focus:border-[#F84464] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                From Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#2B3148] px-3 py-2 text-sm text-white focus:border-[#F84464] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                To Date
              </label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#2B3148] px-3 py-2 text-sm text-white focus:border-[#F84464] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={clearFilters}
                  title="Reset filters"
                  className="rounded-lg border border-white/15 p-2 text-slate-300 hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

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

      {isAdmin && (
        <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/90 px-4 py-3 text-xs text-indigo-900 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-600" />
            <span>
              <strong>Admin Preview Mode:</strong> Admin accounts manage shows & seat inventory. Sign in as a customer to purchase tickets.
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-700"
          >
            Open Admin Console
          </button>
        </div>
      )}

      {/* Featured Spotlight Carousel */}
      {featuredEvent && !loading && (
        <section className="animate-fade-in-up mb-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Premier Spotlight
            </h2>
            {spotlightEvents.length > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous featured event"
                  onClick={() =>
                    setSpotlightIdx(
                      (prev) => (prev - 1 + spotlightEvents.length) % spotlightEvents.length
                    )
                  }
                  className="rounded-full border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="flex gap-1.5">
                  {spotlightEvents.map((evt, idx) => (
                    <button
                      key={evt.id}
                      type="button"
                      aria-label={`Slide ${idx + 1}`}
                      onClick={() => setSpotlightIdx(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === spotlightIdx ? 'w-5 bg-[#F84464]' : 'w-1.5 bg-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  aria-label="Next featured event"
                  onClick={() =>
                    setSpotlightIdx((prev) => (prev + 1) % spotlightEvents.length)
                  }
                  className="rounded-full border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
          <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm md:grid-cols-2">
            <div className="relative aspect-[16/10] bg-slate-900 md:aspect-auto">
              <img
                src={
                  featuredEvent.imageUrl ||
                  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80'
                }
                alt={featuredEvent.name}
                className="h-full w-full object-cover"
              />
              <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-black/75 px-3 py-1 text-xs font-semibold text-white">
                <Star className="h-3.5 w-3.5 fill-[#F84464] text-[#F84464]" />
                {(featuredEvent.rating ?? 4.9).toFixed(1)} · {featuredEvent.city || 'Mumbai'}
              </span>
            </div>
            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#F84464]/10 px-3 py-1 text-xs font-semibold capitalize text-[#F84464]">
                    {featuredEvent.category} · {featuredEvent.language || 'Hindi'}
                  </span>
                  <span className="text-xl font-bold text-slate-900">
                    {formatINR(featuredEvent.ticketPrice)}
                  </span>
                </div>
                <h3 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
                  {featuredEvent.name}
                </h3>
                {featuredEvent.description && (
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">
                    {featuredEvent.description}
                  </p>
                )}
                <p className="mt-4 text-xs font-medium text-slate-600">
                  {featuredEvent.venue}, {featuredEvent.city || 'Mumbai'} ·{' '}
                  {new Date(featuredEvent.dateTime).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}{' '}
                  · {featuredEvent.availableSeats} seats left
                </p>
              </div>
              <div className="mt-6">
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={() => navigate('/admin')}
                    className="rounded-xl border border-slate-300 bg-slate-50 px-6 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100"
                  >
                    Manage in Admin Console
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={featuredEvent.availableSeats <= 0}
                    onClick={() => setSelectedEvent(featuredEvent)}
                    className="rounded-xl bg-[#F84464] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#E03454] disabled:bg-slate-200 disabled:text-slate-500"
                  >
                    {featuredEvent.availableSeats <= 0 ? 'Sold Out' : 'Book Featured Show'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Upcoming Events Grid */}
      <section>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Recommended Events
          </h2>
          {!loading && (
            <span className="text-sm text-slate-500">
              {events.length} {events.length === 1 ? 'show' : 'shows'}
            </span>
          )}
        </div>

        {loading ? (
          <EventGridSkeleton />
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white py-16 text-center">
            <Calendar className="h-10 w-10 text-slate-300" />
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              No matching shows found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your city, search keywords, or active filters.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                isAdmin={isAdmin}
                onManage={() => navigate('/admin')}
                onBook={(evt) => setSelectedEvent(evt)}
              />
            ))}
          </div>
        )}
      </section>

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBooked}
        />
      )}
    </main>
  );
}
