// 1.1 IMPORT SECTION
import * as Notifications from 'expo-notifications';
import { Alert, Platform } from 'react-native';

const ANDROID_CHANNEL_ID = Platform.OS === 'android' ? 'default' : undefined;

// ================================================================
// CODELAB 1: REPEATING DAILY ALARM TRIGGER (from module6/code1.ts)
// ================================================================
export async function scheduleDailyLunchReminder(
  hour: number = 12,
  minute: number = 0
): Promise<string> {
  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Lunchtime Operative! 🍲',
      body: 'Your favorite Level 5 Seblak spot is open. Order now before it sells out!',
      sound: true,
      data: { promoCode: 'EATGOOD99', screen: '/local' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: ANDROID_CHANNEL_ID,
    },
  });

  console.log(
    `Daily lunch reminder scheduled (${hour}:${String(minute).padStart(2, '0')}) ID:`,
    notificationId
  );
  return notificationId;
}

// Keep template identifier compatibility with module6/code1.ts
export const scheduleFiveSecondNotification = scheduleDailyLunchReminder;

// ================================================================
// CODELAB 2: CANCEL SPECIFIC SCHEDULED NOTIFICATION (from module6/code2.ts)
// ================================================================
let activeReminderId: string | null = null;

export async function startMissionWithReminder(): Promise<string> {
  activeReminderId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Tactical HQ Alert',
      body: 'Operative! Only 5 minutes remaining to secure your sector!',
      sound: true,
      data: { screen: '/local' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 1800, // 30 Minutes
      repeats: false,
      channelId: ANDROID_CHANNEL_ID,
    },
  });

  console.log('Reminder scheduled with ID:', activeReminderId);
  return activeReminderId;
}

export async function completeMissionAndCancelAlert(
  notificationId?: string | null
): Promise<boolean> {
  const rawId = notificationId ?? activeReminderId;
  const targetId = typeof rawId === 'string' ? rawId.trim() : '';

  if (!targetId) {
    console.log('No active reminder to cancel.');
    Alert.alert('Info', 'Belum ada ID notifikasi aktif yang bisa dibatalkan.');
    return false;
  }

  await Notifications.cancelScheduledNotificationAsync(targetId);

  if (targetId === activeReminderId) {
    activeReminderId = null;
  }

  console.log('Mission accomplished! Scheduled alarm successfully canceled:', targetId);
  Alert.alert(
    'Mission Aborted',
    `Notifikasi terjadwal (ID: ${targetId.slice(0, 12)}...) berhasil dibatalkan.`
  );
  return true;
}

// ================================================================
// ADDITIONAL REMINDER HELPERS
// ================================================================
export async function cancelSpecificReminder(notificationId: string): Promise<boolean> {
  const targetId = notificationId.trim();
  if (!targetId) {
    return false;
  }
  await Notifications.cancelScheduledNotificationAsync(targetId);
  return true;
}

export async function clearAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
  activeReminderId = null;
  console.log('All scheduled notifications and tray items cleared.');
}
