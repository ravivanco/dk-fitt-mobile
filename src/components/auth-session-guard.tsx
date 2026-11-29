import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { authStore, SESSION_KEY } from '@/store/auth.store';

const ACTIVITY_WRITE_THROTTLE_MS = 15_000;

export function AuthSessionGuard({ children }: { children: ReactNode }) {
  const lastWriteRef = useRef(0);

  const hasStoredSession = useCallback(async () => {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    return Boolean(raw);
  }, []);

  const closeInactiveSession = useCallback(async () => {
    if (!(await hasStoredSession())) return;
    if (!(await authStore.isSessionInactive())) return;

    await authStore.clearSession();
    router.replace('/auth/login');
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
