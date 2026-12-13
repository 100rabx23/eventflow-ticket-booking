import { Calendar, MapPin, Users } from 'lucide-react';
import type { EventItem } from '../types';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80';

export function EventCard({ event, onBook }: EventCardProps) {
  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.availableSeats <= 0;
  const isDisabled = isPast || isSoldOut;

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(event.dateTime));

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300/90 hover:shadow-md">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <img
          src={event.imageUrl || FALLBACK_IMAGE}
          alt={event.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          loading="lazy"
        />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium capitalize text-slate-800 shadow-xs backdrop-blur-xs">
          {event.category}
        </span>
        {isSoldOut && (
          <span className="absolute right-3 top-3 rounded-full bg-rose-600/90 px-2.5 py-1 text-xs font-medium text-white">
            Sold out
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            {event.eventCode}
          </span>
          <span className="text-base font-semibold text-slate-900">
            ${event.ticketPrice.toFixed(2)}
          </span>
        </div>

        <h3 className="line-clamp-1 text-lg font-semibold tracking-tight text-slate-900">
          {event.name}
        </h3>

        {event.description && (
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-500">
            {event.description}
          </p>
        )}

        <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{formattedDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              {event.availableSeats > 0
                ? `${event.availableSeats} seats available`
                : 'No seats remaining'}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBook(event)}
          className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          {isPast ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book Now'}
        </button>
      </div>
    </article>
  );
}
