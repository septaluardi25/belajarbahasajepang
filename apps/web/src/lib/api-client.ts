import type {
  ApiErrorResponse,
  ApiResponse,
  ErrorCode,
  UserProfile,
  ValidationIssueDetail,
} from "@samido/shared";
import { useAuthStore } from "../stores/auth.store";

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "/api/v1";

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: ValidationIssueDetail[];

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    details?: ValidationIssueDetail[],
  ) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

let inFlightRefreshPromise: Promise<string | null> | null = null;

/**
 * Melakukan single-flight token refresh ke POST /api/v1/auth/refresh.
 * Jika beberapa request paralel mengalami 401 bersamaan, semuanya menunggu
 * satu promise refresh yang sama (F4.5).
 */
export async function refreshSessionSingleFlight(): Promise<string | null> {
  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise;
  }

  inFlightRefreshPromise = (async (): Promise<string | null> => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        useAuthStore.getState().clearSession();
        return null;
      }

      const payload = (await response.json()) as ApiResponse<{
        accessToken: string;
        user: UserProfile;
      }>;

      if (payload?.data?.accessToken && payload?.data?.user) {
        useAuthStore
          .getState()
          .setSession(payload.data.accessToken, payload.data.user);
        return payload.data.accessToken;
      }

      useAuthStore.getState().clearSession();
      return null;
    } catch {
      useAuthStore.getState().clearSession();
      return null;
    } finally {
      inFlightRefreshPromise = null;
    }
  })();

  return inFlightRefreshPromise;
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuthRefresh?: boolean;
}

export async function apiClient<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { body, skipAuthRefresh = false, headers: customHeaders, ...rest } =
    options;

  const url = path.startsWith("http")
    ? path
    : `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

  const executeFetch = async (token: string | null): Promise<Response> => {
    const headers = new Headers(customHeaders);
    headers.set("Accept", "application/json");

    if (body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    return fetch(url, {
      ...rest,
      credentials: "include",
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  };

  const currentToken = useAuthStore.getState().accessToken;
  let response = await executeFetch(currentToken);

  const isAuthEndpoint =
    path.startsWith("/auth/login") ||
    path.startsWith("/auth/register") ||
    path.startsWith("/auth/refresh") ||
    path.startsWith("/auth/logout");

  if (response.status === 401 && !skipAuthRefresh && !isAuthEndpoint) {
    const newAccessToken = await refreshSessionSingleFlight();
    if (newAccessToken) {
      response = await executeFetch(newAccessToken);
    }
  }

  let parsedBody: unknown = null;
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      parsedBody = await response.json();
    } catch {
      parsedBody = null;
    }
  }

  if (!response.ok) {
    const errEnvelope = parsedBody as Partial<ApiErrorResponse> | null;
    const code: ErrorCode = errEnvelope?.error?.code ?? "INTERNAL_ERROR";
    const message =
      errEnvelope?.error?.message ??
      `Permintaan gagal dengan status HTTP ${response.status}`;
    const details = errEnvelope?.error?.details;

    throw new ApiClientError(response.status, code, message, details);
  }

  return parsedBody as T;
}
