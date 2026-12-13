import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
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

const CATEGORIES = [
  { id: 'all', label: 'All Shows' },
  { id: 'concert', label: 'Concerts' },
  { id: 'comedy', label: 'Comedy' },
  { id: 'sports', label: 'Sports' },
  { id: 'theatre', label: 'Theatre' },
  { id: 'conference', label: 'Conferences' },
];

const PRICE_PRESETS = [
  { label: 'All Prices', min: '', max: '' },
  { label: 'Under ₹1,000', min: '0', max: '999' },
  { label: '₹1,000 – ₹2,000', min: '1000', max: '2000' },
  { label: 'Above ₹2,000', min: '2001', max: '' },
];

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
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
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
      ? events.slice(0, 4)
      : [];

  useEffect(() => {
    if (spotlightEvents.length <= 1) return;
    const interval = setInterval(() => {
      setSpotlightIdx((prev) => (prev + 1) % spotlightEvents.length);
    }, 5500);
    return () => clearInterval(interval);
  }, [spotlightEvents.length]);

  const featuredEvent = spotlightEvents[spotlightIdx] || spotlightEvents[0] || null;
  const activeFilterCount =
    (minPrice ? 1 : 0) + (maxPrice ? 1 : 0) + (startDate ? 1 : 0) + (endDate ? 1 : 0);

  return (
    <div className="min-h-screen bg-[#F5F5F7]">
      {/* Full-Width BookMyShow Category & Search Sub-Bar */}
      <div className="border-b border-slate-800/40 bg-[#2B3148] text-white">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  category === cat.id
                    ? 'bg-[#F84464] text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-80 lg:w-96">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                aria-label="Search events"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search shows, artists, venues, or cities..."
                className="w-full rounded-lg border border-white/15 bg-[#1F2533] py-1.5 pl-9 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-[#F84464] focus:outline-none sm:text-sm"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-[#1F2533] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </button>
          </div>
        </div>
      </div>

      {/* Full-Bleed Cinematic Photo Banner Carousel */}
      {featuredEvent && !loading && (
        <section className="bg-[#161B26] text-white">
          <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-2xl bg-slate-900 shadow-xl">
              <img
                src={
                  featuredEvent.imageUrl ||
                  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1400&q=80'
                }
                alt={featuredEvent.name}
                className="h-[260px] w-full object-cover sm:h-[320px] lg:h-[360px]"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/65 to-black/15" />

              <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-8 lg:p-10">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                    <Star className="h-3.5 w-3.5 fill-[#F84464] text-[#F84464]" />
                    {(featuredEvent.rating ?? 4.9).toFixed(1)}/5 · {featuredEvent.language || 'Hindi'}
                  </span>

                  {spotlightEvents.length > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Previous featured event"
                        onClick={() =>
                          setSpotlightIdx(
                            (prev) =>
                              (prev - 1 + spotlightEvents.length) % spotlightEvents.length
                          )
                        }
                        className="rounded-full bg-black/50 p-1.5 text-white hover:bg-black/80"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next featured event"
                        onClick={() =>
                          setSpotlightIdx((prev) => (prev + 1) % spotlightEvents.length)
                        }
                        className="rounded-full bg-black/50 p-1.5 text-white hover:bg-black/80"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="max-w-xl">
                  <span className="inline-block rounded bg-[#F84464] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    {featuredEvent.category} · {featuredEvent.city || 'Mumbai'}
                  </span>
                  <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                    {featuredEvent.name}
                  </h1>
                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-200 sm:text-sm">
                    {featuredEvent.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#F84464]" />
                      {featuredEvent.venue}, {featuredEvent.city || 'Mumbai'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#F84464]" />
                      {new Date(featuredEvent.dateTime).toLocaleDateString('en-IN', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                    <span className="font-bold text-white">
                      {formatINR(featuredEvent.ticketPrice)} onwards
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-4">
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => navigate('/admin')}
                        className="rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-slate-900 hover:bg-slate-100 sm:text-sm"
                      >
                        Manage in Admin Console
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={featuredEvent.availableSeats <= 0}
                        onClick={() => setSelectedEvent(featuredEvent)}
                        className="rounded-xl bg-[#F84464] px-6 py-2.5 text-xs font-bold text-white shadow-lg transition-all hover:bg-[#E03454] disabled:bg-slate-600 sm:text-sm"
                      >
                        {featuredEvent.availableSeats <= 0 ? 'Sold Out' : 'Book Tickets'}
                      </button>
                    )}

                    {spotlightEvents.length > 1 && (
                      <div className="flex gap-1.5">
                        {spotlightEvents.map((evt, idx) => (
                          <button
                            key={evt.id}
                            type="button"
                            aria-label={`Slide ${idx + 1}`}
                            onClick={() => setSpotlightIdx(idx)}
                            className={`h-1.5 rounded-full transition-all ${
                              idx === spotlightIdx ? 'w-6 bg-[#F84464]' : 'w-1.5 bg-white/40'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Full-Width Body: Left Filter Sidebar + Event Grid */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        {isAdmin && (
          <div className="mb-5 flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-700 shadow-xs sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#F84464]" />
              <span>
                <strong>Admin Mode:</strong> Manage events & seat inventory in the Admin Console. Switch to a Customer account to purchase tickets.
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="shrink-0 rounded-lg bg-[#1F2533] px-3.5 py-1.5 font-semibold text-white hover:bg-slate-800"
            >
              Open Admin Console
            </button>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="mb-5 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            {successMsg}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {/* Mobile Filters Drawer */}
        {mobileFiltersOpen && (
          <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:hidden">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Filter Shows</h2>
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-[#F84464]"
              >
                Clear all
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Min Price (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="0"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Max Price (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="5000"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  From Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  To Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-6 lg:flex-row">
          {/* Desktop Left Filters Sidebar (BookMyShow Style) */}
          <aside className="hidden w-64 shrink-0 lg:block">
            <div className="sticky top-20 space-y-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-900">Filters</h2>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-semibold text-[#F84464] hover:underline"
                >
                  Reset
                </button>
              </div>

              <div>
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Price Range (INR)
                </p>
                <div className="flex flex-col gap-1.5">
                  {PRICE_PRESETS.map((preset) => {
                    const active =
                      minPrice === preset.min && maxPrice === preset.max;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setMinPrice(preset.min);
                          setMaxPrice(preset.max);
                        }}
                        className={`rounded-lg px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#F84464]/10 font-semibold text-[#F84464]'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="Min ₹"
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#F84464] focus:outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="Max ₹"
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#F84464] focus:outline-none"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Date Range
                </p>
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-500">From</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#F84464] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500">To</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#F84464] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* Right Events Grid */}
          <div className="min-w-0 flex-1">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                  {selectedCity === 'All Cities'
                    ? 'Events Across India'
                    : `Events in ${selectedCity}`}
                </h2>
              </div>
              {!loading && (
                <div className="flex items-center gap-2">
                  {(searchQuery || category !== 'all' || activeFilterCount > 0) && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-600 shadow-xs hover:bg-slate-50"
                    >
                      <X className="h-3 w-3" />
                      Clear
                    </button>
                  )}
                  <span className="text-xs font-medium text-slate-500 sm:text-sm">
                    {events.length} {events.length === 1 ? 'show' : 'shows'}
                  </span>
                </div>
              )}
            </div>

            {loading ? (
              <EventGridSkeleton />
            ) : events.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white py-16 text-center">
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
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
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
          </div>
        </div>
      </main>

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBooked}
        />
      )}
    </div>
  );
}
