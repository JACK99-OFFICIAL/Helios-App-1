import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Camera,
  Download,
  Image as ImageIcon,
  Kanban,
  LayoutGrid,
  LogOut,
  Plus,
  Search,
  Table2,
  Users,
  X,
} from 'lucide-react';
import { api, getStoredToken } from './api';
import { SERVICES, STATUSES, getInitials } from './constants';
import { AuthPage } from './components/AuthPage';
import { EventDrawer } from './components/EventDrawer';
import { EventPreviewTable } from './components/EventPreviewTable';
import { GalleryView } from './components/GalleryView';
import { GridView } from './components/GridView';
import { KanbanView } from './components/KanbanView';
import { Lightbox } from './components/Lightbox';
import { LoadingScreen } from './components/LoadingScreen';
import { HeliosLogo } from './components/HeliosLogo';
import { MembersView } from './components/MembersView';
import { NewEventModal } from './components/NewEventModal';

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [events, setEvents] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('grid'); // 'grid' | 'kanban' | 'gallery' | 'members'
  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [memberFilter, setMemberFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('date_desc');

  const [selectedEventId, setSelectedEventId] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [newModalStatus, setNewModalStatus] = useState(null);
  const [lightboxState, setLightboxState] = useState(null);

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getData();
      setEvents(data.events || []);
      setMembers(data.members || []);
    } catch (err) {
      if (err.status === 401) {
        setUser(null);
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!getStoredToken()) {
      setAuthChecking(false);
      return;
    }

    api
      .getMe()
      .then((res) => {
        setUser(res.user);
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => {
        setAuthChecking(false);
      });
  }, []);

  useEffect(() => {
    if (user) {
      loadWorkspaceData();
    }
  }, [user, loadWorkspaceData]);

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    setEvents([]);
    setMembers([]);
    setSelectedEventId(null);
    setPreviewOpen(false);
  };

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || null,
    [events, selectedEventId]
  );

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = events.filter((ev) => {
      if (serviceFilter !== 'ALL' && !ev.services.includes(serviceFilter)) return false;
      if (statusFilter !== 'ALL' && ev.status !== statusFilter) return false;
      if (
        memberFilter !== 'ALL' &&
        !ev.attendees.includes(memberFilter) &&
        !(ev.leads || []).includes(memberFilter)
      ) {
        return false;
      }
      if (!q) return true;

      const attendeeNames = [...ev.attendees, ...(ev.leads || [])]
        .map((id) => members.find((m) => m.id === id)?.name || '')
        .join(' ');
      return (
        ev.name.toLowerCase().includes(q) ||
        (ev.notes || '').toLowerCase().includes(q) ||
        ev.services.join(' ').toLowerCase().includes(q) ||
        attendeeNames.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'date_desc') return (b.date || '').localeCompare(a.date || '');
      if (sortBy === 'date_asc') return (a.date || '').localeCompare(b.date || '');
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      return 0;
    });
  }, [events, members, search, serviceFilter, statusFilter, memberFilter, sortBy]);

  const stats = useMemo(() => {
    const delivered = events.filter((e) => e.status === 'Delivered').length;
    const totalProofs = events.reduce((sum, e) => sum + (e.proofs?.length || 0), 0);
    return {
      totalEvents: events.length,
      delivered,
      totalProofs,
    };
  }, [events]);

  if (authChecking) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <AuthPage onAuthenticated={(authedUser) => setUser(authedUser)} />;
  }

  const handleCreateEvent = async (payload, files = []) => {
    let created = await api.createEvent(payload);
    if (files.length > 0) {
      created = await api.uploadProofs(created.id, files);
    }
    setEvents((prev) => [created, ...prev]);
    return created;
  };

  const handleUpdateEvent = async (id, patch) => {
    setEvents((prev) => prev.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev)));
    try {
      const updated = await api.updateEvent(id, patch);
      setEvents((prev) => prev.map((ev) => (ev.id === id ? updated : ev)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteEvent = async (id) => {
    await api.deleteEvent(id);
    setEvents((prev) => prev.filter((ev) => ev.id !== id));
    if (selectedEventId === id) setSelectedEventId(null);
  };

  const handleUploadProofs = async (eventId, files) => {
    const updated = await api.uploadProofs(eventId, files);
    setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)));
  };

  const handleDeleteProof = async (eventId, proofId) => {
    const updated = await api.deleteProof(eventId, proofId);
    setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)));
  };

  const handleCreateMember = async (payload) => {
    const created = await api.createMember(payload);
    setMembers((prev) => [...prev, created]);
    return created;
  };

  const handleDeleteMember = async (id) => {
    await api.deleteMember(id);
    setMembers((prev) => prev.filter((m) => m.id !== id));
    setEvents((prev) =>
      prev.map((ev) => ({
        ...ev,
        attendees: ev.attendees.filter((a) => a !== id),
        leads: (ev.leads || []).filter((a) => a !== id),
      }))
    );
    if (memberFilter === id) setMemberFilter('ALL');
  };

  const hasActiveFilters =
    search || serviceFilter !== 'ALL' || statusFilter !== 'ALL' || memberFilter !== 'ALL';

  const tabs = [
    { id: 'grid', label: 'Grid Table', shortLabel: 'Grid', icon: Table2 },
    { id: 'kanban', label: 'Board', shortLabel: 'Board', icon: Kanban },
    { id: 'gallery', label: 'Proof Gallery', shortLabel: 'Gallery', icon: LayoutGrid },
    { id: 'members', label: `Crew (${members.length})`, shortLabel: 'Crew', icon: Users },
  ];

  return (
    <div className={previewOpen ? 'min-h-[100dvh] bg-slate-50 text-slate-900' : 'min-h-screen bg-slate-50 pb-20 text-slate-900 md:pb-8'}>
      {previewOpen ? (
        <EventPreviewTable
          events={events}
          members={members}
          onBack={() => {
            setSelectedEventId(null);
            setPreviewOpen(false);
          }}
          onSelectEvent={setSelectedEventId}
        />
      ) : (
        <>
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-950 p-1 shadow-sm sm:h-10 sm:w-10">
              <HeliosLogo className="h-full w-full" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                  HELIOS
                </h1>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  Studio DB
                </span>
              </div>
              <p className="hidden text-xs text-slate-500 sm:block">
                Videography • Photography • Editing • Documentation • Poster Design
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* User Account Badge */}
            <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 sm:flex">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-slate-950">
                  {getInitials(user.name)}
                </span>
              )}
              <div className="leading-tight">
                <p className="text-xs font-semibold text-slate-800">{user.name}</p>
                <p className="text-[10px] text-slate-500">
                  {user.isHeliosMember ? 'HELIOS Member' : 'Guest'}
                </p>
              </div>
            </div>

            <a
              href={api.getExportCsvUrl()}
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </a>

            <button
              type="button"
              onClick={() => setNewModalStatus('Upcoming')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-xs hover:bg-amber-400 sm:px-4"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">New Event</span>
              <span className="sm:hidden">Add</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 sm:px-2.5"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden md:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Summary Strip + Desktop View Switcher */}
        <div className="border-t border-slate-100 bg-slate-50/70">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
            <nav className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 md:flex">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex w-full items-center justify-between gap-2 text-xs text-slate-600 md:w-auto md:justify-end">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 ring-1 ring-slate-200">
                  <Camera className="h-3.5 w-3.5 text-amber-600" />
                  <strong className="text-slate-900">{stats.totalEvents}</strong> Events
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 ring-1 ring-slate-200">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <strong className="text-slate-900">{stats.delivered}</strong> Delivered
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 ring-1 ring-slate-200">
                  <ImageIcon className="h-3.5 w-3.5 text-rose-500" />
                  <strong className="text-slate-900">{stats.totalProofs}</strong> Proofs
                </span>
              </div>

              <span className="text-[11px] font-medium text-slate-500 sm:hidden">
                {user.name} • {user.isHeliosMember ? 'HELIOS' : 'Guest'}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6 sm:py-5">
        {error && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
            <span>{error}</span>
            <button onClick={() => setError('')} className="rounded p-1 hover:bg-rose-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Filter Bar */}
        {activeTab !== 'members' && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-auto sm:min-w-[220px] sm:flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search event, crew, or notes..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 sm:py-2"
              />
            </div>

            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-amber-400"
            >
              <option value="ALL">All Services</option>
              {SERVICES.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-amber-400"
            >
              <option value="ALL">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-amber-400"
            >
              <option value="ALL">All Crew</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  Attended: {m.name}
                </option>
              ))}
            </select>

            <div className="ml-auto flex items-center gap-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setServiceFilter('ALL');
                    setStatusFilter('ALL');
                    setMemberFilter('ALL');
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}

              <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600">
                <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-transparent font-medium text-slate-700 outline-none"
                >
                  <option value="date_desc">Newest First</option>
                  <option value="date_asc">Oldest First</option>
                  <option value="name_asc">Name (A-Z)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
            Loading HELIOS SQLite Database...
          </div>
        ) : (
          <>
            {activeTab === 'grid' && (
              <GridView
                events={filteredEvents}
                members={members}
                onSelectEvent={() => setPreviewOpen(true)}
                onCreateEvent={handleCreateEvent}
                onUpdateEvent={handleUpdateEvent}
                onUploadProofs={handleUploadProofs}
                onCreateMember={handleCreateMember}
                onOpenLightbox={(proofs, index) => setLightboxState({ proofs, index })}
              />
            )}

            {activeTab === 'kanban' && (
              <KanbanView
                events={filteredEvents}
                members={members}
                onSelectEvent={setSelectedEventId}
                onUpdateEvent={handleUpdateEvent}
                onCreateInStatus={(statusName) => setNewModalStatus(statusName)}
              />
            )}

            {activeTab === 'gallery' && (
              <GalleryView
                events={filteredEvents}
                members={members}
                onSelectEvent={setSelectedEventId}
                onUploadProofs={handleUploadProofs}
                onOpenLightbox={(proofs, index) => setLightboxState({ proofs, index })}
              />
            )}

            {activeTab === 'members' && (
              <MembersView
                members={members}
                events={events}
                onCreateMember={handleCreateMember}
                onDeleteMember={handleDeleteMember}
                onFilterByMember={(id) => {
                  setMemberFilter(id);
                  setActiveTab('grid');
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (iOS & Android style) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 px-2 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-semibold ${
                active ? 'text-amber-600' : 'text-slate-500'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{tab.shortLabel}</span>
            </button>
          );
        })}
      </nav>
        </>
      )}

      {/* Slide-over Record Detail Drawer */}
      <EventDrawer
        event={selectedEvent}
        members={members}
        onClose={() => setSelectedEventId(null)}
        onUpdateEvent={handleUpdateEvent}
        onDeleteEvent={handleDeleteEvent}
        onUploadProofs={handleUploadProofs}
        onDeleteProof={handleDeleteProof}
        onCreateMember={handleCreateMember}
        onOpenLightbox={(proofs, index) => setLightboxState({ proofs, index })}
      />

      {/* New Event Modal */}
      {newModalStatus && (
        <NewEventModal
          initialStatus={newModalStatus}
          members={members}
          onClose={() => setNewModalStatus(null)}
          onCreate={handleCreateEvent}
        />
      )}

      {/* Photo Proof Lightbox */}
      {lightboxState && (
        <Lightbox
          proofs={lightboxState.proofs}
          index={lightboxState.index}
          onClose={() => setLightboxState(null)}
          onChangeIndex={(index) => setLightboxState((prev) => ({ ...prev, index }))}
        />
      )}
    </div>
  );
}
