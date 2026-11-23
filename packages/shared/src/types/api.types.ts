import type { ErrorCode } from "../constants/index";

export interface ApiResponse<T> {
  data: T;
}

export interface ValidationIssueDetail {
  path: string;
  message: string;
}

export interface ApiErrorResponse {
  error: {
    code: ErrorCode;
    message: string;
    details?: ValidationIssueDetail[];
  };
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface PaginatedData<T> {
  items: T[];
  pagination: PaginationMeta;
}
