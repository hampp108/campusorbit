import crypto from 'node:crypto';
import type {
  Assignment,
  AttendanceSubject,
  CampusDocument,
  CampusEvent,
  ChatThread,
  ConflictResolutionHistoryItem,
  DocumentConflict,
  DocumentInsight,
  Examination,
  NotificationItem,
  StudentProfile,
  StudyTask,
  Subject,
  TimetableSlot,
  UserSettings,
} from '../src/types/index.ts';

export interface StoredUserRecord {
  profile: StudentProfile;
  passwordSalt: string;
  passwordHash: string;
}

export interface StudentWorkspaceState {
  subjects: Subject[];
  settings: UserSettings;
  assignments: Assignment[];
  examinations: Examination[];
  timetable: TimetableSlot[];
  attendance: AttendanceSubject[];
  documents: CampusDocument[];
  documentInsights: DocumentInsight[];
  conflicts: DocumentConflict[];
  conflictHistory: ConflictResolutionHistoryItem[];
  studyTasks: StudyTask[];
  events: CampusEvent[];
  notifications: NotificationItem[];
  chatThreads: ChatThread[];
}

export interface DatabaseState {
  users: StoredUserRecord[];
  workspaces: Record<number, StudentWorkspaceState>;
}

export function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return { salt: usedSalt, hash };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

const SHARED_EVENTS: CampusEvent[] = [
  {
    id: 'evt-1',
    recordId: 1,
    title: 'CodeSprint 2026',
    date: '2026-12-05',
    venue: 'Main Auditorium',
    category: 'Tech',
    description: 'A 6-hour student coding challenge with beginner and advanced tracks.',
    imageUrl: '/src/assets/images/event_hackathon_1795802641831.jpg',
    sourceDoc: 'Campus_Events_December.pdf',
    registered: false,
  },
  {
    id: 'evt-2',
    recordId: 2,
    title: 'Campus Cultural Evening',
    date: '2026-12-09',
    venue: 'Open Air Theatre',
    category: 'Cultural',
    description: 'Music, dance and student performances.',
    imageUrl: '/src/assets/images/event_cultural_night_1795802641648.jpg',
    sourceDoc: 'Campus_Events_December.pdf',
    registered: false,
  },
  {
    id: 'evt-3',
    recordId: 3,
    title: 'Inter-Department Football',
    date: '2026-12-13',
    venue: 'College Sports Ground',
    category: 'Sports',
    description: 'Knockout football tournament for department teams.',
    imageUrl: '/src/assets/images/event_ai_seminar_1795802641740.jpg',
    sourceDoc: 'Campus_Events_December.pdf',
    registered: false,
  },
  {
    id: 'evt-4',
    recordId: 4,
    title: 'AI Project Showcase',
    date: '2026-12-18',
    venue: 'Innovation Lab',
    category: 'Tech',
    description: 'Student demonstrations of AI and software projects.',
    imageUrl: '/src/assets/images/event_hackathon_1795802641831.jpg',
    sourceDoc: 'Campus_Events_December.pdf',
    registered: false,
  },
];

function cloneEvents(): CampusEvent[] {
  return SHARED_EVENTS.map((e) => ({ ...e }));
}

export function createSeedDatabase(): DatabaseState {
  const demoCred = hashPassword('demo123');

  // --------------------------------------------------------------------------
  // STUDENT 1: Riya Sharma (1NT24CS084) - Computer Science, Sem 5
  // --------------------------------------------------------------------------
  const riyaProfile: StudentProfile = {
    id: 'user-1',
    userId: 1,
    username: 'student1',
    name: 'Riya Sharma',
    usn: '1NT24CS084',
    email: 'riya.sharma@campusorbit.edu',
    department: 'Computer Science',
    semester: 'Semester 5',
    semesterNumber: 5,
    attendanceThreshold: 75,
    university: 'Nitte Meenakshi Institute of Technology',
    avatarUrl: '/src/assets/images/avatar_student_1795802642559.jpg',
  };

  const riyaSubjects: Subject[] = [
    { id: 1, code: 'CS501', name: 'Database Management Systems', color: '#6366f1' },
    { id: 2, code: 'CS502', name: 'Operating Systems', color: '#06b6d4' },
    { id: 3, code: 'CS503', name: 'Computer Networks', color: '#f59e0b' },
    { id: 4, code: 'CS504', name: 'Software Engineering', color: '#10b981' },
    { id: 5, code: 'MA501', name: 'Engineering Mathematics', color: '#ec4899' },
  ];

  const riyaConflict: DocumentConflict = {
    id: 'conf-dbms-exam',
    subjectId: 1,
    courseCode: 'CS501',
    courseName: 'Database Management Systems',
    entityType: 'exam',
    title: 'Conflicting DBMS Exam Dates Across Two Notices',
    description:
      'Exam_Timetable_Official.pdf lists 10 Dec 2026 for CS501 DBMS, whereas Exam_Timetable_Revised.pdf lists 12 Dec 2026.',
    status: 'open',
    officialSource: {
      label: 'Official Notice',
      fileName: 'Exam_Timetable_Official.pdf',
      page: 1,
      statedValue: '2026-12-10',
      displayValue: '10 Dec 2026',
      issuedDate: '2026-11-20',
      excerpt:
        'Semester 5 Theory Examination Schedule: CS501 Database Management Systems — Date: 10 December 2026, Session: 09:30 AM – 12:30 PM, Hall: Block C.',
    },
    revisedSource: {
      label: 'Revised Notice',
      fileName: 'Exam_Timetable_Revised.pdf',
      page: 1,
      statedValue: '2026-12-12',
      displayValue: '12 Dec 2026',
      issuedDate: '2026-11-27',
      excerpt:
        'REVISED CIRCULAR (Ref: ExamCell/2026/Nov-27): CS501 Database Management Systems examination rescheduled from 10 Dec to 12 December 2026 (09:30 AM, Block C).',
    },
    recommendation: {
      suggestedChoice: 'revised',
      summary:
        'Suggestion: Exam_Timetable_Revised.pdf (12 Dec 2026) is newer (issued 27 Nov 2026) and likely supersedes Exam_Timetable_Official.pdf (issued 20 Nov 2026).',
      reasoning:
        'The Revised notice explicitly carries reference ExamCell/2026/Nov-27 and states that CS501 DBMS was rescheduled from 10 Dec to 12 Dec 2026. This is an AI-assisted suggestion; confirm with your Examination Cell if unsure.',
      sourceRefs: ['Exam_Timetable_Revised.pdf · Page 1', 'Exam_Timetable_Official.pdf · Page 1'],
      disclaimer: 'AI suggestion based on indexed circular dates and wording — student confirmation required.',
      generatedAt: '2026-11-27T08:12:00',
    },
  };

  const riyaWorkspace: StudentWorkspaceState = {
    subjects: riyaSubjects,
    settings: {
      theme: 'light',
      reducedMotion: false,
      highContrast: false,
      emailAlerts: true,
      attendanceWarnings: true,
      examReminders: true,
      eventDigests: true,
      attendanceThreshold: 75,
    },
    attendance: [
      { id: 'att-1', recordId: 1, subjectId: 1, courseCode: 'CS501', courseName: 'Database Management Systems', subjectColor: '#6366f1', attended: 72, total: 98, requiredPercentage: 75 },
      { id: 'att-2', recordId: 2, subjectId: 2, courseCode: 'CS502', courseName: 'Operating Systems', subjectColor: '#06b6d4', attended: 82, total: 100, requiredPercentage: 75 },
      { id: 'att-3', recordId: 3, subjectId: 3, courseCode: 'CS503', courseName: 'Computer Networks', subjectColor: '#f59e0b', attended: 88, total: 100, requiredPercentage: 75 },
      { id: 'att-4', recordId: 4, subjectId: 4, courseCode: 'CS504', courseName: 'Software Engineering', subjectColor: '#10b981', attended: 76, total: 96, requiredPercentage: 75 },
      { id: 'att-5', recordId: 5, subjectId: 5, courseCode: 'MA501', courseName: 'Engineering Mathematics', subjectColor: '#ec4899', attended: 90, total: 100, requiredPercentage: 75 },
    ],
    assignments: [
      { id: 'asg-1', recordId: 1, subjectId: 1, title: 'SQL Query Optimization Report', courseCode: 'CS501', courseName: 'Database Management Systems', subjectColor: '#6366f1', dueDate: '2026-11-30', status: 'pending', priority: 'high', sourceDoc: 'Assignment_Notice_01.pdf' },
      { id: 'asg-2', recordId: 2, subjectId: 2, title: 'Process Scheduling Worksheet', courseCode: 'CS502', courseName: 'Operating Systems', subjectColor: '#06b6d4', dueDate: '2026-12-02', status: 'pending', priority: 'high', sourceDoc: 'Assignment_Notice_01.pdf' },
      { id: 'asg-3', recordId: 3, subjectId: 3, title: 'TCP/IP Packet Analysis', courseCode: 'CS503', courseName: 'Computer Networks', subjectColor: '#f59e0b', dueDate: '2026-12-08', status: 'pending', priority: 'medium', sourceDoc: 'Assignment_Notice_01.pdf' },
      { id: 'asg-4', recordId: 4, subjectId: 4, title: 'Software Requirements Document', courseCode: 'CS504', courseName: 'Software Engineering', subjectColor: '#10b981', dueDate: '2026-12-12', status: 'in_progress', priority: 'low', sourceDoc: 'Assignment_Notice_01.pdf' },
    ],
    examinations: [
      {
        id: 'exm-1',
        recordId: 1,
        subjectId: 1,
        courseCode: 'CS501',
        courseName: 'Database Management Systems',
        subjectColor: '#6366f1',
        date: '2026-12-10',
        syllabus: 'ER model; relational algebra; SQL; normalization; transactions',
        syllabusUnits: ['ER model', 'relational algebra', 'SQL', 'normalization', 'transactions'],
        daysRemaining: 13,
        verifiedSource: 'Exam_Timetable_Official.pdf',
        conflict: {
          conflictId: 'conf-dbms-exam',
          subjectId: 1,
          courseCode: 'CS501',
          courseName: 'Database Management Systems',
          officialDoc: 'Exam_Timetable_Official.pdf',
          officialDate: '2026-12-10',
          officialPages: 2,
          revisedDoc: 'Exam_Timetable_Revised.pdf',
          revisedDate: '2026-12-12',
          revisedPages: 1,
          newerDoc: 'Exam_Timetable_Revised.pdf',
          recommendation: riyaConflict.recommendation.summary,
          status: 'open',
        },
      },
      { id: 'exm-2', recordId: 2, subjectId: 2, courseCode: 'CS502', courseName: 'Operating Systems', subjectColor: '#06b6d4', date: '2026-12-16', syllabus: 'Processes; CPU scheduling; synchronization; deadlocks; memory management', syllabusUnits: ['Processes', 'CPU scheduling', 'synchronization', 'deadlocks', 'memory management'], daysRemaining: 19, verifiedSource: 'Exam_Timetable_Official.pdf' },
      { id: 'exm-3', recordId: 3, subjectId: 3, courseCode: 'CS503', courseName: 'Computer Networks', subjectColor: '#f59e0b', date: '2026-12-19', syllabus: 'OSI model; TCP/IP; routing; congestion control; transport protocols', syllabusUnits: ['OSI model', 'TCP/IP', 'routing', 'congestion control', 'transport protocols'], daysRemaining: 22, verifiedSource: 'Exam_Timetable_Official.pdf' },
      { id: 'exm-4', recordId: 4, subjectId: 4, courseCode: 'CS504', courseName: 'Software Engineering', subjectColor: '#10b981', date: '2026-12-22', syllabus: 'SDLC; requirements; design; testing; maintenance', syllabusUnits: ['SDLC', 'requirements', 'design', 'testing', 'maintenance'], daysRemaining: 25, verifiedSource: 'Exam_Timetable_Official.pdf' },
      { id: 'exm-5', recordId: 5, subjectId: 5, courseCode: 'MA501', courseName: 'Engineering Mathematics', subjectColor: '#ec4899', date: '2026-12-24', syllabus: 'Matrices; differential equations; probability; numerical methods', syllabusUnits: ['Matrices', 'differential equations', 'probability', 'numerical methods'], daysRemaining: 27, verifiedSource: 'Exam_Timetable_Official.pdf' },
    ],
    timetable: [
      { id: 'tt-1', recordId: 1, subjectId: 1, day: 'Monday', startTime: '09:00', endTime: '10:00', courseCode: 'CS501', courseName: 'Database Management Systems', subjectColor: '#6366f1', room: 'C-201', isDatasetRecord: true },
      { id: 'tt-2', recordId: 2, subjectId: 2, day: 'Monday', startTime: '10:15', endTime: '11:15', courseCode: 'CS502', courseName: 'Operating Systems', subjectColor: '#06b6d4', room: 'C-202', isDatasetRecord: true },
      { id: 'tt-3', recordId: 3, subjectId: 3, day: 'Monday', startTime: '11:30', endTime: '12:30', courseCode: 'CS503', courseName: 'Computer Networks', subjectColor: '#f59e0b', room: 'Lab-1', isDatasetRecord: true },
      { id: 'tt-4', recordId: 4, subjectId: 4, day: 'Tuesday', startTime: '09:00', endTime: '10:00', courseCode: 'CS504', courseName: 'Software Engineering', subjectColor: '#10b981', room: 'C-203', isDatasetRecord: true },
      { id: 'tt-5', recordId: 5, subjectId: 5, day: 'Tuesday', startTime: '10:15', endTime: '11:15', courseCode: 'MA501', courseName: 'Engineering Mathematics', subjectColor: '#ec4899', room: 'B-105', isDatasetRecord: true },
      { id: 'tt-6', recordId: 6, subjectId: 1, day: 'Tuesday', startTime: '11:30', endTime: '12:30', courseCode: 'CS501', courseName: 'Database Management Systems', subjectColor: '#6366f1', room: 'C-201', isDatasetRecord: true },
      { id: 'tt-7', recordId: 7, subjectId: 2, day: 'Wednesday', startTime: '09:00', endTime: '10:00', courseCode: 'CS502', courseName: 'Operating Systems', subjectColor: '#06b6d4', room: 'C-202', isDatasetRecord: true },
      { id: 'tt-8', recordId: 8, subjectId: 3, day: 'Wednesday', startTime: '10:15', endTime: '11:15', courseCode: 'CS503', courseName: 'Computer Networks', subjectColor: '#f59e0b', room: 'Lab-1', isDatasetRecord: true },
      { id: 'tt-9', recordId: 9, subjectId: 4, day: 'Wednesday', startTime: '11:30', endTime: '12:30', courseCode: 'CS504', courseName: 'Software Engineering', subjectColor: '#10b981', room: 'C-203', isDatasetRecord: true },
      { id: 'tt-10', recordId: 10, subjectId: 5, day: 'Thursday', startTime: '09:00', endTime: '10:00', courseCode: 'MA501', courseName: 'Engineering Mathematics', subjectColor: '#ec4899', room: 'B-105', isDatasetRecord: true },
      { id: 'tt-11', recordId: 11, subjectId: 1, day: 'Thursday', startTime: '10:15', endTime: '11:15', courseCode: 'CS501', courseName: 'Database Management Systems', subjectColor: '#6366f1', room: 'C-201', isDatasetRecord: true },
      { id: 'tt-12', recordId: 12, subjectId: 2, day: 'Thursday', startTime: '11:30', endTime: '12:30', courseCode: 'CS502', courseName: 'Operating Systems', subjectColor: '#06b6d4', room: 'C-202', isDatasetRecord: true },
      { id: 'tt-13', recordId: 13, subjectId: 3, day: 'Friday', startTime: '09:00', endTime: '10:00', courseCode: 'CS503', courseName: 'Computer Networks', subjectColor: '#f59e0b', room: 'Lab-1', isDatasetRecord: true },
      { id: 'tt-14', recordId: 14, subjectId: 4, day: 'Friday', startTime: '10:15', endTime: '11:15', courseCode: 'CS504', courseName: 'Software Engineering', subjectColor: '#10b981', room: 'C-203', isDatasetRecord: true },
      { id: 'tt-15', recordId: 15, subjectId: 5, day: 'Friday', startTime: '11:30', endTime: '12:30', courseCode: 'MA501', courseName: 'Engineering Mathematics', subjectColor: '#ec4899', room: 'B-105', isDatasetRecord: true },
      { id: 'tt-16', recordId: 16, subjectId: 1, day: 'Saturday', startTime: '09:00', endTime: '10:00', courseCode: 'CS501', courseName: 'Database Management Systems', subjectColor: '#6366f1', room: 'C-201', isDatasetRecord: true },
    ],
    documents: [
      {
        id: 'doc-1',
        recordId: 1,
        title: 'Attendance Policy Circular',
        fileName: 'Attendance_Policy.pdf',
        uploadDate: '2026-11-15',
        category: 'Policy',
        status: 'Indexed',
        pageCount: 2,
        chunkCount: 4,
        datasetSummary: 'Policy PDF indexed into 4 chunks. Specifies the 75% minimum attendance eligibility threshold per subject.',
        verifiedFacts: [
          'Minimum attendance requirement cited on Page 1: 75%.',
          'Students below 75% require condonation or consecutive make-up sessions.',
        ],
        indexedChunks: [
          { id: 'chk-1-1', page: 1, section: 'Attendance Eligibility Rule', text: 'The minimum attendance requirement is 75% in each theory and laboratory course to appear for semester-end examinations.' },
          { id: 'chk-1-2', page: 2, section: 'Condonation & Medical Leave', text: 'Medical condonation up to 5% (70%–74.99%) requires Head of Department approval and verified medical documentation.' },
        ],
      },
      {
        id: 'doc-2',
        recordId: 2,
        title: 'Official Examination Timetable',
        fileName: 'Exam_Timetable_Official.pdf',
        uploadDate: '2026-11-20',
        category: 'Notice',
        status: 'Conflict Flagged',
        pageCount: 2,
        chunkCount: 5,
        hasConflict: true,
        datasetSummary: 'Official examination notice PDF indexed into 5 chunks. Lists CS501 DBMS examination on 10 December 2026.',
        verifiedFacts: [
          'Official DBMS examination date: 10 December 2026.',
          'Conflict flagged against newer Exam_Timetable_Revised.pdf (12 December 2026).',
        ],
        indexedChunks: [
          { id: 'chk-2-1', page: 1, section: 'Semester 5 Exam Schedule', text: riyaConflict.officialSource.excerpt },
          { id: 'chk-2-2', page: 2, section: 'CS502–MA501 Dates', text: 'CS502 Operating Systems: 2026-12-16; CS503 Computer Networks: 2026-12-19; CS504 Software Engineering: 2026-12-22; MA501 Engineering Mathematics: 2026-12-24.' },
        ],
      },
      {
        id: 'doc-3',
        recordId: 3,
        title: 'Revised Examination Timetable',
        fileName: 'Exam_Timetable_Revised.pdf',
        uploadDate: '2026-11-27',
        category: 'Notice',
        status: 'Conflict Flagged',
        pageCount: 1,
        chunkCount: 3,
        hasConflict: true,
        datasetSummary: 'Newer revised examination notice PDF indexed into 3 chunks. Lists CS501 DBMS examination on 12 December 2026.',
        verifiedFacts: [
          'Revised DBMS examination date: 12 December 2026 (issued 2026-11-27).',
          'Conflict flagged against Exam_Timetable_Official.pdf (10 December 2026).',
        ],
        indexedChunks: [
          { id: 'chk-3-1', page: 1, section: 'Revised CS501 Schedule', text: riyaConflict.revisedSource.excerpt },
        ],
      },
      {
        id: 'doc-4',
        recordId: 4,
        title: 'Semester 5 Assignment Notice 01',
        fileName: 'Assignment_Notice_01.pdf',
        uploadDate: '2026-11-22',
        category: 'Notice',
        status: 'Indexed',
        pageCount: 2,
        chunkCount: 4,
        datasetSummary: 'Assignment circular PDF indexed into 4 chunks covering 4 Semester 5 coursework deadlines.',
        verifiedFacts: [
          'CS501: SQL Query Optimization Report (due 2026-11-30).',
          'CS502: Process Scheduling Worksheet (due 2026-12-02).',
          'CS503: TCP/IP Packet Analysis (due 2026-12-08).',
          'CS504: Software Requirements Document (due 2026-12-12).',
        ],
        indexedChunks: [
          { id: 'chk-4-1', page: 1, section: 'Semester 5 Assignment Deadlines', text: 'SQL Query Optimization Report (CS501) due 2026-11-30. Process Scheduling Worksheet (CS502) due 2026-12-02. TCP/IP Packet Analysis (CS503) due 2026-12-08. Software Requirements Document (CS504) due 2026-12-12.' },
        ],
      },
      {
        id: 'doc-5',
        recordId: 5,
        title: 'December Campus Events Notice',
        fileName: 'Campus_Events_December.pdf',
        uploadDate: '2026-11-25',
        category: 'Event',
        status: 'Indexed',
        pageCount: 1,
        chunkCount: 3,
        datasetSummary: 'December campus events circular covering CodeSprint 2026, Cultural Evening, Inter-Department Football, and AI Project Showcase.',
        verifiedFacts: [
          'CodeSprint 2026 (2026-12-05, Main Auditorium).',
          'AI Project Showcase (2026-12-18, Innovation Lab).',
        ],
        indexedChunks: [
          { id: 'chk-5-1', page: 1, section: 'December Events Calendar', text: 'CodeSprint 2026 on 2026-12-05 at Main Auditorium; Campus Cultural Evening on 2026-12-09 at Open Air Theatre; Inter-Department Football on 2026-12-13; AI Project Showcase on 2026-12-18.' },
        ],
      },
    ],
    documentInsights: [
      {
        id: 'ins-conflict-dbms',
        type: 'Conflicting Notice',
        title: 'Conflicting DBMS Exam Dates Across Two Notices',
        detail: 'Exam_Timetable_Official.pdf states 10 Dec 2026 for DBMS (CS501), whereas the newer Exam_Timetable_Revised.pdf states 12 Dec 2026.',
        sourceDoc: 'Exam_Timetable_Official.pdf · Exam_Timetable_Revised.pdf',
        dateLabel: '2026-12-10 / 2026-12-12',
        severity: 'critical',
        conflictId: 'conf-dbms-exam',
      },
      {
        id: 'ins-attendance-policy',
        type: 'Attendance Rule',
        title: 'Minimum 75% Attendance Requirement (DBMS at 73.47%)',
        detail: 'Attendance_Policy.pdf (Page 1) specifies a 75% minimum requirement. CS501 DBMS is currently 72/98 (73.47%) and needs 6 consecutive classes to reach 75%.',
        sourceDoc: 'Attendance_Policy.pdf (Page 1)',
        dateLabel: '2026-11-27',
        severity: 'warning',
      },
      {
        id: 'ins-assignment-deadline',
        type: 'Deadline',
        title: 'SQL Query Optimization Report Due 30 Nov 2026',
        detail: 'Assignment_Notice_01.pdf lists 4 upcoming deadlines starting with CS501 SQL Query Optimization Report on 2026-11-30.',
        sourceDoc: 'Assignment_Notice_01.pdf',
        dateLabel: '2026-11-30',
        severity: 'warning',
      },
      {
        id: 'ins-campus-events',
        type: 'Campus Events',
        title: '4 December Campus Events Scheduled',
        detail: 'Campus_Events_December.pdf covers CodeSprint 2026 (Dec 05), Cultural Evening (Dec 09), Football (Dec 13), and AI Showcase (Dec 18).',
        sourceDoc: 'Campus_Events_December.pdf',
        dateLabel: '2026-12-05',
        severity: 'info',
      },
    ],
    conflicts: [riyaConflict],
    conflictHistory: [],
    studyTasks: [
      { id: 'rem-1', recordId: 1, title: 'Submit SQL Query Optimization Report', subjectId: 1, courseCode: 'CS501', courseName: 'Database Management Systems', remindAt: '2026-11-29T18:00:00', dateLabel: '29 Nov 2026', timeLabel: '06:00 PM', completed: false, priority: 'high', relationLabel: 'Linked to assignment due 2026-11-30', sourceType: 'reminder' },
      { id: 'rem-2', recordId: 2, title: 'Revise DBMS normalization', subjectId: 1, courseCode: 'CS501', courseName: 'Database Management Systems', remindAt: '2026-12-07T19:00:00', dateLabel: '07 Dec 2026', timeLabel: '07:00 PM', completed: false, priority: 'medium', relationLabel: 'Exam prep · CS501 (2026-12-10)', sourceType: 'reminder' },
      { id: 'rem-3', recordId: 3, title: 'Prepare for DBMS examination', subjectId: 1, courseCode: 'CS501', courseName: 'Database Management Systems', remindAt: '2026-12-09T17:00:00', dateLabel: '09 Dec 2026', timeLabel: '05:00 PM', completed: false, priority: 'medium', relationLabel: 'Exam prep · CS501 (2026-12-10)', sourceType: 'reminder' },
    ],
    events: cloneEvents(),
    notifications: [
      { id: 'alt-1', recordId: 1, title: 'Attendance Warning · CS501 DBMS', message: 'DBMS attendance is 73.47%, below the required 75%.', rawType: 'attendance', category: 'Attendance', timestamp: '27 Nov 2026 · 08:00 AM', createdAt: '2026-11-27T08:00:00', read: false, actionRoute: '/attendance' },
      { id: 'alt-2', recordId: 2, title: 'Upcoming Assignment Deadline', message: 'SQL Query Optimization Report is due on 30 Nov 2026.', rawType: 'deadline', category: 'Deadline', timestamp: '27 Nov 2026 · 08:05 AM', createdAt: '2026-11-27T08:05:00', read: false, actionRoute: '/planner' },
      { id: 'alt-3', recordId: 3, title: 'Exam Notice Conflict Detected', message: 'Two exam notices show different DBMS examination dates (10 Dec vs 12 Dec). Resolve on Document Intelligence.', rawType: 'conflict', category: 'Conflict', timestamp: '27 Nov 2026 · 08:10 AM', createdAt: '2026-11-27T08:10:00', read: false, actionRoute: '/documents' },
    ],
    chatThreads: [
      {
        id: 'thr-riya-1',
        title: 'What is the minimum attendance required?',
        updatedAt: 'Today · 09:00 AM',
        updatedAtIso: '2026-11-27T09:00:02.000Z',
        messages: [
          {
            id: 'msg-1',
            role: 'user',
            content: 'What is the minimum attendance required?',
            timestamp: '09:00 AM',
            createdAtIso: '2026-11-27T09:00:00.000Z',
          },
          {
            id: 'msg-2',
            role: 'assistant',
            content:
              'The minimum attendance requirement is **75%** per subject.\n\n- **Source:** `Attendance_Policy.pdf` (Page 1)\n- **Attention needed:** **CS501 Database Management Systems** is currently at **73.47% (72 / 98)**, so you need **6 consecutive classes** to cross 75%.',
            timestamp: '09:00 AM',
            createdAtIso: '2026-11-27T09:00:02.000Z',
            agent: 'academics',
            feedback: '',
            citations: [
              {
                id: 'cit-riya-1',
                documentTitle: 'Attendance_Policy.pdf',
                section: 'Attendance Eligibility Rule',
                page: 1,
                excerpt: 'The minimum attendance requirement is 75% in each theory and laboratory course to appear for semester-end examinations.',
              },
            ],
            followUps: [
              'Which subject is below 75%?',
              'What is the DBMS exam date?',
              'Which assignments are due soon?',
            ],
          },
        ],
      },
    ],
  };

  // --------------------------------------------------------------------------
  // STUDENT 2: Aarav Kulkarni (1NT24EC042) - Electronics & Communication, Sem 3
  // --------------------------------------------------------------------------
  const aaravProfile: StudentProfile = {
    id: 'user-2',
    userId: 2,
    username: 'student2',
    name: 'Aarav Kulkarni',
    usn: '1NT24EC042',
    email: 'aarav.kulkarni@campusorbit.edu',
    department: 'Electronics & Communication',
    semester: 'Semester 3',
    semesterNumber: 3,
    attendanceThreshold: 75,
    university: 'Nitte Meenakshi Institute of Technology',
    avatarUrl: '',
  };

  const aaravSubjects: Subject[] = [
    { id: 101, code: 'EC301', name: 'Digital Signal Processing', color: '#6366f1' },
    { id: 102, code: 'EC302', name: 'Analog Electronic Circuits', color: '#06b6d4' },
    { id: 103, code: 'EC303', name: 'Signals & Systems', color: '#f59e0b' },
    { id: 104, code: 'EC304', name: 'Microcontrollers & Embedded Systems', color: '#10b981' },
  ];

  const aaravConflict: DocumentConflict = {
    id: 'conf-dsp-exam',
    subjectId: 101,
    courseCode: 'EC301',
    courseName: 'Digital Signal Processing',
    entityType: 'exam',
    title: 'Conflicting DSP Exam Dates Across Two ECE Notices',
    description:
      'ECE_Midterm_Schedule.pdf lists 09 Dec 2026 for EC301 DSP, whereas ECE_Midterm_Revised.pdf lists 11 Dec 2026.',
    status: 'open',
    officialSource: {
      label: 'Official Notice',
      fileName: 'ECE_Midterm_Schedule.pdf',
      page: 1,
      statedValue: '2026-12-09',
      displayValue: '09 Dec 2026',
      issuedDate: '2026-11-18',
      excerpt:
        'Department of ECE Semester 3 Exam Schedule: EC301 Digital Signal Processing — Date: 09 December 2026, Room: EC-Block Hall 2.',
    },
    revisedSource: {
      label: 'Revised Notice',
      fileName: 'ECE_Midterm_Revised.pdf',
      page: 1,
      statedValue: '2026-12-11',
      displayValue: '11 Dec 2026',
      issuedDate: '2026-11-26',
      excerpt:
        'REVISED ECE NOTICE (26 Nov 2026): Due to IEEE Symposium setup, EC301 Digital Signal Processing exam is moved from 09 Dec to 11 December 2026.',
    },
    recommendation: {
      suggestedChoice: 'revised',
      summary:
        'Suggestion: ECE_Midterm_Revised.pdf (11 Dec 2026) was issued 8 days later and cites the IEEE Symposium conflict.',
      reasoning:
        'ECE_Midterm_Revised.pdf (26 Nov 2026) explicitly supersedes the 18 Nov schedule for EC301 Digital Signal Processing.',
      sourceRefs: ['ECE_Midterm_Revised.pdf · Page 1', 'ECE_Midterm_Schedule.pdf · Page 1'],
      disclaimer: 'AI suggestion based on notice issue timestamps — verify with ECE department office.',
      generatedAt: '2026-11-27T08:15:00',
    },
  };

  const aaravWorkspace: StudentWorkspaceState = {
    subjects: aaravSubjects,
    settings: {
      theme: 'light',
      reducedMotion: false,
      highContrast: false,
      emailAlerts: true,
      attendanceWarnings: true,
      examReminders: true,
      eventDigests: true,
      attendanceThreshold: 75,
    },
    attendance: [
      { id: 'att-201', recordId: 201, subjectId: 101, courseCode: 'EC301', courseName: 'Digital Signal Processing', subjectColor: '#6366f1', attended: 34, total: 48, requiredPercentage: 75 },
      { id: 'att-202', recordId: 202, subjectId: 102, courseCode: 'EC302', courseName: 'Analog Electronic Circuits', subjectColor: '#06b6d4', attended: 42, total: 50, requiredPercentage: 75 },
      { id: 'att-203', recordId: 203, subjectId: 103, courseCode: 'EC303', courseName: 'Signals & Systems', subjectColor: '#f59e0b', attended: 39, total: 46, requiredPercentage: 75 },
      { id: 'att-204', recordId: 204, subjectId: 104, courseCode: 'EC304', courseName: 'Microcontrollers & Embedded Systems', subjectColor: '#10b981', attended: 40, total: 45, requiredPercentage: 75 },
    ],
    assignments: [
      { id: 'asg-201', recordId: 201, subjectId: 101, title: 'FIR Filter Design in MATLAB', courseCode: 'EC301', courseName: 'Digital Signal Processing', subjectColor: '#6366f1', dueDate: '2026-12-01', status: 'pending', priority: 'high', sourceDoc: 'ECE_Lab_Manual_03.pdf' },
      { id: 'asg-202', recordId: 202, subjectId: 102, title: 'BJT Amplifier Biasing Report', courseCode: 'EC302', courseName: 'Analog Electronic Circuits', subjectColor: '#06b6d4', dueDate: '2026-12-04', status: 'in_progress', priority: 'medium', sourceDoc: 'ECE_Lab_Manual_03.pdf' },
      { id: 'asg-203', recordId: 203, subjectId: 104, title: 'ARM Cortex-M4 Timer Lab', courseCode: 'EC304', courseName: 'Microcontrollers & Embedded Systems', subjectColor: '#10b981', dueDate: '2026-12-09', status: 'pending', priority: 'medium', sourceDoc: 'ECE_Lab_Manual_03.pdf' },
    ],
    examinations: [
      {
        id: 'exm-201',
        recordId: 201,
        subjectId: 101,
        courseCode: 'EC301',
        courseName: 'Digital Signal Processing',
        subjectColor: '#6366f1',
        date: '2026-12-09',
        syllabus: 'DFT; FFT algorithms; IIR & FIR filter design; Z-transform',
        syllabusUnits: ['DFT', 'FFT algorithms', 'IIR & FIR filter design', 'Z-transform'],
        daysRemaining: 12,
        verifiedSource: 'ECE_Midterm_Schedule.pdf',
        conflict: {
          conflictId: 'conf-dsp-exam',
          subjectId: 101,
          courseCode: 'EC301',
          courseName: 'Digital Signal Processing',
          officialDoc: 'ECE_Midterm_Schedule.pdf',
          officialDate: '2026-12-09',
          officialPages: 1,
          revisedDoc: 'ECE_Midterm_Revised.pdf',
          revisedDate: '2026-12-11',
          revisedPages: 1,
          newerDoc: 'ECE_Midterm_Revised.pdf',
          recommendation: aaravConflict.recommendation.summary,
          status: 'open',
        },
      },
      { id: 'exm-202', recordId: 202, subjectId: 102, courseCode: 'EC302', courseName: 'Analog Electronic Circuits', subjectColor: '#06b6d4', date: '2026-12-14', syllabus: 'MOSFET amplifiers; feedback topologies; oscillators; power stages', syllabusUnits: ['MOSFET amplifiers', 'feedback topologies', 'oscillators', 'power stages'], daysRemaining: 17, verifiedSource: 'ECE_Midterm_Schedule.pdf' },
      { id: 'exm-203', recordId: 203, subjectId: 103, courseCode: 'EC303', courseName: 'Signals & Systems', subjectColor: '#f59e0b', date: '2026-12-17', syllabus: 'Fourier series; Laplace transform; LTI convolution; sampling theorem', syllabusUnits: ['Fourier series', 'Laplace transform', 'LTI convolution', 'sampling theorem'], daysRemaining: 20, verifiedSource: 'ECE_Midterm_Schedule.pdf' },
      { id: 'exm-204', recordId: 204, subjectId: 104, courseCode: 'EC304', courseName: 'Microcontrollers & Embedded Systems', subjectColor: '#10b981', date: '2026-12-21', syllabus: 'ARM architecture; interrupts; UART/SPI; RTOS basics', syllabusUnits: ['ARM architecture', 'interrupts', 'UART/SPI', 'RTOS basics'], daysRemaining: 24, verifiedSource: 'ECE_Midterm_Schedule.pdf' },
    ],
    timetable: [
      { id: 'tt-201', recordId: 201, subjectId: 101, day: 'Monday', startTime: '09:00', endTime: '10:00', courseCode: 'EC301', courseName: 'Digital Signal Processing', subjectColor: '#6366f1', room: 'E-104', isDatasetRecord: true },
      { id: 'tt-202', recordId: 202, subjectId: 102, day: 'Monday', startTime: '10:15', endTime: '11:15', courseCode: 'EC302', courseName: 'Analog Electronic Circuits', subjectColor: '#06b6d4', room: 'E-106', isDatasetRecord: true },
      { id: 'tt-203', recordId: 203, subjectId: 103, day: 'Tuesday', startTime: '09:00', endTime: '10:00', courseCode: 'EC303', courseName: 'Signals & Systems', subjectColor: '#f59e0b', room: 'E-104', isDatasetRecord: true },
      { id: 'tt-204', recordId: 204, subjectId: 104, day: 'Tuesday', startTime: '11:30', endTime: '12:30', courseCode: 'EC304', courseName: 'Microcontrollers & Embedded Systems', subjectColor: '#10b981', room: 'Embed-Lab', isDatasetRecord: true },
      { id: 'tt-205', recordId: 205, subjectId: 101, day: 'Wednesday', startTime: '10:15', endTime: '11:15', courseCode: 'EC301', courseName: 'Digital Signal Processing', subjectColor: '#6366f1', room: 'DSP-Lab', isDatasetRecord: true },
      { id: 'tt-206', recordId: 206, subjectId: 102, day: 'Thursday', startTime: '09:00', endTime: '10:00', courseCode: 'EC302', courseName: 'Analog Electronic Circuits', subjectColor: '#06b6d4', room: 'VLSI-1', isDatasetRecord: true },
      { id: 'tt-207', recordId: 207, subjectId: 101, day: 'Friday', startTime: '09:00', endTime: '10:00', courseCode: 'EC301', courseName: 'Digital Signal Processing', subjectColor: '#6366f1', room: 'E-104', isDatasetRecord: true },
      { id: 'tt-208', recordId: 208, subjectId: 103, day: 'Friday', startTime: '10:15', endTime: '11:15', courseCode: 'EC303', courseName: 'Signals & Systems', subjectColor: '#f59e0b', room: 'E-104', isDatasetRecord: true },
      { id: 'tt-209', recordId: 209, subjectId: 104, day: 'Friday', startTime: '11:30', endTime: '12:30', courseCode: 'EC304', courseName: 'Microcontrollers & Embedded Systems', subjectColor: '#10b981', room: 'Embed-Lab', isDatasetRecord: true },
      { id: 'tt-210', recordId: 210, subjectId: 102, day: 'Saturday', startTime: '09:00', endTime: '10:00', courseCode: 'EC302', courseName: 'Analog Electronic Circuits', subjectColor: '#06b6d4', room: 'E-106', isDatasetRecord: true },
    ],
    documents: [
      {
        id: 'doc-201',
        recordId: 201,
        title: 'Attendance Policy Circular',
        fileName: 'Attendance_Policy.pdf',
        uploadDate: '2026-11-15',
        category: 'Policy',
        status: 'Indexed',
        pageCount: 2,
        chunkCount: 4,
        datasetSummary: 'University attendance policy specifying 75% minimum requirement.',
        verifiedFacts: ['Minimum attendance requirement: 75% per course.'],
        indexedChunks: [
          { id: 'chk-201-1', page: 1, section: 'Attendance Eligibility Rule', text: 'The minimum attendance requirement is 75% in each theory and laboratory course.' },
        ],
      },
      {
        id: 'doc-202',
        recordId: 202,
        title: 'ECE Semester 3 Exam Schedule',
        fileName: 'ECE_Midterm_Schedule.pdf',
        uploadDate: '2026-11-18',
        category: 'Notice',
        status: 'Conflict Flagged',
        pageCount: 1,
        chunkCount: 3,
        hasConflict: true,
        datasetSummary: 'Official ECE Semester 3 schedule listing EC301 DSP on 09 December 2026.',
        verifiedFacts: ['EC301 DSP scheduled for 09 Dec 2026.', 'Conflict flagged against ECE_Midterm_Revised.pdf (11 Dec 2026).'],
        indexedChunks: [{ id: 'chk-202-1', page: 1, section: 'ECE Exam Timetable', text: aaravConflict.officialSource.excerpt }],
      },
      {
        id: 'doc-203',
        recordId: 203,
        title: 'Revised ECE Exam Schedule',
        fileName: 'ECE_Midterm_Revised.pdf',
        uploadDate: '2026-11-26',
        category: 'Notice',
        status: 'Conflict Flagged',
        pageCount: 1,
        chunkCount: 2,
        hasConflict: true,
        datasetSummary: 'Revised ECE schedule moving EC301 DSP to 11 December 2026.',
        verifiedFacts: ['EC301 DSP moved to 11 Dec 2026 due to IEEE Symposium.'],
        indexedChunks: [{ id: 'chk-203-1', page: 1, section: 'Revised ECE Notice', text: aaravConflict.revisedSource.excerpt }],
      },
      {
        id: 'doc-204',
        recordId: 204,
        title: 'ECE Semester 3 Lab Manual & Submissions',
        fileName: 'ECE_Lab_Manual_03.pdf',
        uploadDate: '2026-11-21',
        category: 'Notice',
        status: 'Indexed',
        pageCount: 3,
        chunkCount: 5,
        datasetSummary: 'Laboratory submission schedule for EC301, EC302, and EC304.',
        verifiedFacts: ['FIR Filter Design in MATLAB due 2026-12-01.', 'BJT Amplifier Biasing Report due 2026-12-04.'],
        indexedChunks: [
          { id: 'chk-204-1', page: 1, section: 'ECE Lab Deadlines', text: 'EC301 FIR Filter Design in MATLAB due 2026-12-01; EC302 BJT Amplifier Biasing Report due 2026-12-04; EC304 ARM Cortex-M4 Timer Lab due 2026-12-09.' },
        ],
      },
    ],
    documentInsights: [
      {
        id: 'ins-201',
        type: 'Conflicting Notice',
        title: 'Conflicting EC301 DSP Exam Dates (09 Dec vs 11 Dec)',
        detail: 'ECE_Midterm_Schedule.pdf states 09 Dec 2026 while ECE_Midterm_Revised.pdf states 11 Dec 2026.',
        sourceDoc: 'ECE_Midterm_Schedule.pdf · ECE_Midterm_Revised.pdf',
        dateLabel: '2026-12-09 / 2026-12-11',
        severity: 'critical',
        conflictId: 'conf-dsp-exam',
      },
      {
        id: 'ins-202',
        type: 'Attendance Rule',
        title: 'EC301 Digital Signal Processing at 70.83%',
        detail: 'Currently 34/48 (70.83%), below 75%. Attend 8 consecutive classes to reach 75%.',
        sourceDoc: 'Attendance_Policy.pdf (Page 1)',
        dateLabel: '2026-11-27',
        severity: 'warning',
      },
      {
        id: 'ins-203',
        type: 'Deadline',
        title: 'FIR Filter Design in MATLAB Due 01 Dec 2026',
        detail: 'ECE_Lab_Manual_03.pdf sets submission deadline for 01 Dec 2026.',
        sourceDoc: 'ECE_Lab_Manual_03.pdf',
        dateLabel: '2026-12-01',
        severity: 'warning',
      },
    ],
    conflicts: [aaravConflict],
    conflictHistory: [],
    studyTasks: [
      { id: 'rem-201', recordId: 201, title: 'Complete FIR Filter Design in MATLAB', subjectId: 101, courseCode: 'EC301', courseName: 'Digital Signal Processing', remindAt: '2026-11-30T18:00:00', dateLabel: '30 Nov 2026', timeLabel: '06:00 PM', completed: false, priority: 'high', relationLabel: 'Linked to assignment due 2026-12-01', sourceType: 'reminder' },
      { id: 'rem-202', recordId: 202, title: 'Practice FFT Butterfly Diagrams', subjectId: 101, courseCode: 'EC301', courseName: 'Digital Signal Processing', remindAt: '2026-12-06T19:00:00', dateLabel: '06 Dec 2026', timeLabel: '07:00 PM', completed: false, priority: 'medium', relationLabel: 'Exam prep · EC301 (2026-12-09)', sourceType: 'reminder' },
    ],
    events: cloneEvents(),
    notifications: [
      { id: 'alt-201', recordId: 201, title: 'Attendance Warning · EC301 DSP', message: 'Digital Signal Processing attendance is 70.83% (34/48), below 75%.', rawType: 'attendance', category: 'Attendance', timestamp: '27 Nov 2026 · 08:15 AM', createdAt: '2026-11-27T08:15:00', read: false, actionRoute: '/attendance' },
      { id: 'alt-202', recordId: 202, title: 'Upcoming Lab Deadline', message: 'FIR Filter Design in MATLAB is due on 01 Dec 2026.', rawType: 'deadline', category: 'Deadline', timestamp: '27 Nov 2026 · 08:20 AM', createdAt: '2026-11-27T08:20:00', read: false, actionRoute: '/planner' },
      { id: 'alt-203', recordId: 203, title: 'ECE Exam Date Conflict Detected', message: 'ECE_Midterm_Schedule.pdf (09 Dec) conflicts with ECE_Midterm_Revised.pdf (11 Dec) for EC301 DSP.', rawType: 'conflict', category: 'Conflict', timestamp: '27 Nov 2026 · 08:25 AM', createdAt: '2026-11-27T08:25:00', read: false, actionRoute: '/documents' },
    ],
    chatThreads: [
      {
        id: 'thr-aarav-1',
        title: 'How many DSP classes do I need to reach 75%?',
        updatedAt: 'Today · 09:15 AM',
        updatedAtIso: '2026-11-27T09:15:02.000Z',
        messages: [
          {
            id: 'msg-201',
            role: 'user',
            content: 'How many DSP classes do I need to reach 75%?',
            timestamp: '09:15 AM',
            createdAtIso: '2026-11-27T09:15:00.000Z',
          },
          {
            id: 'msg-202',
            role: 'assistant',
            content:
              'For **EC301 Digital Signal Processing**, you are currently at **70.83% (34 / 48 classes)**.\n\n- To reach the **75%** minimum requirement (`Attendance_Policy.pdf · Page 1`), you need **8 consecutive classes** (reaching **42 / 56 = 75.00%**).',
            timestamp: '09:15 AM',
            createdAtIso: '2026-11-27T09:15:02.000Z',
            agent: 'attendance',
            feedback: '',
            citations: [
              {
                id: 'cit-aarav-1',
                documentTitle: 'Attendance_Policy.pdf',
                section: 'Attendance Eligibility Rule',
                page: 1,
                excerpt: 'The minimum attendance requirement is 75% in each theory and laboratory course.',
              },
            ],
            followUps: [
              'What is the EC301 DSP exam date?',
              'Show my Friday timetable.',
              'Which assignments are due soon?',
            ],
          },
        ],
      },
    ],
  };

  // --------------------------------------------------------------------------
  // STUDENT 3: Meera Nair (1NT24IS019) - Information Science, Sem 7 (80% Honors)
  // --------------------------------------------------------------------------
  const meeraProfile: StudentProfile = {
    id: 'user-3',
    userId: 3,
    username: 'student3',
    name: 'Meera Nair',
    usn: '1NT24IS019',
    email: 'meera.nair@campusorbit.edu',
    department: 'Information Science',
    semester: 'Semester 7',
    semesterNumber: 7,
    attendanceThreshold: 80,
    university: 'Nitte Meenakshi Institute of Technology',
    avatarUrl: '',
  };

  const meeraSubjects: Subject[] = [
    { id: 301, code: 'IS701', name: 'Cloud & Distributed Systems', color: '#6366f1' },
    { id: 302, code: 'IS702', name: 'Machine Learning', color: '#f59e0b' },
    { id: 303, code: 'IS703', name: 'Information Security', color: '#10b981' },
    { id: 304, code: 'IS704', name: 'Big Data Analytics', color: '#06b6d4' },
  ];

  const meeraWorkspace: StudentWorkspaceState = {
    subjects: meeraSubjects,
    settings: {
      theme: 'light',
      reducedMotion: false,
      highContrast: false,
      emailAlerts: true,
      attendanceWarnings: true,
      examReminders: true,
      eventDigests: true,
      attendanceThreshold: 80,
    },
    attendance: [
      { id: 'att-301', recordId: 301, subjectId: 301, courseCode: 'IS701', courseName: 'Cloud & Distributed Systems', subjectColor: '#6366f1', attended: 44, total: 50, requiredPercentage: 80 },
      { id: 'att-302', recordId: 302, subjectId: 302, courseCode: 'IS702', courseName: 'Machine Learning', subjectColor: '#f59e0b', attended: 38, total: 50, requiredPercentage: 80 },
      { id: 'att-303', recordId: 303, subjectId: 303, courseCode: 'IS703', courseName: 'Information Security', subjectColor: '#10b981', attended: 45, total: 50, requiredPercentage: 80 },
      { id: 'att-304', recordId: 304, subjectId: 304, courseCode: 'IS704', courseName: 'Big Data Analytics', subjectColor: '#06b6d4', attended: 41, total: 50, requiredPercentage: 80 },
    ],
    assignments: [
      { id: 'asg-301', recordId: 301, subjectId: 301, title: 'Kubernetes Autoscaling Report', courseCode: 'IS701', courseName: 'Cloud & Distributed Systems', subjectColor: '#6366f1', dueDate: '2026-12-03', status: 'pending', priority: 'high', sourceDoc: 'Cloud_Lab_Schedule.pdf' },
      { id: 'asg-302', recordId: 302, subjectId: 302, title: 'Gradient Boosting Benchmark', courseCode: 'IS702', courseName: 'Machine Learning', subjectColor: '#f59e0b', dueDate: '2026-12-06', status: 'in_progress', priority: 'medium', sourceDoc: 'IS702_ML_Project_Notice.pdf' },
      { id: 'asg-303', recordId: 303, subjectId: 303, title: 'Zero-Trust Threat Model', courseCode: 'IS703', courseName: 'Information Security', subjectColor: '#10b981', dueDate: '2026-12-11', status: 'pending', priority: 'low', sourceDoc: 'Cloud_Lab_Schedule.pdf' },
    ],
    examinations: [
      { id: 'exm-301', recordId: 301, subjectId: 301, courseCode: 'IS701', courseName: 'Cloud & Distributed Systems', subjectColor: '#6366f1', date: '2026-12-13', syllabus: 'Consensus protocols; Raft; Kubernetes; serverless orchestration', syllabusUnits: ['Consensus protocols', 'Raft', 'Kubernetes', 'serverless orchestration'], daysRemaining: 16, verifiedSource: 'Cloud_Lab_Schedule.pdf' },
      { id: 'exm-302', recordId: 302, subjectId: 302, courseCode: 'IS702', courseName: 'Machine Learning', subjectColor: '#f59e0b', date: '2026-12-15', syllabus: 'SVMs; ensemble methods; backpropagation; model calibration', syllabusUnits: ['SVMs', 'ensemble methods', 'backpropagation', 'model calibration'], daysRemaining: 18, verifiedSource: 'IS702_ML_Project_Notice.pdf' },
      { id: 'exm-303', recordId: 303, subjectId: 303, courseCode: 'IS703', courseName: 'Information Security', subjectColor: '#10b981', date: '2026-12-18', syllabus: 'TLS 1.3; PKI; OAuth2 threat modeling; zero-trust architecture', syllabusUnits: ['TLS 1.3', 'PKI', 'OAuth2 threat modeling', 'zero-trust architecture'], daysRemaining: 21, verifiedSource: 'Cloud_Lab_Schedule.pdf' },
    ],
    timetable: [
      { id: 'tt-301', recordId: 301, subjectId: 301, day: 'Monday', startTime: '09:00', endTime: '10:00', courseCode: 'IS701', courseName: 'Cloud & Distributed Systems', subjectColor: '#6366f1', room: 'IS-301', isDatasetRecord: true },
      { id: 'tt-302', recordId: 302, subjectId: 302, day: 'Monday', startTime: '10:15', endTime: '11:15', courseCode: 'IS702', courseName: 'Machine Learning', subjectColor: '#f59e0b', room: 'ML-Studio', isDatasetRecord: true },
      { id: 'tt-303', recordId: 303, subjectId: 303, day: 'Tuesday', startTime: '09:00', endTime: '10:00', courseCode: 'IS703', courseName: 'Information Security', subjectColor: '#10b981', room: 'Sec-Lab', isDatasetRecord: true },
      { id: 'tt-304', recordId: 304, subjectId: 304, day: 'Wednesday', startTime: '10:15', endTime: '11:15', courseCode: 'IS704', courseName: 'Big Data Analytics', subjectColor: '#06b6d4', room: 'IS-302', isDatasetRecord: true },
      { id: 'tt-305', recordId: 305, subjectId: 302, day: 'Thursday', startTime: '09:00', endTime: '10:00', courseCode: 'IS702', courseName: 'Machine Learning', subjectColor: '#f59e0b', room: 'ML-Studio', isDatasetRecord: true },
      { id: 'tt-306', recordId: 306, subjectId: 301, day: 'Friday', startTime: '09:00', endTime: '10:00', courseCode: 'IS701', courseName: 'Cloud & Distributed Systems', subjectColor: '#6366f1', room: 'Cloud-Lab', isDatasetRecord: true },
      { id: 'tt-307', recordId: 307, subjectId: 302, day: 'Friday', startTime: '10:15', endTime: '11:15', courseCode: 'IS702', courseName: 'Machine Learning', subjectColor: '#f59e0b', room: 'ML-Studio', isDatasetRecord: true },
      { id: 'tt-308', recordId: 308, subjectId: 303, day: 'Friday', startTime: '11:30', endTime: '12:30', courseCode: 'IS703', courseName: 'Information Security', subjectColor: '#10b981', room: 'Sec-Lab', isDatasetRecord: true },
    ],
    documents: [
      {
        id: 'doc-301',
        recordId: 301,
        title: 'Honors Attendance Policy',
        fileName: 'Honors_Attendance_Policy.pdf',
        uploadDate: '2026-11-16',
        category: 'Policy',
        status: 'Indexed',
        pageCount: 2,
        chunkCount: 3,
        datasetSummary: 'Semester 7 Honors track requires 80% attendance across core electives.',
        verifiedFacts: ['Honors minimum attendance requirement: 80%.'],
        indexedChunks: [
          { id: 'chk-301-1', page: 1, section: 'Honors Track Eligibility', text: 'Semester 7 Honors track students must maintain a minimum attendance threshold of 80% in every enrolled subject.' },
        ],
      },
      {
        id: 'doc-302',
        recordId: 302,
        title: 'IS702 Machine Learning Project & Exam Notice',
        fileName: 'IS702_ML_Project_Notice.pdf',
        uploadDate: '2026-11-23',
        category: 'Notice',
        status: 'Indexed',
        pageCount: 1,
        chunkCount: 2,
        datasetSummary: 'Lists IS702 Gradient Boosting Benchmark deadline (2026-12-06) and exam date (2026-12-15).',
        verifiedFacts: ['IS702 Exam scheduled for 2026-12-15.', 'Gradient Boosting Benchmark due 2026-12-06.'],
        indexedChunks: [
          { id: 'chk-302-1', page: 1, section: 'IS702 ML Notice', text: 'IS702 Machine Learning examination is scheduled for 2026-12-15. Project benchmark submission is due 2026-12-06.' },
        ],
      },
      {
        id: 'doc-303',
        recordId: 303,
        title: 'Cloud & Security Lab Schedule',
        fileName: 'Cloud_Lab_Schedule.pdf',
        uploadDate: '2026-11-24',
        category: 'Notice',
        status: 'Indexed',
        pageCount: 2,
        chunkCount: 3,
        datasetSummary: 'IS701 & IS703 lab deadlines and Semester 7 examination dates.',
        verifiedFacts: ['IS701 Kubernetes report due 2026-12-03.', 'IS701 exam on 2026-12-13; IS703 exam on 2026-12-18.'],
        indexedChunks: [
          { id: 'chk-303-1', page: 1, section: 'Lab & Exam Dates', text: 'IS701 Cloud & Distributed Systems exam: 2026-12-13. IS703 Information Security exam: 2026-12-18.' },
        ],
      },
      {
        id: 'doc-304',
        recordId: 304,
        title: 'December Campus Events Notice',
        fileName: 'Campus_Events_December.pdf',
        uploadDate: '2026-11-25',
        category: 'Event',
        status: 'Indexed',
        pageCount: 1,
        chunkCount: 2,
        datasetSummary: 'December campus events including CodeSprint 2026 and AI Project Showcase.',
        verifiedFacts: ['AI Project Showcase on 2026-12-18 at Innovation Lab.'],
        indexedChunks: [
          { id: 'chk-304-1', page: 1, section: 'December Events', text: 'AI Project Showcase on 2026-12-18 at Innovation Lab.' },
        ],
      },
    ],
    documentInsights: [
      {
        id: 'ins-301',
        type: 'Attendance Rule',
        title: 'IS702 Machine Learning Below 80% Honors Threshold',
        detail: 'IS702 is at 76.00% (38/50), below your 80% Honors requirement. Attend 10 consecutive classes to reach 80%.',
        sourceDoc: 'Honors_Attendance_Policy.pdf (Page 1)',
        dateLabel: '2026-11-27',
        severity: 'warning',
      },
      {
        id: 'ins-302',
        type: 'Deadline',
        title: 'Kubernetes Autoscaling Report Due 03 Dec 2026',
        detail: 'Cloud_Lab_Schedule.pdf sets the IS701 submission deadline on 2026-12-03.',
        sourceDoc: 'Cloud_Lab_Schedule.pdf',
        dateLabel: '2026-12-03',
        severity: 'warning',
      },
    ],
    conflicts: [],
    conflictHistory: [],
    studyTasks: [
      { id: 'rem-301', recordId: 301, title: 'Submit Kubernetes Autoscaling Report', subjectId: 301, courseCode: 'IS701', courseName: 'Cloud & Distributed Systems', remindAt: '2026-12-02T18:00:00', dateLabel: '02 Dec 2026', timeLabel: '06:00 PM', completed: false, priority: 'high', relationLabel: 'Linked to assignment due 2026-12-03', sourceType: 'reminder' },
      { id: 'rem-302', recordId: 302, title: 'Finalize Gradient Boosting Benchmark', subjectId: 302, courseCode: 'IS702', courseName: 'Machine Learning', remindAt: '2026-12-05T17:00:00', dateLabel: '05 Dec 2026', timeLabel: '05:00 PM', completed: false, priority: 'medium', relationLabel: 'Exam prep · IS702 (2026-12-15)', sourceType: 'reminder' },
    ],
    events: cloneEvents(),
    notifications: [
      { id: 'alt-301', recordId: 301, title: 'Honors Attendance Alert · IS702 ML', message: 'Machine Learning attendance is 76.00% (38/50), below your 80% Honors threshold.', rawType: 'attendance', category: 'Attendance', timestamp: '27 Nov 2026 · 08:30 AM', createdAt: '2026-11-27T08:30:00', read: false, actionRoute: '/attendance' },
      { id: 'alt-302', recordId: 302, title: 'Upcoming Cloud Deadline', message: 'Kubernetes Autoscaling Report (IS701) is due on 03 Dec 2026.', rawType: 'deadline', category: 'Deadline', timestamp: '27 Nov 2026 · 08:35 AM', createdAt: '2026-11-27T08:35:00', read: false, actionRoute: '/planner' },
    ],
    chatThreads: [
      {
        id: 'thr-meera-1',
        title: 'Why is Machine Learning flagged under my 80% rule?',
        updatedAt: 'Today · 09:20 AM',
        updatedAtIso: '2026-11-27T09:20:02.000Z',
        messages: [
          {
            id: 'msg-301',
            role: 'user',
            content: 'Why is Machine Learning flagged under my 80% rule?',
            timestamp: '09:20 AM',
            createdAtIso: '2026-11-27T09:20:00.000Z',
          },
          {
            id: 'msg-302',
            role: 'assistant',
            content:
              'Under `Honors_Attendance_Policy.pdf` (Page 1), Semester 7 Honors students must maintain **80%** attendance.\n\n- **IS702 Machine Learning** is currently at **76.00% (38 / 50 classes)**.\n- Attend **10 consecutive classes** (`48 / 60 = 80.00%`) to satisfy your threshold.',
            timestamp: '09:20 AM',
            createdAtIso: '2026-11-27T09:20:02.000Z',
            agent: 'attendance',
            feedback: '',
            citations: [
              {
                id: 'cit-meera-1',
                documentTitle: 'Honors_Attendance_Policy.pdf',
                section: 'Honors Track Eligibility',
                page: 1,
                excerpt: 'Semester 7 Honors track students must maintain a minimum attendance threshold of 80% in every enrolled subject.',
              },
            ],
            followUps: [
              'Show my attendance percentage breakdown.',
              'When is my IS702 Machine Learning exam?',
              'Which assignments are due soon?',
            ],
          },
        ],
      },
    ],
  };

  return {
    users: [
      { profile: riyaProfile, passwordSalt: demoCred.salt, passwordHash: demoCred.hash },
      { profile: aaravProfile, passwordSalt: demoCred.salt, passwordHash: demoCred.hash },
      { profile: meeraProfile, passwordSalt: demoCred.salt, passwordHash: demoCred.hash },
    ],
    workspaces: {
      1: riyaWorkspace,
      2: aaravWorkspace,
      3: meeraWorkspace,
    },
  };
}
