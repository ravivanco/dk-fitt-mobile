import AsyncStorage from '@react-native-async-storage/async-storage';

type Listener = () => void;

const listeners = new Set<Listener>();

// Sube cada vez que se borran los datos de la cuenta. Una operación que empezó con otro valor
// pertenece a una sesión anterior y no debe escribir ni borrar nada.
let sessionEpoch = 0;

export function currentSessionEpoch(): number {
  return sessionEpoch;
}

// Serializa las lecturas-escrituras de la sesión guardada (refresh y updateUser) para que una no
// pise lo que escribió la otra.
let sessionWriteQueue: Promise<unknown> = Promise.resolve();

export function withSessionLock<T>(task: () => Promise<T>): Promise<T> {
  const run = sessionWriteQueue.then(task, task);
  sessionWriteQueue = run.catch(() => undefined);
  return run;
}

/** Se lanza cuando una operación termina después de un cierre de sesión o cambio de cuenta. */
export class SessionChangedError extends Error {
  constructor() {
    super('La sesión cambió mientras se procesaba la solicitud.');
    this.name = 'SessionChangedError';
  }
}

/** Registra un caché en memoria que debe vaciarse al cerrar sesión. Devuelve la función para darse de baja. */
export function onUserDataCleared(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function isUserDataKey(key: string) {
  return key.startsWith('@dk_fitt:') || key.startsWith('dkfit.');
}

/**
 * Borra todo lo guardado de la cuenta (sesión, plan, dashboard, cambios de ejercicio)
 * y vacía los cachés en memoria, para que la siguiente cuenta no vea datos de la anterior.
 */
export async function clearUserData(onlyIfEpoch?: number): Promise<boolean> {
  // En la cola: un login que guarde su sesión después no puede quedar entre el listado y el borrado.
  const cleared = await withSessionLock(async () => {
    // Un borrado pedido por una operación de una sesión anterior (p. ej. un refresh rechazado
    // tarde) no debe borrar la sesión que ya está guardada ahora.
    if (onlyIfEpoch !== undefined && onlyIfEpoch !== sessionEpoch) return false;
    const keys = await AsyncStorage.getAllKeys();
    const own = keys.filter(isUserDataKey);
    if (own.length > 0) await AsyncStorage.multiRemove(own);
    // Después del borrado: cualquier operación que alcanzó a leer datos de la cuenta saliente
    // tiene una época vieja y ya no podrá escribir.
    sessionEpoch += 1;
    return true;
  });
  if (!cleared) return false;

  for (const listener of Array.from(listeners)) {
    try {
      listener();
    } catch {
      // Un caché que falla al vaciarse no debe impedir el cierre de sesión.
    }
  }
  return true;
}

/** Llamar dentro de withSessionLock al guardar una sesión nueva: invalida operaciones de la anterior. */
export function bumpSessionEpoch(): void {
  sessionEpoch += 1;
}
