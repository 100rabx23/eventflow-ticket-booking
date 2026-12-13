import { Calendar, MapPin, Star, Users } from 'lucide-react';
import type { EventItem } from '../types';
import { formatINR } from '../utils/currency';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
  isAdmin?: boolean;
  onManage?: () => void;
}

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80';

export function EventCard({ event, onBook, isAdmin = false, onManage }: EventCardProps) {
  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.availableSeats <= 0;
  const isDisabled = isPast || isSoldOut;

  const formattedDate = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(event.dateTime));

  return (
    <article className="animate-fade-in-up group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
        <img
          src={event.imageUrl || FALLBACK_IMAGE}
          alt={event.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          loading="lazy"
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />

        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-slate-900 shadow-xs">
          {event.category}
        </span>

        {isSoldOut ? (
          <span className="absolute right-3 top-3 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
            Sold out
          </span>
        ) : (
          <span className="absolute right-3 top-3 rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
            {event.city || 'Mumbai'}
          </span>
        )}

        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-white">
          <span className="inline-flex items-center gap-1 font-semibold">
            <Star className="h-3.5 w-3.5 fill-[#F84464] text-[#F84464]" />
            {(event.rating ?? 4.7).toFixed(1)}/5
          </span>
          <span className="rounded bg-white/15 px-2 py-0.5 text-[10px] font-medium backdrop-blur-xs">
            {event.language || 'English'}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            {event.eventCode}
          </span>
          <span className="text-base font-bold text-slate-900">
            {formatINR(event.ticketPrice)}
          </span>
        </div>

        <h3 className="line-clamp-1 text-base font-semibold tracking-tight text-slate-900">
          {event.name}
        </h3>

        {event.description && (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
            {event.description}
          </p>
        )}

        <div className="mt-3.5 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{formattedDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">
              {event.venue}
              {event.city ? `, ${event.city}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              {event.availableSeats > 0
                ? `${event.availableSeats} seats left`
                : 'No seats remaining'}
            </span>
          </div>
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={onManage}
            className="mt-4 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100"
          >
            Manage in Admin Console
          </button>
        ) : (
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onBook(event)}
            className="mt-4 w-full rounded-xl bg-[#F84464] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#E03454] active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-[#F84464] focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {isPast ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book Tickets'}
          </button>
        )}
      </div>
    </article>
  );
}
