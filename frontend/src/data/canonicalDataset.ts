import {
  DatasetAlertRecord,
  DatasetAssignmentRecord,
  DatasetAttendanceRecord,
  DatasetChatMessageRecord,
  DatasetDocumentRecord,
  DatasetEventRecord,
  DatasetExamRecord,
  DatasetReminderRecord,
  DatasetSubject,
  DatasetTimetableRecord,
  DatasetUser,
  ExamNoticeConflict,
} from '../types';

export const DEMO_REFERENCE_DATE = '2026-11-27';

export const DEMO_USER_USN_MAP: Record<string, string> = {
  student1: '1NT24CS084',
};

export const DEMO_USN_TO_USERNAME: Record<string, string> = {
  '1NT24CS084': 'student1',
};

export const CANONICAL_USERS: DatasetUser[] = [
  {
    id: 1,
    username: 'student1',
    usn: '1NT24CS084',
    password_demo: 'demo123',
    name: 'Riya Sharma',
    email: 'riya.sharma@campusorbit.edu',
    branch: 'Computer Science',
    semester: 5,
    attendance_threshold: 75,
  },
];

export const CANONICAL_SUBJECTS: DatasetSubject[] = [
  {
    id: 1,
    code: 'CS501',
    name: 'Database Management Systems',
    color: '#6366f1',
  },
  {
    id: 2,
    code: 'CS502',
    name: 'Operating Systems',
    color: '#06b6d4',
  },
  {
    id: 3,
    code: 'CS503',
    name: 'Computer Networks',
    color: '#f59e0b',
  },
  {
    id: 4,
    code: 'CS504',
    name: 'Software Engineering',
    color: '#10b981',
  },
  {
    id: 5,
    code: 'MA501',
    name: 'Engineering Mathematics',
    color: '#ec4899',
  },
];

export const CANONICAL_ATTENDANCE: DatasetAttendanceRecord[] = [
  { id: 1, user_id: 1, subject_id: 1, attended: 72, total: 98 },
  { id: 2, user_id: 1, subject_id: 2, attended: 82, total: 100 },
  { id: 3, user_id: 1, subject_id: 3, attended: 88, total: 100 },
  { id: 4, user_id: 1, subject_id: 4, attended: 76, total: 96 },
  { id: 5, user_id: 1, subject_id: 5, attended: 90, total: 100 },
];

export const CANONICAL_ASSIGNMENTS: DatasetAssignmentRecord[] = [
  {
    id: 1,
    user_id: 1,
    subject_id: 1,
    title: 'SQL Query Optimization Report',
    due_date: '2026-11-30',
    status: 'pending',
    source_doc: 'Assignment_Notice_01.pdf',
  },
  {
    id: 2,
    user_id: 1,
    subject_id: 2,
    title: 'Process Scheduling Worksheet',
    due_date: '2026-12-02',
    status: 'pending',
    source_doc: 'Assignment_Notice_01.pdf',
  },
  {
    id: 3,
    user_id: 1,
    subject_id: 3,
    title: 'TCP/IP Packet Analysis',
    due_date: '2026-12-08',
    status: 'pending',
    source_doc: 'Assignment_Notice_01.pdf',
  },
  {
    id: 4,
    user_id: 1,
    subject_id: 4,
    title: 'Software Requirements Document',
    due_date: '2026-12-12',
    status: 'in_progress',
    source_doc: 'Assignment_Notice_01.pdf',
  },
];

export const CANONICAL_EXAMS: DatasetExamRecord[] = [
  {
    id: 1,
    user_id: 1,
    subject_id: 1,
    exam_date: '2026-12-10',
    syllabus: 'ER model; relational algebra; SQL; normalization; transactions',
  },
  {
    id: 2,
    user_id: 1,
    subject_id: 2,
    exam_date: '2026-12-16',
    syllabus: 'Processes; CPU scheduling; synchronization; deadlocks; memory management',
  },
  {
    id: 3,
    user_id: 1,
    subject_id: 3,
    exam_date: '2026-12-19',
    syllabus: 'OSI model; TCP/IP; routing; congestion control; transport protocols',
  },
  {
    id: 4,
    user_id: 1,
    subject_id: 4,
    exam_date: '2026-12-22',
    syllabus: 'SDLC; requirements; design; testing; maintenance',
  },
  {
    id: 5,
    user_id: 1,
    subject_id: 5,
    exam_date: '2026-12-24',
    syllabus: 'Matrices; differential equations; probability; numerical methods',
  },
];

export const DBMS_EXAM_NOTICE_CONFLICT: ExamNoticeConflict = {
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
  recommendation:
    'Exam_Timetable_Revised.pdf (12 December 2026) is newer than Exam_Timetable_Official.pdf (10 December 2026). Verify the latest official examination schedule before finalizing plans.',
};

export const CANONICAL_TIMETABLE: DatasetTimetableRecord[] = [
  { id: 1, user_id: 1, subject_id: 1, day: 'Monday', start_time: '09:00', end_time: '10:00', room: 'C-201' },
  { id: 2, user_id: 1, subject_id: 2, day: 'Monday', start_time: '10:15', end_time: '11:15', room: 'C-202' },
  { id: 3, user_id: 1, subject_id: 3, day: 'Monday', start_time: '11:30', end_time: '12:30', room: 'Lab-1' },
  { id: 4, user_id: 1, subject_id: 4, day: 'Tuesday', start_time: '09:00', end_time: '10:00', room: 'C-203' },
  { id: 5, user_id: 1, subject_id: 5, day: 'Tuesday', start_time: '10:15', end_time: '11:15', room: 'B-105' },
  { id: 6, user_id: 1, subject_id: 1, day: 'Tuesday', start_time: '11:30', end_time: '12:30', room: 'C-201' },
  { id: 7, user_id: 1, subject_id: 2, day: 'Wednesday', start_time: '09:00', end_time: '10:00', room: 'C-202' },
  { id: 8, user_id: 1, subject_id: 3, day: 'Wednesday', start_time: '10:15', end_time: '11:15', room: 'Lab-1' },
  { id: 9, user_id: 1, subject_id: 4, day: 'Wednesday', start_time: '11:30', end_time: '12:30', room: 'C-203' },
  { id: 10, user_id: 1, subject_id: 5, day: 'Thursday', start_time: '09:00', end_time: '10:00', room: 'B-105' },
  { id: 11, user_id: 1, subject_id: 1, day: 'Thursday', start_time: '10:15', end_time: '11:15', room: 'C-201' },
  { id: 12, user_id: 1, subject_id: 2, day: 'Thursday', start_time: '11:30', end_time: '12:30', room: 'C-202' },
  { id: 13, user_id: 1, subject_id: 3, day: 'Friday', start_time: '09:00', end_time: '10:00', room: 'Lab-1' },
  { id: 14, user_id: 1, subject_id: 4, day: 'Friday', start_time: '10:15', end_time: '11:15', room: 'C-203' },
  { id: 15, user_id: 1, subject_id: 5, day: 'Friday', start_time: '11:30', end_time: '12:30', room: 'B-105' },
  { id: 16, user_id: 1, subject_id: 1, day: 'Saturday', start_time: '09:00', end_time: '10:00', room: 'C-201' },
];

export const CANONICAL_REMINDERS: DatasetReminderRecord[] = [
  {
    id: 1,
    user_id: 1,
    text: 'Submit SQL Query Optimization Report',
    remind_at: '2026-11-29T18:00:00',
    done: 0,
  },
  {
    id: 2,
    user_id: 1,
    text: 'Revise DBMS normalization',
    remind_at: '2026-12-07T19:00:00',
    done: 0,
  },
  {
    id: 3,
    user_id: 1,
    text: 'Prepare for DBMS examination',
    remind_at: '2026-12-09T17:00:00',
    done: 0,
  },
];

export const CANONICAL_DOCUMENTS: DatasetDocumentRecord[] = [
  {
    id: 1,
    name: 'Attendance_Policy.pdf',
    doc_type: 'Policy',
    pages: 2,
    chunks: 4,
    uploaded_at: '2026-11-27',
  },
  {
    id: 2,
    name: 'Exam_Timetable_Official.pdf',
    doc_type: 'Notice',
    pages: 2,
    chunks: 5,
    uploaded_at: '2026-11-27',
  },
  {
    id: 3,
    name: 'Exam_Timetable_Revised.pdf',
    doc_type: 'Notice',
    pages: 1,
    chunks: 3,
    uploaded_at: '2026-11-27',
  },
  {
    id: 4,
    name: 'Assignment_Notice_01.pdf',
    doc_type: 'Notice',
    pages: 2,
    chunks: 4,
    uploaded_at: '2026-11-27',
  },
  {
    id: 5,
    name: 'Campus_Events_December.pdf',
    doc_type: 'Event',
    pages: 1,
    chunks: 3,
    uploaded_at: '2026-11-27',
  },
];

export const CANONICAL_EVENTS: DatasetEventRecord[] = [
  {
    id: 1,
    title: 'CodeSprint 2026',
    date: '2026-12-05',
    venue: 'Main Auditorium',
    category: 'Tech',
    description: 'A 6-hour student coding challenge with beginner and advanced tracks.',
  },
  {
    id: 2,
    title: 'Campus Cultural Evening',
    date: '2026-12-09',
    venue: 'Open Air Theatre',
    category: 'Cultural',
    description: 'Music, dance and student performances.',
  },
  {
    id: 3,
    title: 'Inter-Department Football',
    date: '2026-12-13',
    venue: 'College Sports Ground',
    category: 'Sports',
    description: 'Knockout football tournament for department teams.',
  },
  {
    id: 4,
    title: 'AI Project Showcase',
    date: '2026-12-18',
    venue: 'Innovation Lab',
    category: 'Tech',
    description: 'Student demonstrations of AI and software projects.',
  },
];

export const CANONICAL_ALERTS: DatasetAlertRecord[] = [
  {
    id: 1,
    user_id: 1,
    type: 'attendance',
    message: 'DBMS attendance is 73.47%, below the required 75%.',
    seen: 0,
    created_at: '2026-11-27T08:00:00',
  },
  {
    id: 2,
    user_id: 1,
    type: 'deadline',
    message: 'SQL Query Optimization Report is due on 30 Nov 2026.',
    seen: 0,
    created_at: '2026-11-27T08:05:00',
  },
  {
    id: 3,
    user_id: 1,
    type: 'conflict',
    message:
      'Two exam notices show different DBMS examination dates. Please verify the latest official notice.',
    seen: 0,
    created_at: '2026-11-27T08:10:00',
  },
];

export const CANONICAL_CHAT_MESSAGES: DatasetChatMessageRecord[] = [
  {
    id: 1,
    user_id: 1,
    role: 'user',
    content: 'What is the minimum attendance required?',
    sources_json: '[]',
    agent: 'academics',
    feedback: '',
    created_at: '2026-11-27T09:00:00',
  },
  {
    id: 2,
    user_id: 1,
    role: 'assistant',
    content: 'The minimum attendance requirement is 75%.',
    sources_json: '[{"file":"Attendance_Policy.pdf","page":1}]',
    agent: 'academics',
    feedback: '',
    created_at: '2026-11-27T09:00:02',
  },
];
