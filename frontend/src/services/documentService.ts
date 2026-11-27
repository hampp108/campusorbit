import type {
  CampusDocument,
  ConflictRecommendation,
  ConflictResolutionHistoryItem,
  DocumentCategory,
  DocumentConflict,
  DocumentInsight,
  Examination,
  NotificationItem,
} from '../types';
import { API_CONFIG, fetchApi } from './api';

export interface UploadDocumentResponse {
  document: CampusDocument;
  newConflicts: DocumentConflict[];
  newInsights: DocumentInsight[];
  documents: CampusDocument[];
  documentInsights: DocumentInsight[];
  conflicts: DocumentConflict[];
  examinations: Examination[];
  notifications: NotificationItem[];
}

export interface ResolveConflictResponse {
  conflict: DocumentConflict;
  conflicts: DocumentConflict[];
  conflictHistory: ConflictResolutionHistoryItem[];
  examinations: Examination[];
  documents: CampusDocument[];
  documentInsights: DocumentInsight[];
  notifications?: NotificationItem[];
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      resolve(res);
    };
    reader.onerror = () => reject(new Error('Failed to read selected PDF file.'));
    reader.readAsDataURL(file);
  });
}

export const documentService = {
  async listDocuments(): Promise<{
    documents: CampusDocument[];
    documentInsights: DocumentInsight[];
    conflicts: DocumentConflict[];
    conflictHistory: ConflictResolutionHistoryItem[];
  }> {
    return fetchApi(API_CONFIG.endpoints.documents, { method: 'GET' });
  },

  async uploadDocument(
    file: File,
    category: DocumentCategory
  ): Promise<UploadDocumentResponse> {
    const contentBase64 = await fileToBase64(file);
    return fetchApi<UploadDocumentResponse>(API_CONFIG.endpoints.documentsUpload, {
      method: 'POST',
      body: JSON.stringify({
        fileName: file.name,
        category,
        contentBase64,
      }),
    });
  },

  async requestRecommendation(
    conflictId: string,
    doubleCheck = false
  ): Promise<{ conflict: DocumentConflict; recommendation: ConflictRecommendation }> {
    return fetchApi(`${API_CONFIG.endpoints.conflicts}/${conflictId}/recommend`, {
      method: 'POST',
      body: JSON.stringify({ doubleCheck }),
    });
  },

  async resolveConflict(
    conflictId: string,
    decision: 'use_official' | 'use_revised' | 'flag_faculty'
  ): Promise<ResolveConflictResponse> {
    return fetchApi<ResolveConflictResponse>(
      `${API_CONFIG.endpoints.conflicts}/${conflictId}/resolve`,
      {
        method: 'POST',
        body: JSON.stringify({ decision }),
      }
    );
  },

  async reopenConflict(conflictId: string): Promise<ResolveConflictResponse> {
    return fetchApi<ResolveConflictResponse>(
      `${API_CONFIG.endpoints.conflicts}/${conflictId}/reopen`,
      { method: 'POST' }
    );
  },
};
