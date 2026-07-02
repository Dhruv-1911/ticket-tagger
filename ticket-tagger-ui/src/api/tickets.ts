import apiClient from '@/lib/axios';
import type {
  ApiResponse,
  CreateTicketPayload,
  PaginatedResponse,
  Ticket,
  TicketQueryParams,
  UpdateTicketPayload,
} from '@/types';

// ── Unwrap the TransformInterceptor envelope ───────────────────────────────────
// Backend wraps all responses in: { success, statusCode, data, timestamp }
function unwrap<T>(res: { data: ApiResponse<T> | T }): T {
  const body = res.data as Record<string, unknown>;
  // If the response has a `data` key from the TransformInterceptor, unwrap it
  if (body && typeof body === 'object' && 'data' in body) {
    return body.data as T;
  }
  return res.data as T;
}

export const ticketsApi = {
  /**
   * GET /tickets — paginated, filtered, searched list
   */
  getAll: async (params?: TicketQueryParams): Promise<PaginatedResponse<Ticket>> => {
    const res = await apiClient.get('/tickets', { params });
    return unwrap<PaginatedResponse<Ticket>>(res);
  },

  /**
   * GET /tickets/:id — single ticket with classification
   */
  getOne: async (id: string): Promise<Ticket> => {
    const res = await apiClient.get(`/tickets/${id}`);
    return unwrap<Ticket>(res);
  },

  /**
   * POST /tickets — create and auto-classify
   */
  create: async (payload: CreateTicketPayload): Promise<Ticket> => {
    const res = await apiClient.post('/tickets', payload);
    return unwrap<Ticket>(res);
  },

  /**
   * PATCH /tickets/:id — update status (or other mutable fields)
   */
  update: async (id: string, payload: UpdateTicketPayload): Promise<Ticket> => {
    const res = await apiClient.patch(`/tickets/${id}`, payload);
    return unwrap<Ticket>(res);
  },

  /**
   * POST /tickets/:id/retag — re-run AI classification
   */
  retag: async (id: string): Promise<Ticket> => {
    const res = await apiClient.post(`/tickets/${id}/retag`);
    return unwrap<Ticket>(res);
  },

  /**
   * DELETE /tickets/:id — soft-delete the ticket
   */
  delete: async (id: string): Promise<{ deleted: boolean }> => {
    const res = await apiClient.delete(`/tickets/${id}`);
    return unwrap<{ deleted: boolean }>(res);
  },
};

