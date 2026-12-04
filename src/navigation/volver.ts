import { router, type Href } from 'expo-router';

/**
 * Vuelve a la pantalla anterior de forma segura.
 * Si no hay pantalla anterior (por ejemplo, se llegó con `router.replace`),
 * navega a `fallback`; sin fallback no hace nada (evita el aviso GO_BACK).
 */
export function volver(fallback?: Href) {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  if (fallback) router.replace(fallback);
}
