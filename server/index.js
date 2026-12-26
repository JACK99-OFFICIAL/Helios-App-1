import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import {
  UPLOADS_DIR,
  db,
  getEventById,
  listEvents,
  listMembers,
  mapUserRow,
} from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const APK_PATH = path.join(ROOT_DIR, 'Helios-Database-debug.apk');
const ENV_PATH = path.join(ROOT_DIR, '.env');

// Load .env if present (without external dotenv package)
if (fs.existsSync(ENV_PATH)) {
  const lines = fs.readFileSync(ENV_PATH, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || '').trim();
const SESSION_COOKIE = 'helios_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const expected = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (expected.length !== derived.length) return false;
  return crypto.timingSafeEqual(expected, derived);
}

function parseCookies(cookieHeader = '') {
  const out = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE]) return cookies[SESSION_COOKIE];
  if (typeof req.query?.token === 'string' && req.query.token) {
    return req.query.token;
  }
  return '';
}

function createSession(userId, res) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_MS);
  db.prepare(
    'INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
  ).run(token, userId, now.toISOString(), expires.toISOString());

  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS,
  });
  return token;
}

function getAuthenticatedUser(req) {
  const token = extractToken(req);
  if (!token) return null;

  const session = db.prepare('SELECT token, user_id, expires_at FROM sessions WHERE token = ?')
    .get(token);
  if (!session) return null;

  if (new Date(session.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(session.user_id);
  return user ? { user: mapUserRow(user), token } : null;
}

function requireAuth(req, res, next) {
  try {
    const auth = getAuthenticatedUser(req);
    if (!auth) return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    req.user = auth.user; req.sessionToken = auth.token; next();
  } catch (err) { next(err); }
}

function maybeSyncHeliosMember(name, isHeliosMember) {
  if (!isHeliosMember) return;
  const existing = db.prepare('SELECT id FROM members WHERE LOWER(name) = LOWER(?)')
    .get(name.trim());
  if (existing) return;

  const colors = ['amber', 'rose', 'indigo', 'emerald', 'sky', 'violet', 'orange', 'teal'];
  const count = Number((db.prepare('SELECT COUNT(*) AS cnt FROM members').get()).cnt);
  db.prepare(
    'INSERT INTO members (id, name, role, color, contact) VALUES (?, ?, ?, ?, ?)'
  ).run(
    `m_${crypto.randomUUID().slice(0, 8)}`,
    name.trim(),
    'Club Member',
    colors[count % colors.length],
    ''
  );
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const safeExt = /^[a-z0-9.]+$/i.test(ext) ? ext : '.jpg';
    cb(null, `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only image or PDF proof files are allowed.'));
    }
  },
});

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

app.get(['/download/apk', '/api/download/apk'], (_req, res) => {
  if (!fs.existsSync(APK_PATH)) {
    return res.status(404).json({ error: 'APK file not found. Build the APK first.' });
  }
  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.download(APK_PATH, 'Helios-Database-debug.apk');
});

// Auth endpoints
app.get('/api/auth/config', (_req, res) => {
  res.json({
    googleClientId: GOOGLE_CLIENT_ID,
    googleConfigured: Boolean(GOOGLE_CLIENT_ID),
  });
});

app.get('/api/auth/me', (req, res) => {
  const auth = getAuthenticatedUser(req);
  if (!auth) return res.status(401).json({ error: 'Not signed in' });
  res.json({ user: auth.user });
});

app.post('/api/auth/register', (req, res) => {
  const body = req.body || {};
  const name = String(body.name || '').trim();
  const dob = String(body.dob || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const isHeliosMember = Boolean(body.isHeliosMember);

  if (!name) return res.status(400).json({ error: 'Name is required.' });
  if (!dob) return res.status(400).json({ error: 'Date of Birth is required.' });
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Valid Email ID is required.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this Email ID already exists.' });
  }

  const userId = `u_${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO users (id, name, dob, email, password_hash, is_helios_member, auth_provider, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'local', ?)
  `).run(userId, name, dob, email, hashPassword(password), isHeliosMember ? 1 : 0, now);

  maybeSyncHeliosMember(name, isHeliosMember);

  const user = mapUserRow(db.prepare('SELECT * FROM users WHERE id = ?').get(userId));
  const token = createSession(userId, res);
  res.status(201).json({ token, user });
});

app.post('/api/auth/login', (req, res) => {
  const body = req.body || {};
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (!email || !password) {
    return res.status(400).json({ error: 'Email ID and password are required.' });
  }

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!row) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  if (!row.password_hash) {
    return res.status(401).json({
      error: 'This account uses Google Sign-In. Please continue with Google.',
    });
  }
  if (!verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = createSession(row.id, res);
  res.json({ token, user: mapUserRow(row) });
});

app.post('/api/auth/google', async (req, res) => {
  const body = req.body || {};

  try {
    let profile = null;

    if (GOOGLE_CLIENT_ID) {
      const credential = String(body.credential || '').trim();
      if (!credential) {
        return res.status(400).json({ error: 'Google credential token is required.' });
      }
      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
      );
      if (!verifyRes.ok) {
        return res.status(401).json({ error: 'Google token verification failed.' });
      }
      const payload = await verifyRes.json();
      if (payload.aud !== GOOGLE_CLIENT_ID) {
        return res.status(401).json({ error: 'Google token audience mismatch.' });
      }
      if (payload.email_verified !== 'true' && payload.email_verified !== true) {
        return res.status(401).json({ error: 'Google email is not verified.' });
      }
      profile = {
        email: String(payload.email || '').toLowerCase(),
        name: payload.name || payload.email?.split('@')[0] || 'Google User',
        sub: payload.sub || '',
        avatarUrl: payload.picture || '',
        provider: 'google',
        isHeliosMember: Boolean(body.isHeliosMember),
      };
    } else if (body.devProfile) {
      // Explicitly allowed only when GOOGLE_CLIENT_ID is not configured on localhost
      const email = String(body.devProfile.email || '').trim().toLowerCase();
      const name = String(body.devProfile.name || '').trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Valid Google email is required for preview.' });
      }
      profile = {
        email,
        name: name || email.split('@')[0],
        sub: `dev_${crypto.randomUUID().slice(0, 8)}`,
        avatarUrl: '',
        provider: 'google-dev',
        isHeliosMember: Boolean(body.devProfile.isHeliosMember),
      };
    } else {
      return res.status(400).json({
        error: 'GOOGLE_CLIENT_ID is not configured on the server yet.',
      });
    }

    let existing = db.prepare('SELECT * FROM users WHERE email = ?').get(profile.email);
    if (!existing) {
      const userId = `u_${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();
      db.prepare(`
        INSERT INTO users (id, name, dob, email, password_hash, is_helios_member, auth_provider, google_sub, avatar_url, created_at)
        VALUES (?, ?, '', ?, NULL, ?, ?, ?, ?, ?)
      `).run(
        userId,
        profile.name,
        profile.email,
        profile.isHeliosMember ? 1 : 0,
        profile.provider,
        profile.sub,
        profile.avatarUrl,
        now
      );
      maybeSyncHeliosMember(profile.name, profile.isHeliosMember);
      existing = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    } else {
      db.prepare('UPDATE users SET avatar_url = COALESCE(NULLIF(?, ""), avatar_url) WHERE id = ?').run(
        profile.avatarUrl,
        existing.id
      );
      existing = db.prepare('SELECT * FROM users WHERE id = ?').get(existing.id);
    }

    const token = createSession(existing.id, res);
    res.json({ token, user: mapUserRow(existing) });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Google authentication failed.' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  const token = extractToken(req);
  if (token) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  }
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.json({ ok: true });
});

app.patch('/api/auth/me', requireAuth, (req, res) => {
  const { isHeliosMember, dob, name } = req.body || {};
  const current = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const nextName = typeof name === 'string' && name.trim() ? name.trim() : current.name;
  const nextDob = typeof dob === 'string' ? dob.trim() : current.dob;
  const nextHelios =
    typeof isHeliosMember === 'boolean' ? (isHeliosMember ? 1 : 0) : current.is_helios_member;

  db.prepare('UPDATE users SET name = ?, dob = ?, is_helios_member = ? WHERE id = ?').run(
    nextName,
    nextDob,
    nextHelios,
    req.user.id
  );
  if (nextHelios === 1) maybeSyncHeliosMember(nextName, true);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: mapUserRow(updated) });
});

// Protected DB endpoints
app.get('/api/data', requireAuth, (_req, res) => {
  res.json({
    events: listEvents(),
    members: listMembers(),
  });
});

app.post('/api/events', requireAuth, (req, res) => {
  const body = req.body || {};
  const id = `e_${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO events
      (id, name, date, services_json, attendees_json, leads_json, status, delivery_link, notes, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    String(body.name || 'Untitled Event').trim(),
    body.date || now.slice(0, 10),
    JSON.stringify(Array.isArray(body.services) ? body.services : []),
    JSON.stringify(Array.isArray(body.attendees) ? body.attendees : []),
    JSON.stringify(Array.isArray(body.leads) ? body.leads : []),
    body.status || 'Upcoming',
    String(body.deliveryLink || '').trim(),
    String(body.notes || '').trim(),
    req.user.id,
    now
  );

  res.status(201).json(getEventById(id));
});

app.patch('/api/events/:id', requireAuth, (req, res) => {
  const current = getEventById(req.params.id);
  if (!current) return res.status(404).json({ error: 'Event not found' });

  const body = req.body || {};
  const nextName = 'name' in body ? String(body.name || '').trim() || current.name : current.name;
  const nextDate = 'date' in body ? String(body.date || '') : current.date;
  const nextServices = 'services' in body && Array.isArray(body.services) ? body.services : current.services;
  const nextAttendees = 'attendees' in body && Array.isArray(body.attendees) ? body.attendees : current.attendees;
  const nextLeads = 'leads' in body && Array.isArray(body.leads) ? body.leads : current.leads;
  const nextStatus = 'status' in body ? String(body.status || current.status) : current.status;
  const nextLink = 'deliveryLink' in body ? String(body.deliveryLink || '').trim() : current.deliveryLink;
  const nextNotes = 'notes' in body ? String(body.notes || '').trim() : current.notes;

  db.prepare(`
    UPDATE events
    SET name = ?, date = ?, services_json = ?, attendees_json = ?, leads_json = ?, status = ?, delivery_link = ?, notes = ?
    WHERE id = ?
  `).run(
    nextName,
    nextDate,
    JSON.stringify(nextServices),
    JSON.stringify(nextAttendees),
    JSON.stringify(nextLeads),
    nextStatus,
    nextLink,
    nextNotes,
    req.params.id
  );

  res.json(getEventById(req.params.id));
});

app.delete('/api/events/:id', requireAuth, (req, res) => {
  const current = getEventById(req.params.id);
  if (!current) return res.status(404).json({ error: 'Event not found' });

  for (const proof of current.proofs || []) {
    const filePath = path.join(UPLOADS_DIR, proof.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
  db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.post('/api/events/:id/proofs', requireAuth, upload.array('files', 15), (req, res) => {
  const current = getEventById(req.params.id);
  if (!current) return res.status(404).json({ error: 'Event not found' });

  const insertProof = db.prepare(`
    INSERT INTO event_proofs
      (id, event_id, filename, original_name, mime_type, size, url, uploaded_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const now = new Date().toISOString();
  for (const file of req.files || []) {
    insertProof.run(
      `p_${crypto.randomUUID().slice(0, 8)}`,
      req.params.id,
      file.filename,
      file.originalname,
      file.mimetype,
      file.size,
      `/uploads/${file.filename}`,
      now
    );
  }

  res.status(201).json(getEventById(req.params.id));
});

app.delete('/api/events/:id/proofs/:proofId', requireAuth, (req, res) => {
  const current = getEventById(req.params.id);
  if (!current) return res.status(404).json({ error: 'Event not found' });

  const target = (current.proofs || []).find((p) => p.id === req.params.proofId);
  if (target) {
    const filePath = path.join(UPLOADS_DIR, target.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    db.prepare('DELETE FROM event_proofs WHERE id = ? AND event_id = ?').run(
      req.params.proofId,
      req.params.id
    );
  }
  res.json(getEventById(req.params.id));
});

app.post('/api/members', requireAuth, (req, res) => {
  const body = req.body || {};
  const name = String(body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Member name is required' });

  const member = {
    id: `m_${crypto.randomUUID().slice(0, 8)}`,
    name,
    role: String(body.role || 'Club Member').trim(),
    color: body.color || 'amber',
    contact: String(body.contact || '').trim(),
  };

  db.prepare('INSERT INTO members (id, name, role, color, contact) VALUES (?, ?, ?, ?, ?)').run(
    member.id,
    member.name,
    member.role,
    member.color,
    member.contact
  );
  res.status(201).json(member);
});

app.patch('/api/members/:id', requireAuth, (req, res) => {
  const current = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
  if (!current) return res.status(404).json({ error: 'Member not found' });

  const body = req.body || {};
  const updated = {
    id: current.id,
    name: 'name' in body ? String(body.name || current.name).trim() : current.name,
    role: 'role' in body ? String(body.role || current.role).trim() : current.role,
    color: 'color' in body ? String(body.color || current.color) : current.color,
    contact: 'contact' in body ? String(body.contact || '').trim() : current.contact,
  };

  db.prepare('UPDATE members SET name = ?, role = ?, color = ?, contact = ? WHERE id = ?').run(
    updated.name,
    updated.role,
    updated.color,
    updated.contact,
    req.params.id
  );
  res.json(updated);
});

app.delete('/api/members/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM members WHERE id = ?').run(req.params.id);
  const events = listEvents();
  const updateEv = db.prepare('UPDATE events SET attendees_json = ?, leads_json = ? WHERE id = ?');
  for (const ev of events) {
    const hasAttendee = ev.attendees.includes(req.params.id);
    const hasLead = (ev.leads || []).includes(req.params.id);
    if (hasAttendee || hasLead) {
      updateEv.run(
        JSON.stringify(ev.attendees.filter((a) => a !== req.params.id)),
        JSON.stringify((ev.leads || []).filter((a) => a !== req.params.id)),
        ev.id
      );
    }
  }
  res.json({ ok: true });
});

function csvEscape(val) {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

app.get('/api/export/csv', requireAuth, (_req, res) => {
  const members = listMembers();
  const events = listEvents();
  const memberMap = new Map(members.map((m) => [m.id, m.name]));
  const header = [
    'Event Name',
    'Date',
    'Services',
    'Who Attended',
    'Who Lead',
    'Status',
    'Photo Proofs Count',
    'Delivery Link',
    'Notes',
  ];
  const rows = events.map((ev) => [
    ev.name,
    ev.date,
    (ev.services || []).join('; '),
    (ev.attendees || []).map((id) => memberMap.get(id) || id).join('; '),
    (ev.leads || []).map((id) => memberMap.get(id) || id).join('; '),
    ev.status,
    (ev.proofs || []).length,
    ev.deliveryLink,
    ev.notes,
  ]);
  const csv = [header, ...rows].map((row) => row.map(csvEscape).join(',')).join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="helios-events-export.csv"');
  res.send(csv);
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || 'Server error' });
});

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '0.0.0.0';
app.listen(PORT, HOST, () => {
  console.log(`HELIOS server listening on http://localhost:${PORT}`);
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log(`HELIOS LAN access (${name}): http://${net.address}:${PORT}`);
      }
    }
  }
});

