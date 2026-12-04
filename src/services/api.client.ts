import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { ApiErrorResponse } from '../types/auth.types';
import { clearUserData, currentSessionEpoch, SessionChangedError, withSessionLock } from '../store/user-data';

/**
 * URL base de la API.
 * En desarrollo: tu API local
 * En producción: la API en Render
 *
 * Cambia esta URL según tu entorno:
 */
function safeParseJson(input: unknown) {
  if (typeof input !== 'string') return input;
  const trimmed = input.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return input;
  try {
    return JSON.parse(trimmed);
  } catch {
    return input;
  }
}

function sanitizeHeaders(headers: unknown) {
  if (!headers || typeof headers !== 'object') return headers;
  const record = headers as Record<string, unknown>;
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    const lower = key.toLowerCase();
    if (lower === 'authorization' || lower === 'cookie' || lower === 'set-cookie') {
      next[key] = value ? '[REDACTED]' : value;
      continue;
    }
    next[key] = value;
  }
  return next;
}

const SECRET_BODY_FIELDS = new Set(['contrasena', 'password', 'contrasena_actual', 'contrasena_nueva', 'refresh_token', 'access_token']);

/** Para los logs de desarrollo: nunca imprimir contraseñas ni tokens del cuerpo. */
function redactBody(body: unknown, depth = 0): unknown {
  if (!body || typeof body !== 'object' || depth > 4) return body;
  if (Array.isArray(body)) return body.map((item) => redactBody(item, depth + 1));
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
    next[key] = SECRET_BODY_FIELDS.has(key.toLowerCase()) ? '[REDACTED]' : redactBody(value, depth + 1);
  }
  return next;
}

const DEFAULT_API_BASE_URL = 'https://dk-fitt-api.onrender.com/api';
const SESSION_KEY = '@dk_fitt:auth_session';
const LAST_ACTIVITY_KEY = '@dk_fitt:last_activity_at';
const SESSION_INACTIVITY_LIMIT_MS = 10 * 60 * 1000;

/**
 * Puedes sobreescribir el backend desde `.env` / variables de Expo:
 * `EXPO_PUBLIC_API_BASE_URL=https://tu-backend/api`
 */
const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL ?? DEFAULT_API_BASE_URL).replace(/\/$/, '');
// Para desarrollo local descomenta esta línea y comenta la de arriba:
// EXPO_PUBLIC_API_BASE_URL='http://192.168.X.X:3000/api'
// (reemplaza X.X con tu IP local — la que ves en ipconfig)

/**
 * Cliente HTTP base de la app DK Fitt.
 * Todas las peticiones a la API usan esta instancia.
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000, // 15 segundos de timeout
  headers: {
    'Content-Type': 'application/json',
    'Accept':       'application/json',
  },
});

type StoredSession = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  [key: string]: unknown;
};

function extractRefreshPayload(responseData: any) {
  return responseData?.data ?? responseData;
}

async function isStoredSessionInactive() {
  const raw = await AsyncStorage.getItem(LAST_ACTIVITY_KEY);
  if (!raw) return false;

  const lastActivityAt = Number(raw);
  if (!Number.isFinite(lastActivityAt)) return false;

  return Date.now() - lastActivityAt >= SESSION_INACTIVITY_LIMIT_MS;
}

/**
 * Revoca el refresh_token en el servidor sin esperar ni pasar por los interceptores.
 * Para los cierres por inactividad: la sesión local se borra igual aunque esto falle
 * (sin red o con el access_token ya vencido).
 */
export function revokeRefreshToken(session: { access_token?: string; refresh_token?: string } | null) {
  if (!session?.refresh_token || !session.access_token) return;
  void axios
    .post(
      `${API_BASE_URL}/auth/logout`,
      { refresh_token: session.refresh_token },
      { headers: { Authorization: `Bearer ${session.access_token}` }, timeout: 15000 },
    )
    .catch(() => undefined);
}

async function clearStoredSession(onlyIfEpoch?: number) {
  // Si la petición es de una sesión anterior, no se borra la actual (lo decide clearUserData dentro del candado).
  const cleared = await clearUserData(onlyIfEpoch);
  if (cleared) delete apiClient.defaults.headers.common['Authorization'];
  return cleared;
}

function isPublicAuthUrl(url: string) {
  return url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/refresh');
}

/** El servidor rechazó el refresh_token (no es un fallo de red): la sesión ya no sirve. */
function isRefreshRejected(error: unknown) {
  const status = (error as AxiosError)?.response?.status;
  return status === 400 || status === 401 || status === 403;
}

// Un solo refresh a la vez: si el backend rota el refresh_token, dos refrescos en paralelo
// harían fallar al segundo y cerrarían la sesión.
// Se comparte solo entre peticiones del mismo refresh_token: otra cuenta nunca recibe este resultado.
let refreshInFlight: { token: string; promise: Promise<StoredSession> } | null = null;

function refreshStoredSession(session: StoredSession) {
  if (refreshInFlight?.token !== session.refresh_token) {
    const promise = doRefreshStoredSession(session).finally(() => {
      if (refreshInFlight?.promise === promise) refreshInFlight = null;
    });
    refreshInFlight = { token: session.refresh_token, promise };
  }
  return refreshInFlight.promise;
}

async function doRefreshStoredSession(session: StoredSession) {
  const epoch = currentSessionEpoch();
  let response;
  try {
    response = await axios.post(
      `${API_BASE_URL}/auth/refresh`,
      { refresh_token: session.refresh_token },
      { timeout: 15000 },
    );
  } catch (error) {
    // Un rechazo que llega cuando ya hay otra sesión no debe borrarla.
    if (epoch !== currentSessionEpoch()) throw new SessionChangedError();
    throw error;
  }
  const payload = extractRefreshPayload(response.data);
  const { access_token, refresh_token, expires_in } = payload;

  if (!access_token) {
    throw new Error('No se pudo renovar la sesion.');
  }

  return withSessionLock(async () => {
    // Si se cerró sesión (o entró otra cuenta) durante el refresh, no revivimos la sesión anterior.
    const rawCurrent = await AsyncStorage.getItem(SESSION_KEY);
    const current = rawCurrent ? (JSON.parse(rawCurrent) as StoredSession) : null;
    if (epoch !== currentSessionEpoch() || !current || current.refresh_token !== session.refresh_token) {
      throw new SessionChangedError();
    }

    // Partimos de lo guardado ahora para no pisar cambios hechos durante el refresh (p. ej. updateUser).
    const nextSession = {
      ...current,
      access_token,
      refresh_token: refresh_token ?? current.refresh_token,
      expires_at: expires_in ? Date.now() + expires_in * 1000 : current.expires_at,
    };

    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    if (epoch !== currentSessionEpoch()) {
      // El logout corrió mientras escribíamos: deshacemos la escritura y no tocamos el header.
      await AsyncStorage.removeItem(SESSION_KEY);
      throw new SessionChangedError();
    }
    apiClient.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
    return nextSession;
  });
}

/**
 * Interceptor de peticiones.
 * Se ejecuta ANTES de enviar cada petición.
 * Aquí podemos inyectar el token JWT automáticamente.
 */
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const isPublicAuthRequest = isPublicAuthUrl(config.url ?? '');
    // Marca la sesión con la que sale la petición; el interceptor de 401 la compara.
    (config as any)._sessionEpoch = currentSessionEpoch();

    try {
      const rawSession = isPublicAuthRequest ? null : await AsyncStorage.getItem(SESSION_KEY);
      if (rawSession) {
        // El logout debe poder salir aunque la sesión esté inactiva: es lo que revoca el token.
        const isLogout = (config.url ?? '').includes('/auth/logout');
        if (!isLogout && (await isStoredSessionInactive())) {
          try {
            revokeRefreshToken(JSON.parse(rawSession) as StoredSession);
          } catch {
            // Sesión ilegible: no hay token que revocar.
          }
          if (!(await clearStoredSession((config as any)._sessionEpoch))) return Promise.reject(new SessionChangedError());
          router.replace('/auth/login');
          return Promise.reject(new Error('Sesion cerrada por inactividad.'));
        }

        const session = JSON.parse(rawSession) as StoredSession;
        let accessToken = session.access_token;
        let refreshToken = session.refresh_token;

        if (Date.now() > session.expires_at - 60_000 && session.refresh_token) {
          try {
            const refreshed = await refreshStoredSession(session);
            accessToken = refreshed.access_token;
            refreshToken = refreshed.refresh_token;
          } catch (error) {
            if (error instanceof SessionChangedError) return Promise.reject(error);
            if (isRefreshRejected(error)) throw error;
            // Fallo transitorio (sin red, 5xx): si el token aún no vence, seguimos con él.
            if (Date.now() >= session.expires_at) {
              return Promise.reject(new Error('Sin conexión. Verifica tu internet e intenta de nuevo.'));
            }
          }
        }

        config.headers.Authorization = `Bearer ${accessToken}`;
        // Si el refresh de arriba rotó el token, el logout debe revocar el vigente, no el anterior.
        if (isLogout) config.data = { refresh_token: refreshToken };
      }
    } catch {
      // Refresh rechazado por el servidor o sesión guardada ilegible: hay que volver a entrar.
      if (!(await clearStoredSession((config as any)._sessionEpoch))) return Promise.reject(new SessionChangedError());
      router.replace('/auth/login');
      return Promise.reject(new Error('Sesion finalizada. Por favor, ingresa de nuevo.'));
    }

    if (__DEV__) {
      const url = config.url ?? '';
      if (
        url.includes('/patient-profile') ||
        url.includes('/foods') ||
        url.includes('/meal-tracking') ||
        url.includes('/dishes') ||
        url.includes('/image-calorie-analyzer') ||
        url.includes('/upload/intake-image') ||
        url.includes('/additional-intake')
      ) {
        console.log('[api][request]', {
          method: config.method,
          url,
          hasAuth: Boolean(config.headers?.Authorization),
          timeout: config.timeout,
          data: redactBody(safeParseJson(config.data)),
          params: config.params,
        });
      }
    }

    // El token se inyecta desde authStore cuando se necesita.
    // Ver: src/store/auth.store.ts → setAuthHeader()
    return config;
  },
  (error) => Promise.reject(error),
);

/**
 * Interceptor de respuestas.
 * Se ejecuta después de recibir cada respuesta.
 * Captura errores y los convierte en mensajes legibles.
 */
apiClient.interceptors.response.use(
  // Respuesta exitosa — la deja pasar tal cual
  (response) => {
    if (__DEV__) {
      const url = response.config?.url ?? '';
      if (
        url.includes('/patient-profile') ||
        url.includes('/foods') ||
        url.includes('/meal-tracking') ||
        url.includes('/dishes') ||
        url.includes('/image-calorie-analyzer') ||
        url.includes('/upload/intake-image') ||
        url.includes('/additional-intake')
      ) {
        console.log('[api][response]', {
          status: response.status,
          url,
          data: response.data,
        });
      }
    }

    return response;
  },

  // Error — lo convierte en un mensaje claro
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config;

    if (__DEV__) {
      const cfg = error.config as any;
      const responseData = safeParseJson(error.response?.data);
      const requestData = safeParseJson(cfg?.data);
      console.log('[api][error]', {
        url: cfg?.url,
        baseURL: cfg?.baseURL,
        method: cfg?.method,
        timeout: cfg?.timeout,
        code: (error as any).code,
        message: error.message,
        hasResponse: Boolean(error.response),
        status: error.response?.status,
        request: {
          params: cfg?.params,
          data: redactBody(requestData),
          headers: sanitizeHeaders(cfg?.headers),
        },
        response: {
          headers: sanitizeHeaders(error.response?.headers),
          data: redactBody(responseData),
          // Metro/Chrome suelen colapsar Arrays/Objects como [Array]/[Object]. Esta cadena ayuda a ver `details` completos.
          dataJson:
            (() => {
              try {
                return JSON.stringify(redactBody(responseData));
              } catch {
                return undefined;
              }
            })(),
        },
      });
    }
    
    // Si el error es 401 (Token expirado/inválido), intentamos renovar
    // Un 401 de /auth/login es "credenciales inválidas", no un token vencido: no se refresca.
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !isPublicAuthUrl(originalRequest.url ?? '') &&
      !(originalRequest as any)._retry
    ) {
      (originalRequest as any)._retry = true;
      // La petición salió con una sesión que ya no existe: no se reintenta con la cuenta actual
      // ni se borra la sesión nueva.
      if ((originalRequest as any)._sessionEpoch !== currentSessionEpoch()) {
        return Promise.reject(new SessionChangedError());
      }
      try {
        const rawSession = await AsyncStorage.getItem(SESSION_KEY);
        if ((originalRequest as any)._sessionEpoch !== currentSessionEpoch()) {
          return Promise.reject(new SessionChangedError());
        }
        if (rawSession) {
          const session = JSON.parse(rawSession) as StoredSession;
          if (!session.refresh_token) throw new Error('Sesión sin refresh_token.');

          const nextSession = await refreshStoredSession(session);
          if ((originalRequest as any)._sessionEpoch !== currentSessionEpoch()) {
            return Promise.reject(new SessionChangedError());
          }
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${nextSession.access_token}`;
          }
          return apiClient(originalRequest);
        }
      } catch (refreshErr) {
        if (refreshErr instanceof SessionChangedError) return Promise.reject(refreshErr);
        if ((refreshErr as AxiosError)?.isAxiosError && !isRefreshRejected(refreshErr)) {
          return Promise.reject(new Error('Sin conexión. Verifica tu internet e intenta de nuevo.'));
        }
        if (!(await clearStoredSession((originalRequest as any)._sessionEpoch))) {
          return Promise.reject(new SessionChangedError());
        }
        router.replace('/auth/login');
        return Promise.reject(new Error('Sesión finalizada de forma segura. Por favor, ingresa de nuevo para continuar.'));
      }
    }

    if (error.response) {
      // La API respondió con un error (4xx, 5xx)
      const apiError = error.response.data as
        | ApiErrorResponse
        | { message?: string; error?: string | { message?: string; details?: Array<{ field: string; message: string }> } }
        | undefined;
      const apiErrorRecord = apiError as {
        message?: string;
        error?: string | { message?: string; details?: Array<{ field: string; message: string }> };
      } | undefined;

      // Si la API retornó un error estructurado, lo lanzamos tal cual
      const structuredMessage =
        typeof apiErrorRecord?.error === 'object' ? apiErrorRecord.error?.message : undefined;
      const plainMessage =
        typeof apiErrorRecord?.message === 'string'
          ? apiErrorRecord.message
          : typeof apiErrorRecord?.error === 'string'
            ? apiErrorRecord.error
            : undefined;

      const detailMessage =
        typeof apiErrorRecord?.error === 'object' && Array.isArray(apiErrorRecord.error?.details)
          ? apiErrorRecord.error.details
              .map((d) => `${d.field}: ${d.message}`)
              .join(' | ')
          : '';

      const backendMessage = structuredMessage ?? plainMessage;
      // En 5xx el mensaje del backend puede traer detalles internos: se usa el genérico de abajo.
      if (backendMessage && error.response.status < 500) {
        const combined = detailMessage ? `${backendMessage} (${detailMessage})` : backendMessage;
        const normalizedError = Object.assign(new Error(combined), {
          backendData: apiErrorRecord,
          status: error.response.status,
        });
        return Promise.reject(normalizedError);
      }

      // Errores HTTP genéricos
      const statusMessages: Record<number, string> = {
        400: 'Datos de entrada inválidos',
        401: 'Credenciales inválidas',
        403: 'No tienes permiso para esta acción',
        404: 'Recurso no encontrado',
        409: 'Ya existe un registro con esos datos.',
        422: 'Datos inválidos. Revisa la información e inténtalo de nuevo',
        429: 'Demasiados intentos. Espera 15 minutos.',
        500: 'Error del servidor. Intenta más tarde.',
        503: 'Servicio no disponible temporalmente.',
      };

      const message = statusMessages[error.response.status] ?? `Error HTTP ${error.response.status}`;
      const normalizedError = Object.assign(new Error(message), {
        // Las pantallas que muestran backendData no deben recibir el detalle interno de un 5xx.
        backendData: error.response.status < 500 ? apiErrorRecord : undefined,
        status: error.response.status,
      });
      return Promise.reject(normalizedError);
    }

    const networkCode = (error as any).code as string | undefined;
    if (networkCode === 'ECONNABORTED') {
      return Promise.reject(new Error('La solicitud tardó demasiado (timeout). Intenta de nuevo.'));
    }

    if (error.request) {
      // La petición se envió pero no hubo respuesta (sin internet, API caída)
      return Promise.reject(new Error('Sin conexión. Verifica tu internet e intenta de nuevo.'));
    }

    // Error al configurar la petición
    return Promise.reject(new Error('Error al conectar con el servidor.'));
  },
);

/**
 * Agrega el token JWT a todas las peticiones siguientes.
 * Se llama después del login.
 */
export const setAuthHeader = (token: string): void => {
  apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
};

/**
 * Elimina el token JWT de las peticiones.
 * Se llama después del logout.
 */
export const removeAuthHeader = (): void => {
  delete apiClient.defaults.headers.common['Authorization'];
};
