import { useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, Search, Table2 } from 'lucide-react';
import { SERVICE_MAP, STATUSES, STATUS_MAP } from '../constants';

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

function attachmentSummary(event) {
  const proofs = event.proofs || [];
  if (proofs.length) {
    const names = proofs.slice(0, 2).map((proof) => proof.originalName || 'Attachment');
    return `${names.join(', ')}${proofs.length > 2 ? ` +${proofs.length - 2}` : ''}`;
  }
  if (event.deliveryLink) return 'Delivery link added';
  return 'No attachments';
}

function resolveMemberNames(ids = [], members = []) {
  return ids
    .map((id) => members.find((member) => member.id === id)?.name)
    .filter(Boolean);
}

function VerticalFieldBox({ label, children }) {
  return (
    <div className="px-4 py-3">
      <div className="text-[10px] font-semibold uppercase tracking-[0.11em] text-slate-400">
        {label}
      </div>
      <div className="mt-1 text-xs text-slate-700">{children}</div>
    </div>
  );
}

export function EventPreviewTable({ events, members, onBack, onSelectEvent }) {
  const [search, setSearch] = useState('');
  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return events;
    return events.filter((event) => {
      const crew = resolveMemberNames(event.attendees, members).join(' ');
      const leads = resolveMemberNames(event.leads, members).join(' ');
      return [event.name, event.status, event.notes, crew, leads, ...(event.services || [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [events, members, search]);

  return (
    <main className="min-h-[100dvh] bg-slate-50 pb-[max(16px,env(safe-area-inset-bottom))] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-3 py-3 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            aria-label="Back to HELIOS event grid"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Table2 className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-slate-900">Events</h1>
              <p className="text-[11px] text-slate-500">{events.length} records · HELIOS Studio DB</p>
            </div>
          </div>
          <label className="relative hidden w-56 sm:block">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search records"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-8 pr-2 text-xs outline-none focus:border-amber-400"
            />
          </label>
        </div>
        <div className="px-3 pb-3 sm:hidden">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search event, crew, or service"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-amber-400"
            />
          </label>
        </div>
      </header>

      <section className="mx-auto max-w-[1440px] px-3 py-4 sm:px-6 sm:py-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">Event collection</h2>
            <p className="mt-0.5 text-[11px] text-slate-500">Select a record to open its event details.</p>
          </div>
          <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-500">
            {filteredEvents.length} {filteredEvents.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {filteredEvents.length > 0 ? (
          <div className="space-y-4">
            {filteredEvents.map((event) => {
              const status = STATUS_MAP[event.status] || STATUSES[0];
              const crewNames = resolveMemberNames(event.attendees, members);
              const leadNames = resolveMemberNames(event.leads, members);
              const services = event.services || [];

              return (
                <div
                  key={event.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Open event record ${event.name}`}
                  onClick={() => onSelectEvent(event.id)}
                  onKeyDown={(keyEvent) => {
                    if (keyEvent.key === 'Enter' || keyEvent.key === ' ') {
                      keyEvent.preventDefault();
                      onSelectEvent(event.id);
                    }
                  }}
                  className="cursor-pointer divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm outline-none transition hover:border-amber-300 hover:bg-amber-50/20 focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <VerticalFieldBox label="Event Name">
                    <span className="text-sm font-semibold text-slate-900">
                      {event.name || 'Untitled event'}
                    </span>
                  </VerticalFieldBox>

                  <VerticalFieldBox label="Event Date">
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                      <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                      {formatDate(event.date)}
                    </span>
                  </VerticalFieldBox>

                  <VerticalFieldBox label="Assigned Crew">
                    {crewNames.length ? (
                      <span className="text-slate-700">{crewNames.join(', ')}</span>
                    ) : (
                      <span className="text-slate-400">Unassigned</span>
                    )}
                  </VerticalFieldBox>

                  <VerticalFieldBox label="Assigned Lead">
                    {leadNames.length ? (
                      <span className="font-medium text-slate-800">{leadNames.join(', ')}</span>
                    ) : (
                      <span className="text-slate-400">Unassigned</span>
                    )}
                  </VerticalFieldBox>

                  <VerticalFieldBox label="Delivery Status">
                    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${status.pill}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                      {event.status || 'Upcoming'}
                    </span>
                  </VerticalFieldBox>

                  <VerticalFieldBox label="Services">
                    <div className="flex flex-wrap gap-1.5">
                      {services.length ? (
                        services.map((service) => {
                          const style = SERVICE_MAP[service];
                          return (
                            <span
                              key={service}
                              className={`rounded-md border px-2 py-0.5 text-[11px] ${style?.pill || 'border-slate-200 bg-slate-50 text-slate-600'}`}
                            >
                              {service}
                            </span>
                          );
                        })
                      ) : (
                        <span className="text-slate-400">No services</span>
                      )}
                    </div>
                  </VerticalFieldBox>

                  <VerticalFieldBox label="Photo Proofs">
                    <span>{event.proofs?.length || 0} files</span>
                  </VerticalFieldBox>

                  <VerticalFieldBox label="Attachment Summary">
                    <span className="text-slate-600">{attachmentSummary(event)}</span>
                  </VerticalFieldBox>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-12 text-center text-sm text-slate-400 shadow-sm">
            {search ? 'No records match your search.' : 'No events yet.'}
          </div>
        )}
      </section>
    </main>
  );
}
