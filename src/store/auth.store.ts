import AsyncStorage from '@react-native-async-storage/async-storage';

import { removeAuthHeader, setAuthHeader } from '../services/api.client';
import { AuthSession, AuthUser } from '../types/auth.types';
import { clearUserData, withSessionLock } from './user-data';

export const SESSION_KEY = '@dk_fitt:auth_session';
const LAST_ACTIVITY_KEY = '@dk_fitt:last_activity_at';
export const SESSION_INACTIVITY_LIMIT_MS = 10 * 60 * 1000;

export const authStore = {
  async saveSession(data: {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    user: AuthUser;
  }): Promise<void> {
    console.log('[authStore.saveSession] User data received:', {
      id_usuario: data.user.id_usuario,
      nombres: data.user.nombres,
      edad: (data.user as any).edad,
      fecha_nacimiento: (data.user as any).fecha_nacimiento,
      sexo: (data.user as any).sexo,
    });

    const session: AuthSession = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      user: data.user as any,
      expires_at: Date.now() + data.expires_in * 1000,
    };

    const sessionJson = JSON.stringify(session);
    console.log('[authStore.saveSession] Guardando en AsyncStorage:', sessionJson.length, 'bytes');

    // Dentro del candado: así un refresh tardío de la sesión anterior no puede pisarla ni borrarla.
    await withSessionLock(() => AsyncStorage.setItem(SESSION_KEY, sessionJson));
    await this.touchSession();
    console.log('[authStore] Sesion guardada exitosamente');

    setAuthHeader(data.access_token);
  },

  async loadSession(): Promise<AuthSession | null> {
    try {
      const raw = await AsyncStorage.getItem(SESSION_KEY);
      if (!raw) return null;

      if (await this.isSessionInactive()) {
        await this.clearSession();
        return null;
      }

      const session: AuthSession = JSON.parse(raw);
      setAuthHeader(session.access_token);
      return session;
    } catch {
      await this.clearSession();
      return null;
    }
  },

  async getUser(): Promise<AuthUser | null> {
    try {
      const raw = await AsyncStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const session: AuthSession = JSON.parse(raw);
      console.log('[authStore.getUser] User retrieved:', {
        id: (session.user as any).id_usuario,
        edad: (session.user as any).edad,
        fecha_nacimiento: (session.user as any).fecha_nacimiento,
      });
      return session.user;
    } catch {
      return null;
    }
  },

  /** Cambia solo los datos del usuario; tokens y expires_at quedan como estaban. */
  async updateUser(patch: Partial<AuthUser>): Promise<void> {
    await withSessionLock(async () => {
      const raw = await AsyncStorage.getItem(SESSION_KEY);
      if (!raw) return;
      const session: AuthSession = JSON.parse(raw);
      const next: AuthSession = { ...session, user: { ...session.user, ...patch } as AuthSession['user'] };
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(next));
    });
  },

  async clearSession(): Promise<void> {
    removeAuthHeader();
    await clearUserData();
  },

  async touchSession(): Promise<void> {
    await AsyncStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
  },

  async isSessionInactive(): Promise<boolean> {
    const raw = await AsyncStorage.getItem(LAST_ACTIVITY_KEY);
    if (!raw) return false;

    const lastActivityAt = Number(raw);
    if (!Number.isFinite(lastActivityAt)) return false;

    return Date.now() - lastActivityAt >= SESSION_INACTIVITY_LIMIT_MS;
  },

  async hasActiveSession(): Promise<boolean> {
    const session = await this.loadSession();
    return session !== null;
  },
};
