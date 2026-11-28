import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { StudentProfile, WorkspacePayload } from '../src/types/index.ts';
import {
  createSeedDatabase,
  hashPassword,
  verifyPassword,
  type DatabaseState,
  type StoredUserRecord,
  type StudentWorkspaceState,
} from './seed.ts';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'campusorbit_db.json');
const SESSIONS_PATH = path.join(DATA_DIR, 'sessions.json');

export interface SessionRecord {
  token: string;
  userId: number;
  usn: string;
  expiresAt: number;
}

class StoreManager {
  private db: DatabaseState;
  private sessions: Map<string, SessionRecord>;

  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    this.db = this.loadDb();
    this.sessions = this.loadSessions();
    this.ensureDemoAccount();
  }

  private ensureDemoAccount(): void {
    const students = [
      { name: 'Vanshika', usn: 'DEMO001' },
      { name: 'Pooja Chandrakar', usn: 'DEMO002' },
      { name: 'Seemakurthi Koushitha', usn: 'DEMO003' },
      { name: 'Syed Shaguftah Mahnoor', usn: 'DEMO004' },
      { name: 'Siddhika Karthik', usn: 'DEMO005' },
    ];
    const samplePercentages: Record<string, number[]> = {
      DEMO001: [82, 78, 91, 86],
      DEMO002: [76, 84, 88, 80],
      DEMO003: [89, 73, 92, 85],
      DEMO004: [81, 87, 77, 90],
      DEMO005: [85, 79, 88, 83],
    };

    for (const student of students) {
      let account = this.findUserByIdentifier(student.usn);

      if (account) {
        const { salt, hash } = hashPassword('campus123');
        account.passwordSalt = salt;
        account.passwordHash = hash;
      } else {
        account = this.createUser({
          name: student.name,
          email: `${student.usn.toLowerCase()}@campusorbit.demo`,
          usn: student.usn,
          department: 'Computer Science and Engineering',
          semester: '5',
          password: 'campus123',
        });
      }

      const workspace = this.db.workspaces[account.profile.userId];
      if (workspace && workspace.attendance.length === 0) {
        workspace.attendance = workspace.subjects.slice(0, 4).map((subject, index) => {
          const total = 50 + index * 2;
          const percentage = samplePercentages[student.usn][index];
          return {
            id: `demo-att-${student.usn}-${subject.id}`,
            recordId: account!.profile.userId * 100 + index + 1,
            subjectId: subject.id,
            courseCode: subject.code,
            courseName: subject.name,
            subjectColor: subject.color,
            attended: Math.round((total * percentage) / 100),
            total,
            requiredPercentage: account!.profile.attendanceThreshold,
          };
        });
      }
    }

    this.saveDb();
  }

  private loadDb(): DatabaseState {
    try {
      if (fs.existsSync(DB_PATH)) {
        const raw = fs.readFileSync(DB_PATH, 'utf8');
        const parsed = JSON.parse(raw) as DatabaseState;
        if (parsed && Array.isArray(parsed.users) && parsed.workspaces) {
          return parsed;
        }
      }
    } catch {
      // Fall back to fresh seed
    }
    const seed = createSeedDatabase();
    this.writeFileAtomic(DB_PATH, JSON.stringify(seed, null, 2));
    return seed;
  }

  private loadSessions(): Map<string, SessionRecord> {
    const map = new Map<string, SessionRecord>();
    try {
      if (fs.existsSync(SESSIONS_PATH)) {
        const raw = fs.readFileSync(SESSIONS_PATH, 'utf8');
        const items = JSON.parse(raw) as SessionRecord[];
        const now = Date.now();
        for (const s of items) {
          if (s.token && s.expiresAt > now) {
            map.set(s.token, s);
          }
        }
      }
    } catch {
      // Ignore corrupt session cache
    }
    return map;
  }

  private writeFileAtomic(filePath: string, content: string) {
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, content, 'utf8');
    fs.renameSync(tmp, filePath);
  }

  saveDb() {
    this.writeFileAtomic(DB_PATH, JSON.stringify(this.db, null, 2));
  }

  private saveSessions() {
    const now = Date.now();
    const list = Array.from(this.sessions.values()).filter((s) => s.expiresAt > now);
    this.writeFileAtomic(SESSIONS_PATH, JSON.stringify(list, null, 2));
  }

  findUserByIdentifier(identifier: string): StoredUserRecord | undefined {
    const clean = identifier.trim().toLowerCase();
    return this.db.users.find(
      (u) =>
        u.profile.usn.toLowerCase() === clean ||
        u.profile.username.toLowerCase() === clean
    );
  }

  findUserById(userId: number): StoredUserRecord | undefined {
    return this.db.users.find((u) => u.profile.userId === userId);
  }

  authenticate(identifier: string, password: string): StoredUserRecord | null {
    const user = this.findUserByIdentifier(identifier);
    if (!user) return null;
    const valid = verifyPassword(password, user.passwordSalt, user.passwordHash);
    return valid ? user : null;
  }

  createUser(input: {
    name: string;
    email: string;
    usn: string;
    department: string;
    semester: string;
    password: string;
  }): StoredUserRecord {
    const cleanUsn = input.usn.trim().toUpperCase();
    if (this.findUserByIdentifier(cleanUsn)) {
      throw new Error('An account with this USN already exists.');
    }

    const nextId =
      this.db.users.reduce((max, u) => Math.max(max, u.profile.userId), 0) + 1;
    const semMatch = input.semester.match(/\d+/);
    const semesterNumber = semMatch ? Number(semMatch[0]) : 5;
    const { salt, hash } = hashPassword(input.password);

    const profile: StudentProfile = {
      id: `user-${nextId}`,
      userId: nextId,
      username: `student${nextId}`,
      name: input.name.trim(),
      email: input.email.trim(),
      usn: cleanUsn,
      department: input.department.trim(),
      semester: input.semester,
      semesterNumber,
      attendanceThreshold: 75,
      university: 'Nitte Meenakshi Institute of Technology',
      avatarUrl: '',
    };

    const seedTemplate = createSeedDatabase().workspaces[1];
    const starterWorkspace: StudentWorkspaceState = {
      ...seedTemplate,
      subjects: seedTemplate.subjects.slice(0, 4),
      attendance: [],
      assignments: seedTemplate.assignments.slice(0, 3),
      examinations: seedTemplate.examinations.slice(0, 4).map((e) => ({
        ...e,
        conflict: undefined,
      })),
      conflicts: [],
      conflictHistory: [],
      documents: seedTemplate.documents.filter((d) => !d.hasConflict),
      documentInsights: seedTemplate.documentInsights.filter(
        (ins) => ins.type !== 'Conflicting Notice'
      ),
      notifications: [
        {
          id: `alt-welcome-${nextId}`,
          recordId: 1,
          title: `Welcome to CampusOrbit, ${profile.name.split(' ')[0]}`,
          message: `Workspace initialized for ${profile.department} (${profile.semester}). Upload PDF circulars on Documents to detect deadlines and conflicts.`,
          rawType: 'deadline',
          category: 'Deadline',
          timestamp: '27 Nov 2026 · 09:00 AM',
          createdAt: '2026-11-27T09:00:00',
          read: false,
          actionRoute: '/documents',
        },
      ],
      chatThreads: [
        {
          id: `thr-init-${nextId}`,
          title: 'New academic query',
          updatedAt: 'Just now',
          updatedAtIso: new Date().toISOString(),
          messages: [],
        },
      ],
    };

    const record: StoredUserRecord = {
      profile,
      passwordSalt: salt,
      passwordHash: hash,
    };

    this.db.users.push(record);
    this.db.workspaces[nextId] = starterWorkspace;
    this.saveDb();
    return record;
  }

  createSession(user: StudentProfile, rememberMe = true): SessionRecord {
    const token = crypto.randomBytes(32).toString('hex');
    const ttlMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
    const session: SessionRecord = {
      token,
      userId: user.userId,
      usn: user.usn,
      expiresAt: Date.now() + ttlMs,
    };
    this.sessions.set(token, session);
    this.saveSessions();
    return session;
  }

  getSession(token: string | undefined): SessionRecord | null {
    if (!token) return null;
    const session = this.sessions.get(token);
    if (!session) return null;
    if (session.expiresAt <= Date.now()) {
      this.sessions.delete(token);
      this.saveSessions();
      return null;
    }
    return session;
  }

  deleteSession(token: string | undefined) {
    if (!token) return;
    if (this.sessions.delete(token)) {
      this.saveSessions();
    }
  }

  getWorkspace(userId: number): StudentWorkspaceState | undefined {
    return this.db.workspaces[userId];
  }

  getWorkspacePayload(userId: number): WorkspacePayload | null {
    const user = this.findUserById(userId);
    const ws = this.getWorkspace(userId);
    if (!user || !ws) return null;

    return {
      user: user.profile,
      subjects: ws.subjects,
      settings: ws.settings,
      assignments: ws.assignments,
      examinations: ws.examinations,
      attendance: ws.attendance,
      timetable: ws.timetable,
      documents: ws.documents,
      documentInsights: ws.documentInsights,
      conflicts: ws.conflicts,
      conflictHistory: ws.conflictHistory,
      studyTasks: ws.studyTasks,
      events: ws.events,
      notifications: ws.notifications,
      chatThreads: ws.chatThreads,
      aiMode: process.env.GEMINI_API_KEY ? 'gemini-rag' : 'demo-rag',
    };
  }

  resetStudentWorkspace(userId: number): WorkspacePayload | null {
    const seed = createSeedDatabase();
    const seededUser = seed.users.find((u) => u.profile.userId === userId);
    const seededWs = seed.workspaces[userId];
    const currentUser = this.findUserById(userId);

    if (!currentUser) return null;

    if (seededUser && seededWs) {
      currentUser.profile = { ...seededUser.profile, avatarUrl: currentUser.profile.avatarUrl };
      this.db.workspaces[userId] = seededWs;
    } else {
      const ws = this.getWorkspace(userId);
      if (ws) {
        ws.notifications = ws.notifications.map((n) => ({ ...n, read: false }));
      }
    }
    this.saveDb();
    return this.getWorkspacePayload(userId);
  }
}

export const store = new StoreManager();
