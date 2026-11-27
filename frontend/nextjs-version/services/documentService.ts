import { DEMO_REFERENCE_DATE, INITIAL_DOCUMENTS, INITIAL_DOCUMENT_INSIGHTS } from '../data/mockData';
import { CampusDocument, DocumentCategory, DocumentInsight } from '../types';
import { API_CONFIG, apiRequest } from './api';

export const documentService = {
  async listDocuments(): Promise<{ documents: CampusDocument[]; insights: DocumentInsight[] }> {
    const result = await apiRequest<{ documents: CampusDocument[]; insights: DocumentInsight[] }>(
      API_CONFIG.endpoints.documents,
      { method: 'GET' },
      () => ({
        documents: INITIAL_DOCUMENTS,
        insights: INITIAL_DOCUMENT_INSIGHTS,
      })
    );
    return result.data;
  },

  async uploadDocument(file: File, category: DocumentCategory): Promise<CampusDocument> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('category', category);

    const result = await apiRequest<CampusDocument>(
      API_CONFIG.endpoints.documentsUpload,
      {
        method: 'POST',
        body: formData,
      },
      async () => {
        await new Promise((resolve) => setTimeout(resolve, 650));
        const sizeKb = Math.max(80, Math.round(file.size / 1024));
        const cleanTitle = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');

        return {
          id: `doc-${Date.now()}`,
          recordId: Date.now(),
          title: cleanTitle || 'Uploaded Campus PDF',
          fileName: file.name,
          uploadDate: DEMO_REFERENCE_DATE,
          category,
          status: 'Indexed',
          pageCount: Math.max(1, Math.min(12, Math.round(sizeKb / 180) + 1)),
          chunkCount: Math.max(1, Math.min(16, Math.round(sizeKb / 90) + 2)),
          datasetSummary: `Local preview entry created for "${file.name}". Server-side PDF parsing and ChromaDB chunk indexing activate once connected to the Python Flask backend.`,
          verifiedFacts: [
            `Document type: ${category}`,
            'Awaiting Flask + ChromaDB ingestion for full-text search citations.',
          ],
        };
      }
    );

    return result.data;
  },
};
