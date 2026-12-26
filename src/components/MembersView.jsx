import { useState } from 'react';
import { Calendar, CheckCircle2, Filter, Plus, Trash2, UserPlus } from 'lucide-react';
import { MEMBER_COLORS, MEMBER_COLOR_KEYS, ROLES, getInitials } from '../constants';

export function MembersView({ members, events, onCreateMember, onDeleteMember, onFilterByMember }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState(ROLES[0]);
  const [contact, setContact] = useState('');
  const [color, setColor] = useState('amber');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onCreateMember({
      name: name.trim(),
      role,
      contact: contact.trim(),
      color,
    });
    setName('');
    setContact('');
    const nextIdx = (MEMBER_COLOR_KEYS.indexOf(color) + 1) % MEMBER_COLOR_KEYS.length;
    setColor(MEMBER_COLOR_KEYS[nextIdx]);
  };

  return (
    <div className="space-y-6">
      {/* Add Member Bar */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
          <UserPlus className="h-4 w-4 text-amber-600" />
          Add HELIOS Crew Member
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name (e.g. Vignesh M)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-400 sm:col-span-4"
            required
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-400 sm:col-span-3"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Year / Dept / Phone"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-400 sm:col-span-3"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 sm:col-span-2"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </div>
      </form>

      {/* Member Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((member) => {
          const attendedEvents = events.filter(
            (ev) => (ev.attendees || []).includes(member.id) || (ev.leads || []).includes(member.id)
          );
          const deliveredCount = attendedEvents.filter((ev) => ev.status === 'Delivered').length;
          const badgeStyle = MEMBER_COLORS[member.color] || MEMBER_COLORS.amber;

          return (
            <div
              key={member.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-full border text-sm font-bold ${badgeStyle}`}
                    >
                      {getInitials(member.name)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">{member.name}</h3>
                      <p className="text-xs font-medium text-slate-500">{member.role}</p>
                      {member.contact && (
                        <p className="text-[11px] text-slate-400">{member.contact}</p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteMember(member.id)}
                    className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600"
                    title="Remove member"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <Calendar className="h-3.5 w-3.5 text-amber-600" />
                    <span>
                      <strong className="text-slate-900">{attendedEvents.length}</strong> events
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>
                      <strong className="text-slate-900">{deliveredCount}</strong> delivered
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="truncate text-[11px] text-slate-400">
                  {attendedEvents[0] ? `Latest: ${attendedEvents[0].name}` : 'No events tagged yet'}
                </span>
                <button
                  type="button"
                  onClick={() => onFilterByMember(member.id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-amber-700 hover:bg-amber-50"
                >
                  <Filter className="h-3 w-3" />
                  View Events
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
