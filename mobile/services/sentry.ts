import * as Sentry from '@sentry/react-native';

const SENSITIVE_KEYS = new Set([
  'authorization',
  'cookie',
  'set-cookie',
  'password',
  'password_confirm',
  'new_password',
  'new_password_confirm',
  'access',
  'refresh',
  'token',
  'email',
  'content',
  'latitude',
  'longitude',
  'x-api-key',
  'api-key',
  'secret',
]);

function scrubSensitiveData(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => scrubSensitiveData(item));
  }
  if (value && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        cleaned[key] = '[Filtered]';
      } else {
        cleaned[key] = scrubSensitiveData(item);
      }
    }
    return cleaned;
  }
  return value;
}

let sentryInitialized = false;

export function initSentry(): boolean {
  if (sentryInitialized) return true;
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim() || '';
  if (!dsn) return false;

  try {
    const environment =
      process.env.EXPO_PUBLIC_APP_ENV?.trim() || (__DEV__ ? 'development' : 'beta');
    const release = process.env.EXPO_PUBLIC_RELEASE_LABEL?.trim() || '0.1.0-beta.1';

    Sentry.init({
      dsn,
      environment,
      release,
      sendDefaultPii: false,
      tracesSampleRate: 0,
      profilesSampleRate: 0,
      enableAutoSessionTracking: false,
      beforeSend(event) {
        if (event.request) {
          if (event.request.headers) {
            event.request.headers = scrubSensitiveData(
              event.request.headers,
            ) as Record<string, string>;
          }
          if (event.request.data) {
            event.request.data = scrubSensitiveData(event.request.data);
          }
          if (event.request.cookies) {
            event.request.cookies = '[Filtered]' as unknown as Record<string, string>;
          }
          if (event.request.query_string) {
            event.request.query_string = '[Filtered]';
          }
        }
        if (event.user) {
          event.user = event.user.id ? { id: event.user.id } : {};
        }
        if (event.extra) {
          event.extra = scrubSensitiveData(event.extra) as Record<string, unknown>;
        }
        if (event.breadcrumbs) {
          event.breadcrumbs = event.breadcrumbs.map((crumb) => ({
            ...crumb,
            data: crumb.data
              ? (scrubSensitiveData(crumb.data) as Record<string, unknown>)
              : undefined,
          }));
        }
        return event;
      },
    });
    sentryInitialized = true;
    return true;
  } catch {
    return false;
  }
}

export function captureSafeException(error: unknown): void {
  if (!sentryInitialized) return;
  try {
    Sentry.captureException(error);
  } catch {
    // Monitoring must never break app flow.
  }
}
