export function EventGridSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white"
        >
          <div className="aspect-[16/10] w-full animate-pulse bg-slate-200/70" />
          <div className="space-y-3 p-5">
            <div className="h-3 w-20 animate-pulse rounded bg-slate-200/70" />
            <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200/70" />
            <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-10 w-full animate-pulse rounded-xl bg-slate-200/70" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function BookingListSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, idx) => (
        <div
          key={idx}
          className="h-28 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5"
        />
      ))}
    </div>
  );
}
