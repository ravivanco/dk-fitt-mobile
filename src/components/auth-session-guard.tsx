import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { authService } from '@/services/auth.service';
import { authStore, SESSION_KEY } from '@/store/auth.store';

const ACTIVITY_WRITE_THROTTLE_MS = 15_000;

export function AuthSessionGuard({ children }: { children: ReactNode }) {
  const lastWriteRef = useRef(0);

  const hasStoredSession = useCallback(async () => {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    return Boolean(raw);
  }, []);

  const closingRef = useRef(false);

  const closeInactiveSession = useCallback(async () => {
    if (closingRef.current) return;
    if (!(await hasStoredSession())) return;
    if (!(await authStore.isSessionInactive())) return;
    // Otra llamada (intervalo o vuelta a primer plano) pudo empezar durante los await de arriba.
    if (closingRef.current) return;

    closingRef.current = true;
    try {
      // logout() revoca el refresh_token en el servidor antes de borrar la sesión local.
      await authService.logout();
      router.replace('/auth/login');
    } finally {
      closingRef.current = false;
    }
  }, [hasStoredSession]);

  const markActivity = useCallback(() => {
    const now = Date.now();
    if (now - lastWriteRef.current < ACTIVITY_WRITE_THROTTLE_MS) return false;

    lastWriteRef.current = now;
    void hasStoredSession().then((hasSession) => {
      if (hasSession) void authStore.touchSession();
    });
    return false;
  }, [hasStoredSession]);

  useEffect(() => {
    void closeInactiveSession();

    const intervalId = setInterval(() => {
      void closeInactiveSession();
    }, 30_000);

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void closeInactiveSession().then(() => {
          void hasStoredSession().then(async (hasSession) => {
            if (hasSession && !(await authStore.isSessionInactive())) void authStore.touchSession();
          });
        });
      }
    });

    return () => {
      clearInterval(intervalId);
      subscription.remove();
    };
  }, [closeInactiveSession, hasStoredSession]);

  return (
    <View
      style={styles.container}
      onMoveShouldSetResponderCapture={markActivity}
      onStartShouldSetResponderCapture={markActivity}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
