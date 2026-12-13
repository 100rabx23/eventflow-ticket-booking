interface TicketQrPassProps {
  ticketCode: string;
  eventName: string;
  tickets: number;
}

/**
 * Renders a deterministic, high-contrast Apple Wallet-style SVG QR matrix
 * seeded by the HMAC-signed ticketCode.
 */
export function TicketQrPass({ ticketCode, eventName, tickets }: TicketQrPassProps) {
  const size = 13;
  const cells: boolean[][] = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (__, c) => {
      // Finder corners
      const inTopLeft = r < 3 && c < 3;
      const inTopRight = r < 3 && c >= size - 3;
      const inBottomLeft = r >= size - 3 && c < 3;
      if (inTopLeft || inTopRight || inBottomLeft) return true;

      const idx = (r * size + c) % ticketCode.length;
      return (ticketCode.charCodeAt(idx) + r * 7 + c * 11) % 2 === 0;
    })
  );

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
      <svg
        width="76"
        height="76"
        viewBox={`0 0 ${size} ${size}`}
        className="shrink-0 rounded-lg bg-white p-1 ring-1 ring-slate-200"
        aria-label={`QR pass for ${ticketCode}`}
      >
        {cells.map((row, r) =>
          row.map((filled, c) =>
            filled ? (
              <rect
                key={`${r}-${c}`}
                x={c}
                y={r}
                width="0.88"
                height="0.88"
                rx="0.15"
                fill="#111827"
              />
            ) : null
          )
        )}
      </svg>
      <div className="min-w-0 flex-1 text-left">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Verified E-Ticket Pass
        </p>
        <p className="truncate text-xs font-bold text-slate-900">{eventName}</p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          {tickets} {tickets === 1 ? 'Admit' : 'Admits'}
        </p>
        <code className="mt-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
          {ticketCode}
        </code>
      </div>
    </div>
  );
}
