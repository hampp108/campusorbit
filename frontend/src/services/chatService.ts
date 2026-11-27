import type { ChatMessage, ChatThread } from '../types';
import { API_CONFIG, fetchApi } from './api';

export interface StreamCallbacks {
  onChunk: (text: string) => void;
  onDone: (payload: { thread: ChatThread; assistantMessage: ChatMessage }) => void;
  onError: (message: string) => void;
}

export const chatService = {
  async fetchThreads(): Promise<{ chatThreads: ChatThread[] }> {
    return fetchApi<{ chatThreads: ChatThread[] }>(API_CONFIG.endpoints.chatThreads, {
      method: 'GET',
    });
  },

  async createThread(title?: string): Promise<{ thread: ChatThread; chatThreads: ChatThread[] }> {
    return fetchApi(API_CONFIG.endpoints.chatThreads, {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
  },

  async renameThread(
    threadId: string,
    title: string
  ): Promise<{ thread: ChatThread; chatThreads: ChatThread[] }> {
    return fetchApi(`${API_CONFIG.endpoints.chatThreads}/${threadId}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    });
  },

  async deleteThread(threadId: string): Promise<{ chatThreads: ChatThread[] }> {
    return fetchApi(`${API_CONFIG.endpoints.chatThreads}/${threadId}`, {
      method: 'DELETE',
    });
  },

  async clearThread(threadId: string): Promise<{
    thread: ChatThread;
    previousMessages: ChatMessage[];
    previousTitle: string;
    chatThreads: ChatThread[];
  }> {
    return fetchApi(`${API_CONFIG.endpoints.chatThreads}/${threadId}/clear`, {
      method: 'POST',
    });
  },

  async restoreThread(
    threadId: string,
    messages: ChatMessage[],
    title?: string
  ): Promise<{ thread: ChatThread; chatThreads: ChatThread[] }> {
    return fetchApi(`${API_CONFIG.endpoints.chatThreads}/${threadId}/restore`, {
      method: 'POST',
      body: JSON.stringify({ messages, title }),
    });
  },

  async submitFeedback(
    threadId: string,
    messageId: string,
    feedback: 'up' | 'down' | ''
  ): Promise<{ message: ChatMessage }> {
    return fetchApi(API_CONFIG.endpoints.chatFeedback, {
      method: 'POST',
      body: JSON.stringify({ threadId, messageId, feedback }),
    });
  },

  async streamMessage(
    params: {
      threadId: string;
      message: string;
      attachedFile?: string;
      regenerateFromMessageId?: string;
    },
    callbacks: StreamCallbacks
  ): Promise<void> {
    const baseUrl = API_CONFIG.baseUrl.replace(/\/$/, '');
    const response = await fetch(`${baseUrl}${API_CONFIG.endpoints.chatStream}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(params),
    });

    if (!response.ok || !response.body) {
      let errMsg = `Assistant request failed (${response.status})`;
      try {
        const errJson = (await response.json()) as { error?: string };
        if (errJson.error) errMsg = errJson.error;
      } catch {
        // Ignore parse error
      }
      callbacks.onError(errMsg);
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const frames = buffer.split('\n\n');
      buffer = frames.pop() || '';

      for (const frame of frames) {
        if (!frame.trim()) continue;
        const lines = frame.split('\n');
        let eventName = 'message';
        let dataLine = '';
        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLine += line.slice(5).trim();
          }
        }
        if (!dataLine) continue;
        try {
          const data = JSON.parse(dataLine) as Record<string, unknown>;
          if (eventName === 'chunk' && typeof data.text === 'string') {
            callbacks.onChunk(data.text);
          } else if (eventName === 'done') {
            callbacks.onDone(
              data as unknown as { thread: ChatThread; assistantMessage: ChatMessage }
            );
          } else if (eventName === 'error') {
            callbacks.onError(String(data.error || 'Assistant failed to reply.'));
          }
        } catch {
          // Ignore malformed partial frame
        }
      }
    }
  },
};
