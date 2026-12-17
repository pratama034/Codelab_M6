// 1.1 IMPORT SECTION
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Stack, useRootNavigationState, useRouter } from 'expo-router';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { NotificationProvider, useNotificationLog } from '../lib/notificationContext';

// 1.2 CONFIGURE FOREGROUND BEHAVIOR GLOBALLY (MANDATORY TOP-LEVEL)
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

const VALID_ROUTES = ['/', '/local', '/push'] as const;
type ValidRoute = (typeof VALID_ROUTES)[number];

function RootNavigator() {
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();
  const { setLastNotification } = useNotificationLog();

  const notificationListener = useRef<Notifications.EventSubscription | null>(null);
  const responseListener = useRef<Notifications.EventSubscription | null>(null);
  const lastHandledIdRef = useRef<string | null>(null);
  const isNavigationReadyRef = useRef<boolean>(false);
  const [pendingRoute, setPendingRoute] = useState<ValidRoute | null>(null);

  const isNavigationReady = Boolean(rootNavigationState?.key);
  isNavigationReadyRef.current = isNavigationReady;

  // Flush any Cold-Start route once Root Layout navigation is mounted
  useEffect(() => {
    if (!isNavigationReady || !pendingRoute) return;

    if (pendingRoute === '/') {
      router.replace('/');
    } else {
      router.push(pendingRoute);
    }
    setPendingRoute(null);
  }, [isNavigationReady, pendingRoute, router]);

  // CODELAB 3: IN-APP PAYLOAD ROUTING DISPATCHER
  const routeToMissionScreen = useCallback(
    (
      response: Notifications.NotificationResponse | null,
      source: 'background' | 'cold-start' = 'background'
    ) => {
      if (!response) return;

      const identifier = response.notification.request.identifier;
      if (identifier && lastHandledIdRef.current === identifier) {
        return;
      }
      lastHandledIdRef.current = identifier;

      const content = response?.notification?.request?.content;
      const data = (content?.data ?? {}) as Record<string, unknown>;
      const rawScreen = typeof data?.screen === 'string' ? data.screen.trim() : null;

      console.log(`[${source}] Notification payload:`, data);
      setLastNotification({
        title: content?.title ?? null,
        body: content?.body ?? null,
        data,
        source,
        timestamp: new Date().toLocaleTimeString(),
      });

      const isValidRoute =
        rawScreen !== null && (VALID_ROUTES as readonly string[]).includes(rawScreen);
      const targetRoute: ValidRoute = isValidRoute ? (rawScreen as ValidRoute) : '/';

      if (!isNavigationReadyRef.current) {
        setPendingRoute(targetRoute);
        return;
      }

      if (targetRoute === '/') {
        router.replace('/');
      } else {
        router.push(targetRoute);
      }
    },
    [router, setLastNotification]
  );

  // Register notification listeners ONCE (does not re-run when navigation readiness changes)
  useEffect(() => {
    if (Platform.OS === 'web') return;

    // 2.1 COLD START HANDLER (App opened from killed state by tapping notification)
    try {
      const initialResponse = Notifications.getLastNotificationResponse();
      if (initialResponse) {
        routeToMissionScreen(initialResponse, 'cold-start');
      }
    } catch (error) {
      console.warn('Cold start notification check skipped:', error);
    }

    // 2.2 FOREGROUND LISTENER (Alert arrived while user is active in app)
    notificationListener.current = Notifications.addNotificationReceivedListener((notification) => {
      const content = notification.request.content;
      const data = (content.data ?? {}) as Record<string, unknown>;
      console.log('Foreground notification:', content);
      setLastNotification({
        title: content.title ?? null,
        body: content.body ?? null,
        data,
        source: 'foreground',
        timestamp: new Date().toLocaleTimeString(),
      });
    });

    // 2.3 CODELAB 3: RESPONSE LISTENER (User tapped banner in system tray / background)
    responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
      routeToMissionScreen(response, 'background');
    });

    // 2.4 CLEANUP SUBSCRIPTIONS (Prevent memory leaks / zombie listeners)
    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [routeToMissionScreen, setLastNotification]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#F5F6F8' },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Notifikasi' }} />
      <Stack.Screen name="local" options={{ title: 'Notifikasi Lokal' }} />
      <Stack.Screen name="push" options={{ title: 'Push Notification' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <NotificationProvider>
      <RootNavigator />
    </NotificationProvider>
  );
}
