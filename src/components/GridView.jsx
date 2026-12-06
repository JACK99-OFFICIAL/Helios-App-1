import { ArrowUpRight } from 'lucide-react';
import { STATUSES, STATUS_MAP } from '../constants';

export function GridView({ events, onSelectEvent }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-slate-200 bg-slate-50/90 px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 sm:px-5">
        <span>Event Name</span>
        <span className="pr-1 text-right">Delivery Status</span>
      </div>

      {events.length > 0 ? (
        <div className="divide-y divide-slate-100">
          {events.map((event) => {
            const status = STATUS_MAP[event.status] || STATUSES[0];
            return (
              <button
                key={event.id}
                type="button"
                onClick={() => onSelectEvent(event.id)}
                className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 text-left transition hover:bg-amber-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-400 sm:px-5 sm:py-4"
                aria-label={`Open ${event.name}, status ${event.status}`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="truncate text-sm font-semibold text-slate-800 group-hover:text-amber-800 sm:text-[15px]">
                    {event.name}
                  </span>
                  <ArrowUpRight className="hidden h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:text-amber-600 sm:block" />
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold sm:text-xs ${status.pill}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} aria-hidden="true" />
                  {event.status || 'Upcoming'}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="px-4 py-12 text-center text-sm text-slate-400">
          No events match the current filters.
        </div>
      )}
    </section>
  );
}
