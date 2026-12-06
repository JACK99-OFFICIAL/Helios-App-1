import { Calendar, Camera, ExternalLink, ImagePlus } from 'lucide-react';
import { resolveUrl } from '../api';
import { MEMBER_COLORS, SERVICE_MAP, STATUS_MAP, STATUSES, getInitials } from '../constants';

export function GalleryView({ events, members, onSelectEvent, onUploadProofs, onOpenLightbox }) {
  const memberMap = Object.fromEntries(members.map((m) => [m.id, m]));

  if (events.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-400">
        No events match the current filters.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((ev) => {
        const firstImage = (ev.proofs || []).find((p) => p.mimeType?.startsWith('image/'));
        const statusMeta = STATUS_MAP[ev.status] || STATUSES[0];

        return (
          <div
            key={ev.id}
            className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:border-amber-300 hover:shadow-md"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
              {firstImage ? (
                <img
                  src={resolveUrl(firstImage.url)}
                  alt={ev.name}
                  onClick={() => onOpenLightbox(ev.proofs, 0)}
                  className="h-full w-full cursor-pointer object-cover transition duration-300 group-hover:scale-105"
                />
              ) : (
                <div
                  onClick={() => onSelectEvent(ev.id)}
                  className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-800 via-slate-900 to-amber-950 text-slate-300"
                >
                  <Camera className="h-8 w-8 text-amber-400/80" />
                  <span className="text-xs font-medium text-slate-400">
                    No photo proof uploaded yet
                  </span>
                </div>
              )}

              <span
                className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium shadow-xs ${statusMeta.pill}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
                {ev.status}
              </span>

              <label
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-3 right-3 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-950/75 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-xs hover:bg-slate-950"
              >
                <ImagePlus className="h-3.5 w-3.5 text-amber-400" />
                Upload Proof ({ev.proofs?.length || 0})
                <input
                  type="file"
                  multiple
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      onUploadProofs(ev.id, Array.from(e.target.files));
                      e.target.value = '';
                    }
                  }}
                />
              </label>
            </div>

            <div
              onClick={() => onSelectEvent(ev.id)}
              className="flex flex-1 cursor-pointer flex-col justify-between p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-slate-900 group-hover:text-amber-700">
                    {ev.name}
                  </h3>
                  {ev.deliveryLink && (
                    <a
                      href={ev.deliveryLink}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-amber-700"
                      title="Open delivery link"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>

                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {ev.date || 'Date not set'}
                </p>

                {ev.services.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {ev.services.map((srv) => (
                      <span
                        key={srv}
                        className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                          SERVICE_MAP[srv]?.pill || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {srv}
                      </span>
                    ))}
                  </div>
                )}

                {ev.notes && (
                  <p className="mt-2.5 line-clamp-2 text-xs text-slate-600">{ev.notes}</p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <div className="flex flex-wrap gap-1">
                  {ev.attendees.length > 0 ? (
                    ev.attendees.slice(0, 3).map((id) => {
                      const m = memberMap[id];
                      if (!m) return null;
                      const colorClass = MEMBER_COLORS[m.color] || MEMBER_COLORS.amber;
                      return (
                        <span
                          key={id}
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${colorClass}`}
                        >
                          {getInitials(m.name)} • {m.name.split(' ')[0]}
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-[11px] text-slate-400">No crew tagged</span>
                  )}
                  {ev.attendees.length > 3 && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      +{ev.attendees.length - 3}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
