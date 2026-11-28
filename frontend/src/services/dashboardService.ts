import type {
  Assignment,
  AttendanceSubject,
  CampusEvent,
  NotificationItem,
  StudentProfile,
  StudyTask,
  UserSettings,
  WorkspacePayload,
} from '../types';
import { API_CONFIG, fetchApi } from './api';

export const dashboardService = {
  async fetchWorkspace(): Promise<WorkspacePayload> {
    return fetchApi<WorkspacePayload>(API_CONFIG.endpoints.workspace, { method: 'GET' });
  },

  async resetWorkspace(): Promise<WorkspacePayload> {
    return fetchApi<WorkspacePayload>(API_CONFIG.endpoints.workspaceReset, { method: 'POST' });
  },

  async updateProfile(
    updated: Partial<StudentProfile>
  ): Promise<{
    user: StudentProfile;
    settings: UserSettings;
    attendance: AttendanceSubject[];
  }> {
    return fetchApi(API_CONFIG.endpoints.profile, {
      method: 'PATCH',
      body: JSON.stringify(updated),
    });
  },

  async uploadProfilePhoto(
    dataUrl: string
  ): Promise<{ avatarUrl: string; user: StudentProfile }> {
    return fetchApi(API_CONFIG.endpoints.profilePhoto, {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    });
  },

  async removeProfilePhoto(): Promise<{ avatarUrl: string; user: StudentProfile }> {
    return fetchApi(API_CONFIG.endpoints.profilePhoto, {
      method: 'DELETE',
    });
  },

  async updateSettings(
    updated: Partial<UserSettings>
  ): Promise<{
    settings: UserSettings;
    user: StudentProfile;
    attendance: AttendanceSubject[];
  }> {
    return fetchApi(API_CONFIG.endpoints.settings, {
      method: 'PATCH',
      body: JSON.stringify(updated),
    });
  },

  async previewAttendanceImport(file: File): Promise<{
    token: string;
    preview: Array<{
      subjectId: number;
      subjectName: string;
      subjectCode: string;
      attended: number;
      total: number;
    }>;
  }> {
    if (!file.name.toLowerCase().endsWith('.pdf') || file.size > 10 * 1024 * 1024) {
      throw new Error('Please select a PDF smaller than 10 MB.');
    }

    const contentBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        resolve(result.split(',')[1] || '');
      };
      reader.onerror = () => reject(new Error('Could not read PDF.'));
      reader.readAsDataURL(file);
    });

    return fetchApi('/api/attendance/import/preview', {
      method: 'POST',
      body: JSON.stringify({ fileName: file.name, contentBase64 }),
    });
  },

  async confirmAttendanceImport(token: string): Promise<{
    attendance: AttendanceSubject[];
  }> {
    return fetchApi('/api/attendance/import/confirm', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  },

  async adjustAttendance(
    id: string,
    deltaAttended: number,
    deltaTotal: number
  ): Promise<{ attendance: AttendanceSubject[] }> {
    return fetchApi(`/api/attendance/${id}/adjust`, {
      method: 'POST',
      body: JSON.stringify({ deltaAttended, deltaTotal }),
    });
  },

  async toggleAssignment(
    id: string
  ): Promise<{ assignment: Assignment; assignments: Assignment[] }> {
    return fetchApi(`/api/assignments/${id}/toggle`, { method: 'POST' });
  },

  async createReminder(payload: {
    title: string;
    courseCode: string;
    remindAt: string;
    priority?: 'high' | 'medium' | 'low';
  }): Promise<{ task: StudyTask; studyTasks: StudyTask[] }> {
    return fetchApi('/api/reminders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async toggleReminder(id: string): Promise<{ task: StudyTask; studyTasks: StudyTask[] }> {
    return fetchApi(`/api/reminders/${id}/toggle`, { method: 'POST' });
  },

  async toggleEvent(id: string): Promise<{ event: CampusEvent; events: CampusEvent[] }> {
    return fetchApi(`/api/events/${id}/toggle`, { method: 'POST' });
  },

  async toggleNotification(
    id: string
  ): Promise<{ notification: NotificationItem; notifications: NotificationItem[] }> {
    return fetchApi(`/api/notifications/${id}/toggle`, { method: 'POST' });
  },

  async markAllNotificationsRead(): Promise<{ notifications: NotificationItem[] }> {
    return fetchApi('/api/notifications/read-all', { method: 'POST' });
  },
};
