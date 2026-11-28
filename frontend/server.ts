import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import type {
  CampusDocument,
  ChatMessage,
  ChatThread,
  DocumentCategory,
  StudyTask,
} from './src/types/index.ts';
import {
  chunkExtractedText,
  detectConflictsOnDocumentUpload,
  extractTextFromPdfBuffer,
  extractAttendancePdfText,
  formatIsoToShortDate,
  generateConflictRecommendation,
  streamRagAnswer,
} from './server/rag.ts';
import { store } from './server/store.ts';

const PORT = Number(process.env.PORT || 3000);
const SESSION_COOKIE_NAME = 'campusorbit_session';
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const MAX_PDF_BYTES = 10 * 1024 * 1024;

const pendingAttendanceImports = new Map<
  string,
  {
    userId: number;
    rows: { subjectId: number; attended: number; total: number }[];
    expiresAt: number;
  }
>();


interface AuthedRequest extends Request {
  authUserId?: number;
  authUsn?: string;
  sessionToken?: string;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

function isHttpsRequest(req: Request): boolean {
  const xfProto = req.headers['x-forwarded-proto'];
  if (typeof xfProto === 'string') {
    return xfProto.split(',')[0].trim() === 'https';
  }
  return req.secure;
}

function setSessionCookie(res: Response, req: Request, token: string, rememberMe: boolean) {
  const maxAgeSec = rememberMe ? 7 * 24 * 60 * 60 : 12 * 60 * 60;
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res: Response, req: Request) {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function verifySameOriginForMutation(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const forwardedHost =
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim()
        : undefined;
    const host = forwardedHost || req.headers.host;
    return Boolean(host && originHost === host);
  } catch {
    return false;
  }
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!verifySameOriginForMutation(req)) {
    res.status(403).json({ error: 'Cross-origin request rejected.' });
    return;
  }
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  const session = store.getSession(token);
  if (!session) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const user = store.findUserById(session.userId);
  if (!user) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  req.authUserId = session.userId;
  req.authUsn = session.usn;
  req.sessionToken = token;
  next();
}

function computeDaysRemaining(dateIso: string): number {
  const target = new Date(`${dateIso}T00:00:00Z`).getTime();
  const base = new Date('2026-11-27T00:00:00Z').getTime();
  if (Number.isNaN(target)) return 10;
  return Math.max(0, Math.round((target - base) / (1000 * 60 * 60 * 24)));
}

function syncDocumentConflictFlags(userId: number) {
  const ws = store.getWorkspace(userId);
  if (!ws) return;
  const activeFiles = new Set<string>();
  for (const c of ws.conflicts) {
    if (c.status === 'open' || c.status === 'flagged_faculty') {
      activeFiles.add(c.officialSource.fileName);
      activeFiles.add(c.revisedSource.fileName);
    }
  }
  for (const doc of ws.documents) {
    const flagged = activeFiles.has(doc.fileName);
    doc.hasConflict = flagged;
    doc.status = flagged ? 'Conflict Flagged' : 'Indexed';
  }
}

function formatNowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function deriveThreadTitle(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 44) return cleaned;
  return `${cleaned.slice(0, 41)}...`;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16mb' }));

  // --------------------------------------------------------------------------
  // Health Check
  // --------------------------------------------------------------------------
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'campusorbit',
      aiMode: process.env.GEMINI_API_KEY ? 'gemini-rag' : 'demo-rag',
    });
  });

  // --------------------------------------------------------------------------
  // Authentication Endpoints
  // --------------------------------------------------------------------------
  app.post('/api/auth/login', (req, res) => {
    if (!verifySameOriginForMutation(req)) {
      res.status(403).json({ error: 'Cross-origin login request rejected.' });
      return;
    }
    const { usn, identifier, password, rememberMe } = req.body as {
      usn?: string;
      identifier?: string;
      password?: string;
      rememberMe?: boolean;
    };

    const rawId = (usn || identifier || '').trim();
    if (!rawId || !password) {
      res.status(400).json({ error: 'Please enter both your USN and password.' });
      return;
    }

    const user = store.authenticate(rawId, password);
    if (!user) {
      res.status(401).json({
        error: 'Invalid USN or password. Demo accounts use password "demo123".',
      });
      return;
    }

    const remember = rememberMe !== false;
    const session = store.createSession(user.profile, remember);
    setSessionCookie(res, req, session.token, remember);
    res.json({
      user: user.profile,
      workspace: store.getWorkspacePayload(user.profile.userId),
    });
  });

  app.post('/api/auth/signup', (req, res) => {
    if (!verifySameOriginForMutation(req)) {
      res.status(403).json({ error: 'Cross-origin signup request rejected.' });
      return;
    }
    const { name, email, usn, department, semester, password } = req.body as {
      name?: string;
      email?: string;
      usn?: string;
      department?: string;
      semester?: string;
      password?: string;
    };

    if (!name?.trim() || !usn?.trim() || !password || password.length < 4) {
      res.status(400).json({
        error: 'Name, valid USN, and password (at least 4 characters) are required.',
      });
      return;
    }

    try {
      const created = store.createUser({
        name,
        email: email || `${usn.toLowerCase()}@campusorbit.edu`,
        usn,
        department: department || 'Computer Science',
        semester: semester || 'Semester 5',
        password,
      });
      const session = store.createSession(created.profile, true);
      setSessionCookie(res, req, session.token, true);
      res.status(201).json({
        user: created.profile,
        workspace: store.getWorkspacePayload(created.profile.userId),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to create student account.';
      res.status(409).json({ error: message });
    }
  });

  app.get('/api/auth/session', (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    const session = store.getSession(cookies[SESSION_COOKIE_NAME]);
    if (!session) {
      res.status(401).json({ authenticated: false });
      return;
    }
    const user = store.findUserById(session.userId);
    if (!user) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({
      authenticated: true,
      user: user.profile,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    store.deleteSession(cookies[SESSION_COOKIE_NAME]);
    clearSessionCookie(res, req);
    res.json({ ok: true });
  });

  // --------------------------------------------------------------------------
  // Workspace & Profile Endpoints
  // --------------------------------------------------------------------------
  app.get('/api/workspace', requireAuth, (req: AuthedRequest, res) => {
    const payload = store.getWorkspacePayload(req.authUserId!);
    if (!payload) {
      res.status(404).json({ error: 'Student workspace not found.' });
      return;
    }
    res.json(payload);
  });

  app.post('/api/workspace/reset', requireAuth, (req: AuthedRequest, res) => {
    const payload = store.resetStudentWorkspace(req.authUserId!);
    if (!payload) {
      res.status(404).json({ error: 'Student workspace not found.' });
      return;
    }
    res.json(payload);
  });

  app.patch('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    const user = store.findUserById(req.authUserId!);
    const ws = store.getWorkspace(req.authUserId!);
    if (!user || !ws) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    const { name, email, department, semester, attendanceThreshold } = req.body as {
      name?: string;
      email?: string;
      department?: string;
      semester?: string;
      attendanceThreshold?: number;
    };

    if (typeof name === 'string' && name.trim()) {
      user.profile.name = name.trim();
    }
    if (typeof email === 'string') {
      user.profile.email = email.trim();
    }
    if (typeof department === 'string' && department.trim()) {
      user.profile.department = department.trim();
    }
    if (typeof semester === 'string' && semester.trim()) {
      user.profile.semester = semester.trim();
      const match = semester.match(/\d+/);
      if (match) user.profile.semesterNumber = Number(match[0]);
    }
    if (typeof attendanceThreshold === 'number' && !Number.isNaN(attendanceThreshold)) {
      const clamped = Math.max(50, Math.min(95, Math.round(attendanceThreshold)));
      user.profile.attendanceThreshold = clamped;
      ws.settings.attendanceThreshold = clamped;
      ws.attendance = ws.attendance.map((a) => ({ ...a, requiredPercentage: clamped }));
    }

    store.saveDb();
    res.json({ user: user.profile, settings: ws.settings, attendance: ws.attendance });
  });

  app.post('/api/profile/photo', requireAuth, (req: AuthedRequest, res) => {
    const user = store.findUserById(req.authUserId!);
    if (!user) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    const { dataUrl } = req.body as { dataUrl?: string };
    if (typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Missing image payload.' });
      return;
    }

    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) {
      res.status(400).json({
        error: 'Unsupported image format. Please upload a PNG, JPG, or WEBP file.',
      });
      return;
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_PHOTO_BYTES) {
      res.status(400).json({
        error: 'Profile image must be 2 MB or smaller.',
      });
      return;
    }

    user.profile.avatarUrl = dataUrl;
    store.saveDb();
    res.json({ avatarUrl: user.profile.avatarUrl, user: user.profile });
  });

  app.delete('/api/profile/photo', requireAuth, (req: AuthedRequest, res) => {
    const user = store.findUserById(req.authUserId!);
    if (!user) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    user.profile.avatarUrl = '';
    store.saveDb();
    res.json({ avatarUrl: '', user: user.profile });
  });

  app.patch('/api/settings', requireAuth, (req: AuthedRequest, res) => {
    const user = store.findUserById(req.authUserId!);
    const ws = store.getWorkspace(req.authUserId!);
    if (!user || !ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }

    const partial = req.body as Partial<typeof ws.settings>;
    ws.settings = { ...ws.settings, ...partial };
    if (typeof partial.attendanceThreshold === 'number') {
      const clamped = Math.max(50, Math.min(95, Math.round(partial.attendanceThreshold)));
      ws.settings.attendanceThreshold = clamped;
      user.profile.attendanceThreshold = clamped;
      ws.attendance = ws.attendance.map((a) => ({ ...a, requiredPercentage: clamped }));
    }

    store.saveDb();
    res.json({ settings: ws.settings, user: user.profile, attendance: ws.attendance });
  });

  // --------------------------------------------------------------------------
  // Academic Tracking Endpoints (Attendance, Assignments, Planner, Events, Notifications)
  // --------------------------------------------------------------------------

  app.post('/api/attendance/import/preview', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const ws = store.getWorkspace(req.authUserId!);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }

      const { fileName, contentBase64 } = req.body as {
        fileName?: string;
        contentBase64?: string;
      };

      if (!fileName?.toLowerCase().endsWith('.pdf') || !contentBase64) {
        res.status(400).json({ error: 'Please upload a valid PDF attendance report.' });
        return;
      }

      const buffer = Buffer.from(contentBase64, 'base64');
      if (!buffer.length || buffer.length > MAX_PDF_BYTES) {
        res.status(400).json({ error: 'PDF must be smaller than 10 MB.' });
        return;
      }

      const extracted = await extractAttendancePdfText(buffer, fileName);
      const usnMatch = extracted.match(/\bUSN\s*[:\-]\s*([A-Z0-9]+)/i);

      if (!usnMatch || usnMatch[1].toUpperCase() !== req.authUsn?.toUpperCase()) {
        res.status(403).json({ error: 'The USN in this PDF does not match your logged-in account.' });
        return;
      }

      const matches = [...extracted.matchAll(
        /Subject\s*:\s*(.+?)\s+Attended\s*:\s*(\d+)\s+Total Classes\s*:\s*(\d+)/gi
      )];

      if (!matches.length) {
        res.status(400).json({ error: 'No attendance records found in the PDF.' });
        return;
      }

      const rows = matches.map((match) => {
        const name = match[1].trim().toLowerCase();
        const subject = ws.subjects.find(
          (s) => s.name.trim().toLowerCase() === name ||
                 s.code.trim().toLowerCase() === name
        );

        const attended = Number(match[2]);
        const total = Number(match[3]);

        if (!subject || total <= 0 || attended > total) {
          throw new Error(`Invalid or unmatched subject: ${match[1].trim()}`);
        }

        return {
          subjectId: subject.id,
          subjectName: subject.name,
          subjectCode: subject.code,
          attended,
          total,
        };
      });

      if (new Set(rows.map((r) => r.subjectId)).size !== rows.length) {
        res.status(400).json({ error: 'Duplicate subject records found.' });
        return;
      }

      const token = crypto.randomBytes(24).toString('hex');
      pendingAttendanceImports.set(token, {
        userId: req.authUserId!,
        rows: rows.map(({ subjectId, attended, total }) => ({
          subjectId,
          attended,
          total,
        })),
        expiresAt: Date.now() + 10 * 60 * 1000,
      });

      res.json({ token, preview: rows });
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Could not read attendance PDF.',
      });
    }
  });

  app.post('/api/attendance/import/confirm', requireAuth, (req: AuthedRequest, res) => {
    const { token } = req.body as { token?: string };
    const staged = token ? pendingAttendanceImports.get(token) : undefined;

    if (!staged || staged.userId !== req.authUserId || staged.expiresAt < Date.now()) {
      res.status(400).json({ error: 'Preview expired. Please upload the PDF again.' });
      return;
    }

    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }

    for (const row of staged.rows) {
      const subject = ws.subjects.find((s) => s.id === row.subjectId);
      if (!subject) continue;

      const existing = ws.attendance.find((a) => a.subjectId === subject.id);

      if (existing) {
        existing.attended = row.attended;
        existing.total = row.total;
      } else {
        ws.attendance.push({
          id: `att-${subject.id}`,
          recordId: subject.id,
          subjectId: subject.id,
          courseCode: subject.code,
          courseName: subject.name,
          subjectColor: subject.color,
          attended: row.attended,
          total: row.total,
          requiredPercentage: ws.settings.attendanceThreshold,
        });
      }
    }

    pendingAttendanceImports.delete(token!);
    store.saveDb();
    res.json({ attendance: ws.attendance });
  });

  app.post('/api/attendance/:id/adjust', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const { deltaAttended = 0, deltaTotal = 0 } = req.body as {
      deltaAttended?: number;
      deltaTotal?: number;
    };
    const item = ws.attendance.find((a) => a.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Subject attendance record not found.' });
      return;
    }

    item.total = Math.max(1, item.total + Number(deltaTotal));
    item.attended = Math.max(0, Math.min(item.total, item.attended + Number(deltaAttended)));
    store.saveDb();
    res.json({ attendance: ws.attendance });
  });

  app.post('/api/assignments/:id/toggle', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const item = ws.assignments.find((a) => a.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Assignment not found.' });
      return;
    }
    item.status = item.status === 'completed' ? 'pending' : 'completed';
    store.saveDb();
    res.json({ assignment: item, assignments: ws.assignments });
  });

  app.post('/api/reminders', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const { title, courseCode, remindAt, priority } = req.body as {
      title?: string;
      courseCode?: string;
      remindAt?: string;
      priority?: 'high' | 'medium' | 'low';
    };

    if (!title?.trim()) {
      res.status(400).json({ error: 'Reminder title is required.' });
      return;
    }

    const matchedSub = ws.subjects.find((s) => s.code === courseCode);
    const remindIso = remindAt || '2026-12-06 18:00';
    const [datePart, timePart = '18:00'] = remindIso.split(' ');
    const newTask: StudyTask = {
      id: `rem-${Date.now()}`,
      recordId: Date.now(),
      title: title.trim(),
      subjectId: matchedSub?.id,
      courseCode: matchedSub?.code || courseCode || 'GEN',
      courseName: matchedSub?.name || (courseCode === 'CAMPUS' ? 'Campus Activity' : 'General Study'),
      remindAt: remindIso,
      dateLabel: formatIsoToShortDate(datePart),
      timeLabel: timePart,
      completed: false,
      priority: priority || 'medium',
      relationLabel: 'Study Planner',
      sourceType: 'custom',
    };

    ws.studyTasks.unshift(newTask);
    store.saveDb();
    res.status(201).json({ task: newTask, studyTasks: ws.studyTasks });
  });

  app.post('/api/reminders/:id/toggle', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const task = ws.studyTasks.find((t) => t.id === req.params.id);
    if (!task) {
      res.status(404).json({ error: 'Study task not found.' });
      return;
    }
    task.completed = !task.completed;
    store.saveDb();
    res.json({ task, studyTasks: ws.studyTasks });
  });

  app.post('/api/events/:id/toggle', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const evt = ws.events.find((e) => e.id === req.params.id);
    if (!evt) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    evt.registered = !evt.registered;
    store.saveDb();
    res.json({ event: evt, events: ws.events });
  });

  app.post('/api/notifications/:id/toggle', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const notif = ws.notifications.find((n) => n.id === req.params.id);
    if (!notif) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    notif.read = !notif.read;
    store.saveDb();
    res.json({ notification: notif, notifications: ws.notifications });
  });

  app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    ws.notifications = ws.notifications.map((n) => ({ ...n, read: true }));
    store.saveDb();
    res.json({ notifications: ws.notifications });
  });

  // --------------------------------------------------------------------------
  // Documents & Conflict Resolution Endpoints
  // --------------------------------------------------------------------------
  app.get('/api/documents', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    res.json({
      documents: ws.documents,
      documentInsights: ws.documentInsights,
      conflicts: ws.conflicts,
      conflictHistory: ws.conflictHistory,
    });
  });

  app.post('/api/documents/upload', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }

    const { fileName, category, contentBase64, textContent, pageCount } = req.body as {
      fileName?: string;
      category?: DocumentCategory;
      contentBase64?: string;
      textContent?: string;
      pageCount?: number;
    };

    if (!fileName || !fileName.toLowerCase().endsWith('.pdf')) {
      res.status(400).json({ error: 'Only .pdf files are supported for document indexing.' });
      return;
    }

    let extractedText = textContent?.trim() || '';
    if (contentBase64) {
      const cleanB64 = contentBase64.replace(/^data:application\/pdf;base64,/, '');
      const buf = Buffer.from(cleanB64, 'base64');
      if (buf.byteLength > MAX_PDF_BYTES) {
        res.status(400).json({ error: 'PDF file exceeds the 10 MB upload limit.' });
        return;
      }
      if (!extractedText) {
        extractedText = extractTextFromPdfBuffer(buf, fileName);
      }
    }

    if (!extractedText) {
      extractedText = extractTextFromPdfBuffer(Buffer.from(fileName, 'utf8'), fileName);
    }

    const docCategory: DocumentCategory =
      category === 'Policy' || category === 'Event' ? category : 'Notice';
    const chunks = chunkExtractedText(extractedText, fileName);
    const computedPages =
      pageCount || Math.max(1, ...chunks.map((c) => c.page));
    const uploadDate = new Date().toISOString().slice(0, 10);

    const newDoc: CampusDocument = {
      id: `doc-${Date.now()}`,
      recordId: Date.now(),
      title: fileName.replace(/\.pdf$/i, '').replace(/_/g, ' '),
      fileName,
      uploadDate,
      category: docCategory,
      status: 'Indexed',
      pageCount: computedPages,
      chunkCount: chunks.length,
      datasetSummary: extractedText.slice(0, 220),
      verifiedFacts: [
        `${chunks.length} semantic chunk(s) indexed into document vector store`,
        `Uploaded on ${formatIsoToShortDate(uploadDate)} under ${docCategory}`,
      ],
      hasConflict: false,
      indexedChunks: chunks,
    };

    ws.documents.unshift(newDoc);

    // Run automatic conflict detection against student's existing subjects & exams
    const { newConflicts, newInsights } = detectConflictsOnDocumentUpload(
      ws,
      newDoc,
      extractedText
    );
    if (newConflicts.length > 0) {
      ws.conflicts.unshift(...newConflicts);
      ws.documentInsights.unshift(...newInsights);
    } else {
      ws.documentInsights.unshift({
        id: `ins-doc-${Date.now()}`,
        type: docCategory === 'Event' ? 'Campus Events' : docCategory === 'Policy' ? 'Attendance Rule' : 'Deadline',
        title: `${newDoc.title} Indexed`,
        detail: extractedText.slice(0, 170),
        sourceDoc: fileName,
        dateLabel: uploadDate,
        severity: 'info',
      });
    }

    syncDocumentConflictFlags(req.authUserId!);
    store.saveDb();

    res.status(201).json({
      document: newDoc,
      newConflicts,
      newInsights,
      documents: ws.documents,
      documentInsights: ws.documentInsights,
      conflicts: ws.conflicts,
      examinations: ws.examinations,
      notifications: ws.notifications,
    });
  });

  app.post('/api/conflicts/:id/recommend', requireAuth, async (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const conflict = ws.conflicts.find((c) => c.id === req.params.id);
    if (!conflict) {
      res.status(404).json({ error: 'Conflict record not found.' });
      return;
    }
    const { doubleCheck } = (req.body || {}) as { doubleCheck?: boolean };

    try {
      const recommendation = await generateConflictRecommendation(
        conflict,
        ws,
        Boolean(doubleCheck)
      );
      conflict.recommendation = recommendation;
      store.saveDb();
      res.json({ conflict, recommendation });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate RAG recommendation.';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/conflicts/:id/resolve', requireAuth, (req: AuthedRequest, res) => {
    const user = store.findUserById(req.authUserId!);
    const ws = store.getWorkspace(req.authUserId!);
    if (!user || !ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }

    const conflict = ws.conflicts.find((c) => c.id === req.params.id);
    if (!conflict) {
      res.status(404).json({ error: 'Conflict record not found.' });
      return;
    }

    const { decision } = req.body as {
      decision?: 'use_official' | 'use_revised' | 'flag_faculty';
    };
    if (
      decision !== 'use_official' &&
      decision !== 'use_revised' &&
      decision !== 'flag_faculty'
    ) {
      res.status(400).json({ error: 'Invalid conflict resolution decision.' });
      return;
    }

    const nowIso = new Date().toISOString();

    if (decision === 'flag_faculty') {
      conflict.status = 'flagged_faculty';
      conflict.chosenSource = 'faculty_pending';
      conflict.resolvedAt = nowIso;
      conflict.resolvedBy = user.profile.name;

      const exam = ws.examinations.find((e) => e.subjectId === conflict.subjectId);
      if (exam?.conflict) {
        exam.conflict.status = 'flagged_faculty';
      }

      const insight = ws.documentInsights.find((ins) => ins.conflictId === conflict.id);
      if (insight) {
        insight.severity = 'warning';
        insight.title = `${conflict.courseCode} Conflict Flagged for Faculty`;
        insight.detail = `Flagged by ${user.profile.name} for department confirmation between ${conflict.officialSource.displayValue} and ${conflict.revisedSource.displayValue}.`;
      }

      ws.notifications.unshift({
        id: `alt-flag-${Date.now()}`,
        recordId: Date.now(),
        title: `${conflict.courseCode} Conflict Flagged for Faculty`,
        message: `You flagged the ${conflict.courseCode} date discrepancy (${conflict.officialSource.displayValue} vs ${conflict.revisedSource.displayValue}) for faculty confirmation.`,
        rawType: 'conflict',
        category: 'Conflict',
        timestamp: `27 Nov 2026 · ${formatNowTimeLabel()}`,
        createdAt: nowIso,
        read: false,
        actionRoute: '/documents',
      });

      ws.conflictHistory.unshift({
        id: `hist-${Date.now()}`,
        conflictId: conflict.id,
        title: conflict.title,
        action: 'Flagged for Faculty',
        chosenDoc: 'Pending Faculty Confirmation',
        chosenValue: `${conflict.officialSource.displayValue} / ${conflict.revisedSource.displayValue}`,
        actorName: user.profile.name,
        actorUsn: user.profile.usn,
        timestamp: nowIso,
      });
    } else {
      const chosen =
        decision === 'use_official' ? conflict.officialSource : conflict.revisedSource;

      conflict.status = 'resolved';
      conflict.chosenSource = decision === 'use_official' ? 'official' : 'revised';
      conflict.resolvedValue = chosen.statedValue;
      conflict.resolvedDisplayValue = chosen.displayValue;
      conflict.resolvedDoc = chosen.fileName;
      conflict.resolvedAt = nowIso;
      conflict.resolvedBy = user.profile.name;

      const exam = ws.examinations.find((e) => e.subjectId === conflict.subjectId);
      if (exam) {
        exam.date = chosen.statedValue;
        exam.verifiedSource = chosen.fileName;
        exam.daysRemaining = computeDaysRemaining(chosen.statedValue);
        if (exam.conflict) {
          exam.conflict.status = 'resolved';
          exam.conflict.resolvedDate = chosen.statedValue;
          exam.conflict.resolvedDoc = chosen.fileName;
        }
      }

      const insight = ws.documentInsights.find((ins) => ins.conflictId === conflict.id);
      if (insight) {
        insight.type = 'Deadline';
        insight.severity = 'info';
        insight.title = `${conflict.courseCode} Exam Confirmed (${chosen.displayValue})`;
        insight.detail = `Resolved using ${chosen.fileName} (${chosen.displayValue}) by ${user.profile.name}.`;
        insight.sourceDoc = chosen.fileName;
        insight.dateLabel = chosen.statedValue;
      }

      ws.notifications.unshift({
        id: `alt-res-${Date.now()}`,
        recordId: Date.now(),
        title: `${conflict.courseCode} Exam Confirmed · ${chosen.displayValue}`,
        message: `${conflict.courseCode} ${conflict.courseName} exam date confirmed as ${chosen.displayValue} (source: ${chosen.fileName}).`,
        rawType: 'deadline',
        category: 'Deadline',
        timestamp: `27 Nov 2026 · ${formatNowTimeLabel()}`,
        createdAt: nowIso,
        read: false,
        actionRoute: '/planner',
      });

      ws.conflictHistory.unshift({
        id: `hist-${Date.now()}`,
        conflictId: conflict.id,
        title: conflict.title,
        action: decision === 'use_official' ? 'Resolved (Official)' : 'Resolved (Revised)',
        chosenDoc: chosen.fileName,
        chosenValue: chosen.displayValue,
        actorName: user.profile.name,
        actorUsn: user.profile.usn,
        timestamp: nowIso,
      });
    }

    syncDocumentConflictFlags(req.authUserId!);
    store.saveDb();

    res.json({
      conflict,
      conflicts: ws.conflicts,
      conflictHistory: ws.conflictHistory,
      examinations: ws.examinations,
      documents: ws.documents,
      documentInsights: ws.documentInsights,
      notifications: ws.notifications,
    });
  });

  app.post('/api/conflicts/:id/reopen', requireAuth, (req: AuthedRequest, res) => {
    const user = store.findUserById(req.authUserId!);
    const ws = store.getWorkspace(req.authUserId!);
    if (!user || !ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }

    const conflict = ws.conflicts.find((c) => c.id === req.params.id);
    if (!conflict) {
      res.status(404).json({ error: 'Conflict record not found.' });
      return;
    }

    const nowIso = new Date().toISOString();
    conflict.status = 'open';
    delete conflict.chosenSource;
    delete conflict.resolvedValue;
    delete conflict.resolvedDisplayValue;
    delete conflict.resolvedDoc;
    delete conflict.resolvedAt;
    delete conflict.resolvedBy;

    const exam = ws.examinations.find((e) => e.subjectId === conflict.subjectId);
    if (exam) {
      exam.date = conflict.officialSource.statedValue;
      exam.verifiedSource = conflict.officialSource.fileName;
      exam.daysRemaining = computeDaysRemaining(conflict.officialSource.statedValue);
      if (exam.conflict) {
        exam.conflict.status = 'open';
        delete exam.conflict.resolvedDate;
        delete exam.conflict.resolvedDoc;
      }
    }

    const insight = ws.documentInsights.find((ins) => ins.conflictId === conflict.id);
    if (insight) {
      insight.type = 'Conflicting Notice';
      insight.severity = 'critical';
      insight.title = conflict.title;
      insight.detail = conflict.description;
      insight.sourceDoc = `${conflict.officialSource.fileName} · ${conflict.revisedSource.fileName}`;
      insight.dateLabel = `${conflict.officialSource.statedValue} / ${conflict.revisedSource.statedValue}`;
    }

    ws.conflictHistory.unshift({
      id: `hist-${Date.now()}`,
      conflictId: conflict.id,
      title: conflict.title,
      action: 'Reopened',
      chosenDoc: 'Unresolved',
      chosenValue: `${conflict.officialSource.displayValue} vs ${conflict.revisedSource.displayValue}`,
      actorName: user.profile.name,
      actorUsn: user.profile.usn,
      timestamp: nowIso,
    });

    syncDocumentConflictFlags(req.authUserId!);
    store.saveDb();

    res.json({
      conflict,
      conflicts: ws.conflicts,
      conflictHistory: ws.conflictHistory,
      examinations: ws.examinations,
      documents: ws.documents,
      documentInsights: ws.documentInsights,
    });
  });

  // --------------------------------------------------------------------------
  // AI Assistant Thread & SSE Streaming Endpoints
  // --------------------------------------------------------------------------
  app.get('/api/chat/threads', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    res.json({ chatThreads: ws.chatThreads });
  });

  app.post('/api/chat/threads', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const { title } = (req.body || {}) as { title?: string };
    const nowIso = new Date().toISOString();
    const thread: ChatThread = {
      id: `thr-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title: title?.trim() || 'New academic query',
      updatedAt: 'Just now',
      updatedAtIso: nowIso,
      messages: [],
    };
    ws.chatThreads.unshift(thread);
    store.saveDb();
    res.status(201).json({ thread, chatThreads: ws.chatThreads });
  });

  app.patch('/api/chat/threads/:id', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const thread = ws.chatThreads.find((t) => t.id === req.params.id);
    if (!thread) {
      res.status(404).json({ error: 'Thread not found.' });
      return;
    }
    const { title } = req.body as { title?: string };
    if (!title?.trim()) {
      res.status(400).json({ error: 'Thread title cannot be empty.' });
      return;
    }
    thread.title = title.trim().slice(0, 80);
    store.saveDb();
    res.json({ thread, chatThreads: ws.chatThreads });
  });

  app.delete('/api/chat/threads/:id', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    ws.chatThreads = ws.chatThreads.filter((t) => t.id !== req.params.id);
    if (ws.chatThreads.length === 0) {
      ws.chatThreads.push({
        id: `thr-${Date.now()}`,
        title: 'New academic query',
        updatedAt: 'Just now',
        updatedAtIso: new Date().toISOString(),
        messages: [],
      });
    }
    store.saveDb();
    res.json({ chatThreads: ws.chatThreads });
  });

  app.post('/api/chat/threads/:id/clear', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const thread = ws.chatThreads.find((t) => t.id === req.params.id);
    if (!thread) {
      res.status(404).json({ error: 'Thread not found.' });
      return;
    }
    const previousMessages = [...thread.messages];
    const previousTitle = thread.title;
    thread.messages = [];
    thread.title = 'New academic query';
    thread.updatedAt = 'Just now';
    thread.updatedAtIso = new Date().toISOString();
    store.saveDb();
    res.json({ thread, previousMessages, previousTitle, chatThreads: ws.chatThreads });
  });

  app.post('/api/chat/threads/:id/restore', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const thread = ws.chatThreads.find((t) => t.id === req.params.id);
    if (!thread) {
      res.status(404).json({ error: 'Thread not found.' });
      return;
    }
    const { messages, title } = req.body as { messages?: ChatMessage[]; title?: string };
    if (Array.isArray(messages)) {
      thread.messages = messages;
    }
    if (title) {
      thread.title = title;
    }
    thread.updatedAtIso = new Date().toISOString();
    store.saveDb();
    res.json({ thread, chatThreads: ws.chatThreads });
  });

  app.post('/api/chat/feedback', requireAuth, (req: AuthedRequest, res) => {
    const ws = store.getWorkspace(req.authUserId!);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    const { threadId, messageId, feedback } = req.body as {
      threadId?: string;
      messageId?: string;
      feedback?: 'up' | 'down' | '';
    };
    const thread = ws.chatThreads.find((t) => t.id === threadId);
    const msg = thread?.messages.find((m) => m.id === messageId);
    if (!msg) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    msg.feedback = feedback || '';
    store.saveDb();
    res.json({ message: msg });
  });

  app.post('/api/chat/stream', requireAuth, async (req: AuthedRequest, res) => {
    const user = store.findUserById(req.authUserId!);
    const ws = store.getWorkspace(req.authUserId!);
    if (!user || !ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }

    const { threadId, message, attachedFile, regenerateFromMessageId } = req.body as {
      threadId?: string;
      message?: string;
      attachedFile?: string;
      regenerateFromMessageId?: string;
    };

    const queryText = (message || '').trim();
    if (!queryText) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    let thread = ws.chatThreads.find((t) => t.id === threadId);
    if (!thread) {
      thread = {
        id: threadId || `thr-${Date.now()}`,
        title: deriveThreadTitle(queryText),
        updatedAt: 'Just now',
        updatedAtIso: new Date().toISOString(),
        messages: [],
      };
      ws.chatThreads.unshift(thread);
    }

    const nowIso = new Date().toISOString();
    let userMsgId = `msg-u-${Date.now()}`;

    if (regenerateFromMessageId) {
      // Replace the specified assistant message cleanly
      const idx = thread.messages.findIndex((m) => m.id === regenerateFromMessageId);
      if (idx !== -1) {
        thread.messages = thread.messages.slice(0, idx);
      }
    } else {
      const userMsg: ChatMessage = {
        id: userMsgId,
        role: 'user',
        content: queryText,
        timestamp: formatNowTimeLabel(),
        createdAtIso: nowIso,
        attachedFile,
      };
      if (thread.messages.length === 0 || thread.title === 'New academic query') {
        thread.title = deriveThreadTitle(queryText);
      }
      thread.messages.push(userMsg);
      thread.updatedAt = 'Just now';
      thread.updatedAtIso = nowIso;
      store.saveDb();
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const writeEvent = (event: string, data: unknown) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      const gen = streamRagAnswer({
        query: queryText,
        history: thread.messages,
        profile: user.profile,
        ws,
        attachedFile,
      });

      for await (const item of gen) {
        if (item.type === 'chunk') {
          writeEvent('chunk', { text: item.text });
        } else if (item.type === 'done') {
          const assistantIso = new Date().toISOString();
          const assistantMsg: ChatMessage = {
            id: `msg-a-${Date.now()}`,
            role: 'assistant',
            content: item.meta.fullContent,
            timestamp: formatNowTimeLabel(),
            createdAtIso: assistantIso,
            agent: item.meta.agent,
            citations: item.meta.citations,
            agentTrace: item.meta.agentTrace,
            followUps: item.meta.followUps,
            suggestedTask: item.meta.suggestedTask,
          };
          thread.messages.push(assistantMsg);
          thread.updatedAt = 'Just now';
          thread.updatedAtIso = assistantIso;
          store.saveDb();

          writeEvent('done', {
            thread,
            assistantMessage: assistantMsg,
          });
        }
      }
      res.end();
    } catch (err) {
      const errMessage =
        err instanceof Error ? err.message : 'Assistant encountered an unexpected error.';
      writeEvent('error', { error: errMessage });
      res.end();
    }
  });

  // --------------------------------------------------------------------------
  // Vite Dev Middleware or Production Static Serving
  // --------------------------------------------------------------------------
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CampusOrbit server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CampusOrbit server:', err);
  process.exit(1);
});
