import {
  CANONICAL_ALERTS,
  CANONICAL_ASSIGNMENTS,
  CANONICAL_ATTENDANCE,
  CANONICAL_CHAT_MESSAGES,
  CANONICAL_DOCUMENTS,
  CANONICAL_EVENTS,
  CANONICAL_EXAMS,
  CANONICAL_REMINDERS,
  CANONICAL_SUBJECTS,
  CANONICAL_TIMETABLE,
  CANONICAL_USERS,
  DBMS_EXAM_NOTICE_CONFLICT,
  DEMO_REFERENCE_DATE,
} from './canonicalDataset';
import {
  ASSETS,
  buildDocumentInsightsFromDataset,
  buildSubjectGoalsFromDataset,
  mapAlertList,
  mapAssignmentList,
  mapAttendanceList,
  mapChatHistoryToThreads,
  mapDocumentList,
  mapEventList,
  mapExamList,
  mapRemindersToStudyTasks,
  mapTimetableList,
  mapUserToProfile,
} from '../utils/datasetAdapter';

export { ASSETS, DBMS_EXAM_NOTICE_CONFLICT, DEMO_REFERENCE_DATE };

const primaryDatasetUser = CANONICAL_USERS[0];

export const INITIAL_SUBJECTS = CANONICAL_SUBJECTS;

export const INITIAL_STUDENT_PROFILE = mapUserToProfile(primaryDatasetUser);

export const INITIAL_ATTENDANCE = mapAttendanceList(
  CANONICAL_ATTENDANCE,
  CANONICAL_SUBJECTS,
  primaryDatasetUser.attendance_threshold
);

export const INITIAL_ASSIGNMENTS = mapAssignmentList(
  CANONICAL_ASSIGNMENTS,
  CANONICAL_SUBJECTS,
  DEMO_REFERENCE_DATE
);

export const INITIAL_EXAMINATIONS = mapExamList(
  CANONICAL_EXAMS,
  CANONICAL_SUBJECTS,
  DEMO_REFERENCE_DATE
);

export const INITIAL_TIMETABLE = mapTimetableList(CANONICAL_TIMETABLE, CANONICAL_SUBJECTS);

export const INITIAL_DOCUMENTS = mapDocumentList(CANONICAL_DOCUMENTS);

export const INITIAL_DOCUMENT_INSIGHTS = buildDocumentInsightsFromDataset();

export const INITIAL_CHAT_THREADS = mapChatHistoryToThreads(CANONICAL_CHAT_MESSAGES);

export const INITIAL_STUDY_TASKS = mapRemindersToStudyTasks(
  CANONICAL_REMINDERS,
  CANONICAL_SUBJECTS,
  CANONICAL_ASSIGNMENTS,
  CANONICAL_EXAMS,
  DEMO_REFERENCE_DATE
);

export const INITIAL_SUBJECT_GOALS = buildSubjectGoalsFromDataset(
  CANONICAL_SUBJECTS,
  INITIAL_EXAMINATIONS,
  INITIAL_ASSIGNMENTS
);

export const INITIAL_EVENTS = mapEventList(CANONICAL_EVENTS);

export const INITIAL_NOTIFICATIONS = mapAlertList(CANONICAL_ALERTS);
