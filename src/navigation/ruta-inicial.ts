import type { Href } from 'expo-router';

import { authStore } from '@/store/auth.store';

/**
 * Decide la primera pantalla según la sesión guardada.
 * Misma regla que `hooks/use-auth.ts` tras el login.
 */
export async function resolverRutaInicial(): Promise<Href> {
  try {
    const session = await authStore.loadSession();
    if (!session) return '/auth/login';

    const user = (session as any).user ?? {};
    if (!user.formulario_completado) return '/formularios/form01';
    if (user.modulo_habilitado) return '/mi-plan';
    return '/home';
  } catch {
    return '/auth/login';
  }
}
