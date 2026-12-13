import { useEffect, useState, useCallback } from 'react';
import { Calendar, CheckCircle2, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { eventsApi } from '../services/api';
import type { EventItem } from '../types';
import { EventCard } from '../components/EventCard';
import { BookingModal } from '../components/BookingModal';
import { EventGridSkeleton } from '../components/Skeletons';

const CATEGORIES = ['all', 'concert', 'conference', 'theatre', 'sports'];

export function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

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
        Boolean(minPrice) ||
        Boolean(maxPrice) ||
        Boolean(startDate) ||
        Boolean(endDate);

      const res = hasFilters
        ? await eventsApi.search({
            q: searchQuery.trim() || undefined,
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
  }, [searchQuery, category, minPrice, maxPrice, startDate, endDate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvents();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchEvents]);

  const handleBookConfirm = async (eventId: string, tickets: number) => {
    await eventsApi.book(eventId, tickets);
    setSelectedEvent(null);
    setSuccessMsg(`Successfully booked ${tickets} ticket${tickets > 1 ? 's' : ''}!`);
    await fetchEvents();
    setTimeout(() => setSuccessMsg(null), 5000);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setCategory('all');
    setMinPrice('');
    setMaxPrice('');
    setStartDate('');
    setEndDate('');
  };

  const featuredEvent =
    !searchQuery && category === 'all' && !minPrice && !maxPrice && !startDate && !endDate
      ? events[0]
      : null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero & Search */}
      <section className="mb-10 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-10">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            Curated Live Experiences
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Discover and book unforgettable events.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-500">
            Browse upcoming concerts, conferences, theatre performances, and sporting events with instant seat confirmation.
          </p>
        </div>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              aria-label="Search events"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by event name, venue, or code..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
              showFilters
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
        </div>

        {/* Category Pills */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition-colors ${
                category === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>

        {/* Extended Filters */}
        {showFilters && (
          <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Min Price ($)
              </label>
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="0"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Max Price ($)
              </label>
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="500"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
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
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                To Date
              </label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={clearFilters}
                  title="Reset filters"
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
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

      {/* Featured Spotlight */}
      {featuredEvent && !loading && (
        <section className="mb-10">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-500">
            Featured Next
          </h2>
          <div className="grid overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs md:grid-cols-2">
            <div className="aspect-[16/10] bg-slate-100 md:aspect-auto">
              <img
                src={
                  featuredEvent.imageUrl ||
                  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80'
                }
                alt={featuredEvent.name}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium capitalize text-indigo-700">
                    {featuredEvent.category}
                  </span>
                  <span className="text-lg font-semibold text-slate-900">
                    ${featuredEvent.ticketPrice.toFixed(2)}
                  </span>
                </div>
                <h3 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">
                  {featuredEvent.name}
                </h3>
                {featuredEvent.description && (
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">
                    {featuredEvent.description}
                  </p>
                )}
                <p className="mt-4 text-xs font-medium text-slate-600">
                  {featuredEvent.venue} ·{' '}
                  {new Date(featuredEvent.dateTime).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}{' '}
                  · {featuredEvent.availableSeats} seats left
                </p>
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  disabled={featuredEvent.availableSeats <= 0}
                  onClick={() => setSelectedEvent(featuredEvent)}
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-500"
                >
                  {featuredEvent.availableSeats <= 0 ? 'Sold Out' : 'Book Featured Event'}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Upcoming Events Grid */}
      <section>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Upcoming Events
          </h2>
          {!loading && (
            <span className="text-sm text-slate-500">
              {events.length} {events.length === 1 ? 'event' : 'events'}
            </span>
          )}
        </div>

        {loading ? (
          <EventGridSkeleton />
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white py-16 text-center">
            <Calendar className="h-10 w-10 text-slate-300" />
            <h3 className="mt-4 text-base font-medium text-slate-900">
              No matching events found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Try adjusting your search keywords or clearing active filters.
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
          onConfirm={handleBookConfirm}
        />
      )}
    </main>
  );
}
