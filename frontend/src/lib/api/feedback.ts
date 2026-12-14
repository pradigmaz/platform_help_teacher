import { api } from './client';

export interface FeedbackListParams {
  status?: string;
}

export interface FeedbackUpdatePayload {
  status: string;
  admin_response?: string;
}

export interface CreateAttachmentParams {
  filename: string;
  content_type: string;
  size: number;
}

export const FeedbackAPI = {
  list: async <T = unknown>(params?: FeedbackListParams, signal?: AbortSignal): Promise<T> => {
    const { data } = await api.get<T>('/feedback', { params, signal });
    return data;
  },

  create: async <T = { id: string }>(values: unknown, signal?: AbortSignal): Promise<T> => {
    const { data } = await api.post<T>('/feedback', values, { signal });
    return data;
  },

  update: async (id: string, payload: FeedbackUpdatePayload): Promise<void> => {
    await api.patch(`/feedback/${id}`, payload);
  },

  presignAttachment: async (feedbackId: string, attachmentId: string): Promise<{ upload_url: string }> => {
    const { data } = await api.post<{ upload_url: string }>(
      `/feedback/${feedbackId}/attachments/${attachmentId}/presign`,
    );
    return data;
  },

  createAttachment: async (
    feedbackId: string,
    params: CreateAttachmentParams,
  ): Promise<{ upload_url: string; attachment_id: string }> => {
    const searchParams = new URLSearchParams({
      filename: params.filename,
      content_type: params.content_type,
      size: params.size.toString(),
    });
    const { data } = await api.post<{ upload_url: string; attachment_id: string }>(
      `/feedback/${feedbackId}/attachments?${searchParams.toString()}`,
    );
    return data;
  },

  markAttachmentUploaded: async (feedbackId: string, attachmentId: string): Promise<void> => {
    await api.put(`/feedback/${feedbackId}/attachments/${attachmentId}/mark-uploaded`);
  },

  getAttachmentUrl: async (feedbackId: string, attachmentId: string): Promise<{ url: string }> => {
    const { data } = await api.get<{ url: string }>(
      `/feedback/${feedbackId}/attachments/${attachmentId}/url`,
    );
    return data;
  },
};
