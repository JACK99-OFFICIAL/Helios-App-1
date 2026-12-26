import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
export const SQLITE_PATH = path.join(DATA_DIR, 'helios.db');
const LEGACY_JSON_PATH = path.join(DATA_DIR, 'db.json');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(SQLITE_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    dob TEXT DEFAULT '',
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT,
    is_helios_member INTEGER NOT NULL DEFAULT 0,
    auth_provider TEXT NOT NULL DEFAULT 'local',
    google_sub TEXT,
    avatar_url TEXT DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS members (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT 'amber',
    contact TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    date TEXT NOT NULL DEFAULT '',
    services_json TEXT NOT NULL DEFAULT '[]',
    attendees_json TEXT NOT NULL DEFAULT '[]',
    leads_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'Upcoming',
    delivery_link TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_by TEXT DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS event_proofs (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL,
    filename TEXT NOT NULL,
    original_name TEXT NOT NULL,
    mime_type TEXT NOT NULL DEFAULT '',
    size INTEGER NOT NULL DEFAULT 0,
    url TEXT NOT NULL,
    uploaded_at TEXT NOT NULL,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
  );
`);

const eventColumns = db.prepare('PRAGMA table_info(events)').all();
if (!eventColumns.some((col) => col.name === 'leads_json')) {
  db.exec("ALTER TABLE events ADD COLUMN leads_json TEXT NOT NULL DEFAULT '[]';");
}

const DEFAULT_SEED = {
  members: [
    { id: 'm1', name: 'Aravind K', role: 'Videography Head', color: 'amber', contact: '3rd Year CSE' },
    { id: 'm2', name: 'Divya S', role: 'Photographer', color: 'rose', contact: '3rd Year ECE' },
    { id: 'm3', name: 'Karthik R', role: 'Editor', color: 'indigo', contact: '2nd Year IT' },
    { id: 'm4', name: 'Meera N', role: 'Poster Designer', color: 'emerald', contact: '2nd Year Design' },
    { id: 'm5', name: 'Sanjay V', role: 'Report Head', color: 'sky', contact: '4th Year Mech' },
  ],
  events: [
    {
      id: 'e1', name: 'Freshers Day Welcome 2026', date: '2026-09-14',
      services: ['Videography', 'Photography', 'Editing', 'Poster Design'],
      attendees: ['m1', 'm2', 'm3', 'm4'], leads: ['m1'], status: 'Delivered',
      deliveryLink: 'https://drive.google.com/',
      notes: 'Full stage coverage, aftermovie reel (90s), and 180 edited photos delivered to Student Council.',
      proofs: [], createdAt: '2026-09-14T10:00:00.000Z',
    },
    {
      id: 'e2', name: 'AI & Robotics Symposium', date: '2026-10-22',
      services: ['Photography', 'Documentation', 'Poster Design'], attendees: ['m2', 'm4', 'm5'], leads: ['m5'],
      status: 'Delivered', deliveryLink: 'https://drive.google.com/',
      notes: 'Speaker portraits, event report PDF, and main auditorium standee poster.',
      proofs: [], createdAt: '2026-10-22T09:00:00.000Z',
    },
    {
      id: 'e3', name: 'Helios Winter Short Film Shoot', date: '2026-11-28',
      services: ['Videography', 'Editing', 'Documentation'], attendees: ['m1', 'm3', 'm5'], leads: ['m1'],
      status: 'Editing', deliveryLink: '',
      notes: 'Raw 4K footage backed up. Color grading and behind-the-scenes shots in progress.',
      proofs: [], createdAt: '2026-11-28T14:30:00.000Z',
    },
  ],
};

function seedIfEmpty() {
  const memberCount = db.prepare('SELECT COUNT(*) AS cnt FROM members').get().cnt;
  const eventCount = db.prepare('SELECT COUNT(*) AS cnt FROM events').get().cnt;
  if (memberCount > 0 || eventCount > 0) return;

  let source = DEFAULT_SEED;
  if (fs.existsSync(LEGACY_JSON_PATH)) {
    try {
      source = JSON.parse(fs.readFileSync(LEGACY_JSON_PATH, 'utf8'));
    } catch {
      source = DEFAULT_SEED;
    }
  }

  const insertMember = db.prepare(
    'INSERT OR IGNORE INTO members (id, name, role, color, contact) VALUES (?, ?, ?, ?, ?)'
  );
  for (const m of source.members || []) {
    insertMember.run(m.id, m.name, m.role || 'Club Member', m.color || 'amber', m.contact || '');
  }

  const insertEvent = db.prepare(`
    INSERT OR IGNORE INTO events
      (id, name, date, services_json, attendees_json, leads_json, status, delivery_link, notes, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertProof = db.prepare(`
    INSERT OR IGNORE INTO event_proofs
      (id, event_id, filename, original_name, mime_type, size, url, uploaded_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const ev of source.events || []) {
    insertEvent.run(
      ev.id, ev.name, ev.date || '', JSON.stringify(ev.services || []),
      JSON.stringify(ev.attendees || []), JSON.stringify(ev.leads || []), ev.status || 'Upcoming', ev.deliveryLink || '',
      ev.notes || '', '', ev.createdAt || new Date().toISOString()
    );
    for (const p of ev.proofs || []) {
      insertProof.run(
        p.id, ev.id, p.filename, p.originalName || p.filename, p.mimeType || 'image/jpeg',
        p.size || 0, p.url, p.uploadedAt || new Date().toISOString()
      );
    }
  }
}

seedIfEmpty();

export function mapUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    dob: row.dob || '',
    email: row.email,
    isHeliosMember: Boolean(row.is_helios_member),
    authProvider: row.auth_provider,
    avatarUrl: row.avatar_url || '',
    createdAt: row.created_at,
  };
}

export function listMembers() {
  return db.prepare('SELECT id, name, role, color, contact FROM members ORDER BY rowid ASC').all();
}

function mapEventRow(row, proofs) {
  return {
    id: row.id, name: row.name, date: row.date,
    services: JSON.parse(row.services_json || '[]'),
    attendees: JSON.parse(row.attendees_json || '[]'),
    leads: JSON.parse(row.leads_json || '[]'),
    status: row.status, deliveryLink: row.delivery_link, notes: row.notes,
    createdBy: row.created_by, createdAt: row.created_at, proofs,
  };
}

export function getEventById(id) {
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(id);
  if (!row) return null;
  const proofs = db.prepare(
    'SELECT id, filename, original_name AS originalName, mime_type AS mimeType, size, url, uploaded_at AS uploadedAt FROM event_proofs WHERE event_id = ? ORDER BY rowid ASC'
  ).all(id);
  return mapEventRow(row, proofs);
}

export function listEvents() {
  const rows = db.prepare('SELECT * FROM events ORDER BY created_at DESC, rowid DESC').all();
  const proofs = db.prepare(
    'SELECT id, event_id AS eventId, filename, original_name AS originalName, mime_type AS mimeType, size, url, uploaded_at AS uploadedAt FROM event_proofs ORDER BY rowid ASC'
  ).all();
  const proofMap = new Map();
  for (const p of proofs) {
    const arr = proofMap.get(p.eventId) || [];
    arr.push({
      id: p.id, filename: p.filename, originalName: p.originalName,
      mimeType: p.mimeType, size: p.size, url: p.url, uploadedAt: p.uploadedAt,
    });
    proofMap.set(p.eventId, arr);
  }
  return rows.map((row) => mapEventRow(row, proofMap.get(row.id) || []));
}
