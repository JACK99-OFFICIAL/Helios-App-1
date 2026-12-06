import { Calendar, Image as ImageIcon, Plus } from 'lucide-react';
import { resolveUrl } from '../api';
import { MEMBER_COLORS, SERVICE_MAP, STATUSES, getInitials } from '../constants';

export function KanbanView({
  events,
  members,
  onSelectEvent,
  onUpdateEvent,
  onCreateInStatus,
}) {
  const memberMap = Object.fromEntries(members.map((m) => [m.id, m]));

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {STATUSES.map((status) => {
        const columnEvents = events.filter((ev) => ev.status === status.name);
        return (
          <div
            key={status.name}
            className="flex min-h-[420px] flex-col rounded-2xl border border-slate-200 bg-slate-100/70 p-3"
          >
            <div
              className={`mb-3 flex items-center justify-between rounded-xl border px-3 py-2 ${status.headerBg}`}
            >
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${status.dot}`} />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  {status.name}
                </span>
              </div>
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold text-slate-600">
                {columnEvents.length}
              </span>
            </div>

            <div className="flex-1 space-y-3">
              {columnEvents.map((ev) => {
                const firstImage = (ev.proofs || []).find((p) =>
                  p.mimeType?.startsWith('image/')
                );
                return (
                  <div
                    key={ev.id}
                    onClick={() => onSelectEvent(ev.id)}
                    className="cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white p-3 shadow-xs transition hover:border-amber-300 hover:shadow-md"
                  >
                    {firstImage && (
                      <div className="mb-2.5 aspect-video overflow-hidden rounded-lg bg-slate-100">
                        <img
                          src={resolveUrl(firstImage.url)}
                          alt={ev.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}

                    <h4 className="font-semibold text-slate-900">{ev.name}</h4>

                    <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {ev.date || 'No date'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ImageIcon className="h-3 w-3" />
                        {ev.proofs?.length || 0} proofs
                      </span>
                    </div>

                    {ev.services.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {ev.services.map((srv) => (
                          <span
                            key={srv}
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                              SERVICE_MAP[srv]?.pill || 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {srv}
                          </span>
                        ))}
                      </div>
                    )}

                    <div
                      className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex -space-x-1.5">
                        {ev.attendees.slice(0, 5).map((id) => {
                          const m = memberMap[id];
                          if (!m) return null;
                          const colorClass = MEMBER_COLORS[m.color] || MEMBER_COLORS.amber;
                          return (
                            <span
                              key={id}
                              title={`${m.name} (${m.role})`}
                              className={`flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[10px] font-bold ${colorClass}`}
                            >
                              {getInitials(m.name)}
                            </span>
                          );
                        })}
                        {ev.attendees.length > 5 && (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-[10px] font-bold text-slate-700">
                            +{ev.attendees.length - 5}
                          </span>
                        )}
                      </div>

                      <select
                        value={ev.status}
                        onChange={(e) => onUpdateEvent(ev.id, { status: e.target.value })}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 outline-none"
                      >
                        {STATUSES.map((st) => (
                          <option key={st.name} value={st.name}>
                            {st.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onCreateInStatus(status.name)}
              className="mt-3 inline-flex items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 py-2 text-xs font-medium text-slate-500 hover:border-amber-400 hover:bg-white hover:text-amber-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add to {status.name}
            </button>
          </div>
        );
      })}
    </div>
  );
}
