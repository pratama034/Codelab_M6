// 1.1 IMPORT SECTION
import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

export interface PushTokenResult {
  token: string | null;
  error?: string;
}

export interface ExpoPushSendResult {
  ok: boolean;
  ticket?: unknown;
  error?: string;
}

// 1.2 HELPER: ANDROID NOTIFICATION CHANNEL (Android 8.0+)
export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;

  try {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'General Tactical Notifications',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#fafafa',
      sound: 'default',
    });
  } catch (error) {
    console.warn('Failed to configure Android notification channel:', error);
  }
}

// 1.3 HELPER: LOCAL NOTIFICATION PERMISSION + CHANNEL (ALLOWS EMULATOR FOR LOCAL TESTS)
export async function ensureLocalNotificationPermission(): Promise<{
  granted: boolean;
  error?: string;
}> {
  if (Platform.OS === 'web') {
    return {
      granted: false,
      error: 'Notifikasi lokal memerlukan perangkat atau emulator Android/iOS.',
    };
  }

  await ensureAndroidChannel();

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return {
        granted: false,
        error: 'Izin notifikasi ditolak. Aktifkan izin notifikasi di pengaturan perangkat.',
      };
    }

    return { granted: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      granted: false,
      error: `Gagal memeriksa izin notifikasi: ${message}`,
    };
  }
}

// 1.4 STEP 1 & 2: PHYSICAL DEVICE VALIDATION & ANDROID CHANNEL SETUP
export async function setupDeviceAndChannel(): Promise<boolean> {
  if (Platform.OS === 'web' || !Device.isDevice) {
    console.warn(
      'Must use physical device for Remote Push Notifications! Emulators lack hardware push antennas.'
    );
    return false;
  }

  await ensureAndroidChannel();
  return true;
}

// 1.5 FULL PUSH TOKEN REGISTRATION PIPELINE WITH STRUCTURED RESULT
export async function fetchDevicePushToken(): Promise<PushTokenResult> {
  // STEP 1 & 2: PHYSICAL DEVICE CHECK & ANDROID CHANNEL
  const deviceReady = await setupDeviceAndChannel();
  if (!deviceReady) {
    return {
      token: null,
      error:
        'Remote Push Notifications membutuhkan perangkat fisik Android atau iOS. Emulator dan Web tidak mendukung push token.',
    };
  }

  // CHECK ANDROID EXPO GO LIMITATION (SDK 53+)
  if (Platform.OS === 'android' && isRunningInExpoGo()) {
    return {
      token: null,
      error:
        'Remote Push Android tidak didukung di Expo Go sejak Expo SDK 53. Gunakan Development Build dengan FCM v1 untuk mengambil push token; notifikasi lokal tetap berjalan normal.',
    };
  }

  // STEP 3: PERMISSION GATEKEEPER
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return {
        token: null,
        error: 'Izin notifikasi ditolak oleh pengguna.',
      };
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      token: null,
      error: `Gagal meminta izin notifikasi: ${message}`,
    };
  }

  // STEP 4: RETRIEVE UNIQUE EXPONENT PUSH TOKEN
  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId;

  if (!projectId) {
    return {
      token: null,
      error:
        'EAS projectId belum ada di app.json. Jalankan `npx eas-cli init` terlebih dahulu lalu muat ulang aplikasi.',
    };
  }

  try {
    const pushTokenData = await Notifications.getExpoPushTokenAsync({ projectId });
    console.log('Your Device Push Token:', pushTokenData.data);
    return { token: pushTokenData.data };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Failed to obtain push token:', message);

    if (
      Platform.OS === 'android' &&
      (message.toLowerCase().includes('expo go') ||
        message.toLowerCase().includes('development build'))
    ) {
      return {
        token: null,
        error:
          'Remote Push Android memerlukan Development Build + FCM v1 (tidak tersedia di Expo Go SDK 53+). Notifikasi lokal tetap berjalan normal.',
      };
    }

    return {
      token: null,
      error: `Gagal mengambil ExponentPushToken: ${message}`,
    };
  }
}

// 1.6 BACKWARD-COMPATIBLE WRAPPER (MATCHES module6/code3.ts SIGNATURE)
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  const result = await fetchDevicePushToken();
  return result.token;
}

// 1.7 OPTIONAL TEST HELPER: SEND PUSH VIA EXPO PUSH API (MATERI 3.5)
export async function sendTestPushViaExpoApi(
  expoPushToken: string,
  title: string,
  body: string,
  data: Record<string, unknown> = {}
): Promise<ExpoPushSendResult> {
  if (!expoPushToken) {
    return { ok: false, error: 'ExponentPushToken belum tersedia.' };
  }

  try {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: expoPushToken,
        sound: 'default',
        title,
        body,
        data,
      }),
    });

    const json = await response.json();
    if (!response.ok) {
      return {
        ok: false,
        ticket: json,
        error: `Expo Push API HTTP ${response.status}`,
      };
    }

    return { ok: true, ticket: json };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: `Gagal menghubungi Expo Push API: ${message}` };
  }
}
