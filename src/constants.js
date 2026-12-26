export const SERVICES = [
  {
    name: 'Videography',
    pill: 'bg-amber-100 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
  },
  {
    name: 'Photography',
    pill: 'bg-rose-100 text-rose-800 border-rose-200',
    dot: 'bg-rose-500',
  },
  {
    name: 'Editing',
    pill: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    dot: 'bg-indigo-500',
  },
  {
    name: 'Documentation',
    pill: 'bg-sky-100 text-sky-800 border-sky-200',
    dot: 'bg-sky-500',
  },
  {
    name: 'Poster Design',
    pill: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500',
  },
];

export const SERVICE_MAP = Object.fromEntries(SERVICES.map((s) => [s.name, s]));

export const STATUSES = [
  {
    name: 'Upcoming',
    pill: 'bg-slate-100 text-slate-700 border-slate-200',
    headerBg: 'bg-slate-100 border-slate-200',
    dot: 'bg-slate-400',
  },
  {
    name: 'Captured',
    pill: 'bg-sky-100 text-sky-800 border-sky-200',
    headerBg: 'bg-sky-50 border-sky-200',
    dot: 'bg-sky-500',
  },
  {
    name: 'Editing',
    pill: 'bg-amber-100 text-amber-800 border-amber-200',
    headerBg: 'bg-amber-50 border-amber-200',
    dot: 'bg-amber-500',
  },
  {
    name: 'Delivered',
    pill: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    headerBg: 'bg-emerald-50 border-emerald-200',
    dot: 'bg-emerald-500',
  },
];

export const STATUS_MAP = Object.fromEntries(STATUSES.map((s) => [s.name, s]));

export const MEMBER_COLORS = {
  amber: 'bg-amber-100 text-amber-800 border-amber-200',
  rose: 'bg-rose-100 text-rose-800 border-rose-200',
  indigo: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  sky: 'bg-sky-100 text-sky-800 border-sky-200',
  violet: 'bg-violet-100 text-violet-800 border-violet-200',
  orange: 'bg-orange-100 text-orange-800 border-orange-200',
  teal: 'bg-teal-100 text-teal-800 border-teal-200',
};

export const MEMBER_COLOR_KEYS = Object.keys(MEMBER_COLORS);

export const ROLES = [
  'Faculty Coordinator',
  'President',
  'Vice President',
  'Secretary',
  'Join Secretary',
  'HR ( Human Resources )',
  'PRO (Public Relations Officer)',
  'Event Management',
  'Event Coordinators',
  'Innovation & Stretegy',
  'OD Coordinator',
  'Report Head',
  'Editor Lead',
  'Editor',
  'Poster Designer',
  'Photography Head',
  'Photographer',
  'Videography Head',
  'Videographer',
  'Club Member',
];

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || '?';
}
