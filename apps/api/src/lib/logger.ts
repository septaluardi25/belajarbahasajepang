const SENSITIVE_KEYS = new Set<string>([
  "password",
  "password_hash",
  "passwordhash",
  "admin_password",
  "token",
  "token_hash",
  "tokenhash",
  "accesstoken",
  "access_token",
  "refreshtoken",
  "refresh_token",
  "authorization",
  "cookie",
  "set-cookie",
  "database_url",
  "jwt_access_secret",
  "jwt_refresh_secret",
]);

export const REDACTED_PLACEHOLDER = "[REDACTED]";

function isSensitiveKey(key: string): boolean {
  const normalized = key.trim().toLowerCase();
  return SENSITIVE_KEYS.has(normalized);
}

function redactConnectionString(text: string): string {
  return text.replace(/mysql:\/\/[^@\s]+@/gi, `mysql://${REDACTED_PLACEHOLDER}@`);
}

export function redactSensitive(
  value: unknown,
  seen: WeakSet<object> = new WeakSet(),
): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === "string") {
    return redactConnectionString(value);
  }

  if (typeof value !== "object") {
    return value;
  }

  if (seen.has(value)) {
    return "[CIRCULAR]";
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redactSensitive(item, seen));
  }

  if (value instanceof Error) {
    const errRecord: Record<string, unknown> = {
      name: value.name,
      message: redactConnectionString(value.message),
    };
    const extraEntries = Object.entries(
      value as unknown as Record<string, unknown>,
    );
    for (const [k, v] of extraEntries) {
      errRecord[k] = isSensitiveKey(k)
        ? REDACTED_PLACEHOLDER
        : redactSensitive(v, seen);
    }
    return errRecord;
  }

  const output: Record<string, unknown> = {};
  for (const [key, entryVal] of Object.entries(
    value as Record<string, unknown>,
  )) {
    if (isSensitiveKey(key)) {
      output[key] = REDACTED_PLACEHOLDER;
    } else {
      output[key] = redactSensitive(entryVal, seen);
    }
  }

  return output;
}

export type LogLevel = "info" | "warn" | "error";

export function formatLogEntry(
  level: LogLevel,
  message: string,
  meta?: unknown,
): string {
  const entry: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    level,
    message: redactConnectionString(message),
  };

  if (meta !== undefined) {
    entry.meta = redactSensitive(meta);
  }

  return JSON.stringify(entry);
}

export const logger = {
  info(message: string, meta?: unknown): void {
    console.log(formatLogEntry("info", message, meta));
  },
  warn(message: string, meta?: unknown): void {
    console.warn(formatLogEntry("warn", message, meta));
  },
  error(message: string, meta?: unknown): void {
    console.error(formatLogEntry("error", message, meta));
  },
};
