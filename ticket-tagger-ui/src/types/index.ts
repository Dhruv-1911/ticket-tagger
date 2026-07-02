// ── Status ────────────────────────────────────────────────────────────────────

export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export const TicketStatus = {
  OPEN: 'OPEN' as const,
  IN_PROGRESS: 'IN_PROGRESS' as const,
  RESOLVED: 'RESOLVED' as const,
  CLOSED: 'CLOSED' as const,
};

// ── Category ──────────────────────────────────────────────────────────────────

export type AiCategory =
  | 'BILLING'
  | 'BUG_REPORT'
  | 'FEATURE_REQUEST'
  | 'REFUND_REQUEST'
  | 'TECHNICAL_ISSUE'
  | 'ACCOUNT_ISSUE'
  | 'GENERAL';

export const AiCategory = {
  BILLING: 'BILLING' as const,
  BUG_REPORT: 'BUG_REPORT' as const,
  FEATURE_REQUEST: 'FEATURE_REQUEST' as const,
  REFUND_REQUEST: 'REFUND_REQUEST' as const,
  TECHNICAL_ISSUE: 'TECHNICAL_ISSUE' as const,
  ACCOUNT_ISSUE: 'ACCOUNT_ISSUE' as const,
  GENERAL: 'GENERAL' as const,
};

// ── Priority ──────────────────────────────────────────────────────────────────

export type AiPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export const AiPriority = {
  LOW: 'LOW' as const,
  MEDIUM: 'MEDIUM' as const,
  HIGH: 'HIGH' as const,
  CRITICAL: 'CRITICAL' as const,
};

// ── ClassifiedBy ──────────────────────────────────────────────────────────────

export type ClassifiedBy = 'AUTO' | 'MANUAL';
export const ClassifiedBy = {
  AUTO: 'AUTO' as const,
  MANUAL: 'MANUAL' as const,
};

// ── Interfaces ─────────────────────────────────────────────────────────────────

export interface AiClassification {
  id: string;
  ticketId: string;
  category: AiCategory;
  priority: AiPriority;
  confidenceScore: number;
  reasoning: string;
  isLatest: boolean;
  classifiedBy: ClassifiedBy;
  createdAt: number;
  createdBy: string;
}

export interface JiraInfo {
  issueKey: string;
  issueUrl: string;
  createdAt: number;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  customerName: string | null;
  customerEmail: string;
  status: TicketStatus;
  createdAt: number;
  updatedAt: number | null;
  createdBy: string;
  updatedBy: string | null;
  isActive: boolean;
  isDeleted: boolean;
  classification: AiClassification | null;
  aiTagged: boolean;
  jira: JiraInfo | null;
}

export interface PaginatedMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginatedMeta;
}

// ── API Payloads ───────────────────────────────────────────────────────────────

export interface CreateTicketPayload {
  title: string;
  description: string;
  customerName: string;
  customerEmail: string;
  createdBy?: string;
}

export interface UpdateTicketPayload {
  status?: TicketStatus;
  title?: string;
  description?: string;
  updatedBy?: string;
}

export interface TicketQueryParams {
  page?: number;
  limit?: number;
  status?: TicketStatus;
  category?: AiCategory;
  priority?: AiPriority;
  search?: string;
  sortBy?: 'createdAt' | 'priority' | 'status';
  sortOrder?: 'asc' | 'desc';
}

// ── API Response wrapper (from backend TransformInterceptor) ───────────────────

export interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  data: T;
  timestamp: string;
}
