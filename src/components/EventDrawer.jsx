import { useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ExternalLink,
  FileText,
  ImagePlus,
  Link as LinkIcon,
  Plus,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { resolveUrl } from '../api';
import {
  MEMBER_COLORS,
  MEMBER_COLOR_KEYS,
  ROLES,
  SERVICES,
  STATUSES,
  getInitials,
} from '../constants';

function MemberTagSection({ title, selectedIds, members, onToggle, onQuickAdd }) {
  const [showQuickMember, setShowQuickMember] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState(ROLES[0]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    await onQuickAdd({ name: newMemberName.trim(), role: newMemberRole });
    setNewMemberName('');
    setShowQuickMember(false);
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <Users className="h-3.5 w-3.5" />
          {title} ({selectedIds.length})
        </label>
        <button
          type="button"
          onClick={() => setShowQuickMember((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:text-amber-800"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Club Member
        </button>
      </div>

      {showQuickMember && (
        <form
          onSubmit={handleSubmit}
          className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/60 p-2.5"
        >
          <input
            type="text"
            value={newMemberName}
            onChange={(e) => setNewMemberName(e.target.value)}
            placeholder="Member name..."
            className="min-w-[140px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-amber-400"
          />
          <select
            value={newMemberRole}
            onChange={(e) => setNewMemberRole(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
          >
            Add & Tag
          </button>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {members.map((m) => {
          const selected = selectedIds.includes(m.id);
          const colorClass = MEMBER_COLORS[m.color] || MEMBER_COLORS.amber;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onToggle(m.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                selected
                  ? `${colorClass} ring-2 ring-amber-400/40`
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/80 text-[10px] font-bold">
                {getInitials(m.name)}
              </span>
              <span>{m.name}</span>
              <span className="text-[10px] opacity-70">• {m.role}</span>
              {selected && <Check className="h-3.5 w-3.5" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function EventDrawer({
  event,
  members,
  onClose,
  onUpdateEvent,
  onDeleteEvent,
  onUploadProofs,
  onDeleteProof,
  onCreateMember,
  onOpenLightbox,
}) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!event) return null;

  const leads = event.leads || [];

  const toggleService = (serviceName) => {
    const exists = event.services.includes(serviceName);
    const next = exists
      ? event.services.filter((s) => s !== serviceName)
      : [...event.services, serviceName];
    onUpdateEvent(event.id, { services: next });
  };

  const toggleMemberField = (field, currentIds, memberId) => {
    const exists = currentIds.includes(memberId);
    const next = exists
      ? currentIds.filter((id) => id !== memberId)
      : [...currentIds, memberId];
    onUpdateEvent(event.id, { [field]: next });
  };

  const handleFiles = async (fileList) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    try {
      await onUploadProofs(event.id, Array.from(fileList));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleQuickAddMemberFor = async (field, currentIds, { name, role }) => {
    const color = MEMBER_COLOR_KEYS[members.length % MEMBER_COLOR_KEYS.length];
    const created = await onCreateMember({
      name,
      role,
      color,
      contact: '',
    });
    if (created?.id) {
      onUpdateEvent(event.id, { [field]: [...currentIds, created.id] });
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40 backdrop-blur-[1px]" onClick={onClose}>
      <aside
        className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-400">
            <span className="inline-block h-2 w-2 rounded-full bg-amber-500" />
            Event Record
          </div>
          <div className="flex items-center gap-2">
            {!confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-lg bg-rose-50 px-2 py-1">
                <span className="text-xs font-medium text-rose-700">Delete event?</span>
                <button
                  onClick={() => onDeleteEvent(event.id)}
                  className="rounded bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Confirm
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="rounded px-1.5 py-0.5 text-xs text-slate-600 hover:bg-white"
                >
                  Cancel
                </button>
              </div>
            )}
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close drawer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Event Name */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Event Name
            </label>
            <input
              type="text"
              value={event.name}
              onChange={(e) => onUpdateEvent(event.id, { name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-lg font-semibold text-slate-900 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
              placeholder="Enter event name..."
            />
          </div>

          {/* Date & Status */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                Event Date
              </label>
              <input
                type="date"
                value={event.date || ''}
                onChange={(e) => onUpdateEvent(event.id, { date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Delivery Status
              </label>
              <div className="flex flex-wrap gap-1.5">
                {STATUSES.map((st) => {
                  const active = event.status === st.name;
                  return (
                    <button
                      key={st.name}
                      type="button"
                      onClick={() => onUpdateEvent(event.id, { status: st.name })}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                        active
                          ? `${st.pill} ring-2 ring-amber-400/50`
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                      {st.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Services / Work Done */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              HELIOS Services Covered
            </label>
            <div className="flex flex-wrap gap-2">
              {SERVICES.map((srv) => {
                const selected = event.services.includes(srv.name);
                return (
                  <button
                    key={srv.name}
                    type="button"
                    onClick={() => toggleService(srv.name)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      selected
                        ? srv.pill
                        : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${srv.dot}`} />
                    {srv.name}
                    {selected && <Check className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Who Attended */}
          <MemberTagSection
            title="Who Attended"
            selectedIds={event.attendees}
            members={members}
            onToggle={(memberId) => toggleMemberField('attendees', event.attendees, memberId)}
            onQuickAdd={(data) => handleQuickAddMemberFor('attendees', event.attendees, data)}
          />

          {/* Who Lead */}
          <MemberTagSection
            title="Who Lead"
            selectedIds={leads}
            members={members}
            onToggle={(memberId) => toggleMemberField('leads', leads, memberId)}
            onQuickAdd={(data) => handleQuickAddMemberFor('leads', leads, data)}
          />

          {/* Photo Proof Upload */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <ImagePlus className="h-3.5 w-3.5" />
                Photo Proof & Deliverables ({event.proofs?.length || 0})
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Uploading...' : 'Upload Proof'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`mb-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition ${
                dragActive
                  ? 'border-amber-500 bg-amber-50'
                  : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100/70'
              }`}
            >
              <Upload className="mb-1.5 h-6 w-6 text-slate-400" />
              <p className="text-xs font-medium text-slate-700">
                Drag & drop photo proofs, screenshots, or event posters here
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Supports PNG, JPG, WEBP, PDF (up to 25MB each)
              </p>
            </div>

            {event.proofs && event.proofs.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {event.proofs.map((proof, idx) => {
                  const isPdf =
                    proof.mimeType === 'application/pdf' ||
                    proof.originalName?.toLowerCase().endsWith('.pdf');
                  return (
                    <div
                      key={proof.id}
                      className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenLightbox(event.proofs, idx)}
                        className="block aspect-video w-full overflow-hidden text-left"
                      >
                        {isPdf ? (
                          <div className="flex h-full flex-col items-center justify-center gap-1 bg-slate-800 p-2 text-white">
                            <FileText className="h-7 w-7 text-amber-400" />
                            <span className="line-clamp-1 text-[10px]">{proof.originalName}</span>
                          </div>
                        ) : (
                          <img
                            src={resolveUrl(proof.url)}
                            alt={proof.originalName}
                            className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                          />
                        )}
                      </button>
                      <div className="flex items-center justify-between bg-white px-2 py-1.5">
                        <span className="truncate text-[11px] text-slate-600">
                          {proof.originalName}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteProof(event.id, proof.id)}
                          className="ml-1 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete proof"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Delivery Link */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <LinkIcon className="h-3.5 w-3.5" />
              Drive / Output Delivery Link
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={event.deliveryLink || ''}
                onChange={(e) => onUpdateEvent(event.id, { deliveryLink: e.target.value })}
                placeholder="https://drive.google.com/drive/folders/..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
              />
              {event.deliveryLink && (
                <a
                  href={event.deliveryLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Open
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Deliverables & Documentation Notes
            </label>
            <textarea
              rows={4}
              value={event.notes || ''}
              onChange={(e) => onUpdateEvent(event.id, { notes: e.target.value })}
              placeholder="Write what videos/photos/posters were delivered, who received them, camera gear used..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
            />
          </div>
        </div>
      </aside>
    </div>
  );
}
