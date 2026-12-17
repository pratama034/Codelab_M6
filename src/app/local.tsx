// 1.1 IMPORT SECTION
import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  Platform,
  ScrollView,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { ensureLocalNotificationPermission } from '../lib/notificationService';
import {
  scheduleDailyLunchReminder,
  startMissionWithReminder,
  completeMissionAndCancelAlert,
  clearAllReminders,
} from '../lib/notificationLogic';

export default function LocalNotificationScreen() {
  const router = useRouter();
  const [lastNotificationId, setLastNotificationId] = useState<string | null>(null);
  const [dailyHour, setDailyHour] = useState<string>('12');
  const [dailyMinute, setDailyMinute] = useState<string>('00');

  const checkLocalPermission = async (): Promise<boolean> => {
    const perm = await ensureLocalNotificationPermission();
    if (!perm.granted) {
      Alert.alert('Izin Notifikasi', perm.error ?? 'Izin notifikasi belum diberikan.');
      return false;
    }
    return true;
  };

  // 2.1 TRIGGER INSTANT LOCAL NOTIFICATION
  const triggerInstantNotification = async () => {
    if (!(await checkLocalPermission())) return;

    try {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Tactical HQ Alert',
          body: 'Perimeter check completed. All sectors secure.',
          data: { sector: 'Sector-7', priority: 'High', screen: '/local' },
        },
        trigger: null,
      });
      setLastNotificationId(id);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      Alert.alert('Gagal', `Tidak dapat mengirim notifikasi instan: ${msg}`);
    }
  };

  // 2.2 TRIGGER SCHEDULED 5-SECOND TIMER
  const scheduleFiveSecondNotification = async () => {
    if (!(await checkLocalPermission())) return;

    try {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Delayed Extraction Alert',
          body: 'Helicopter arriving at Extraction Point Alpha in 5 seconds!',
          data: { screen: '/local' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 5,
          repeats: false,
          channelId: Platform.OS === 'android' ? 'default' : undefined,
        },
      });
      setLastNotificationId(id);
      Alert.alert('Terjadwal', 'Notifikasi akan muncul dalam 5 detik.');
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      Alert.alert('Gagal', `Tidak dapat menjadwalkan notifikasi 5 detik: ${msg}`);
    }
  };

  // 2.3 CODELAB 1: DAILY ALARM REMINDER
  const setQuickDemoTime = () => {
    const next = new Date(Date.now() + 60 * 1000);
    setDailyHour(String(next.getHours()).padStart(2, '0'));
    setDailyMinute(String(next.getMinutes()).padStart(2, '0'));
  };

  const handleDailyLunchReminder = async () => {
    if (!(await checkLocalPermission())) return;

    const parsedHour = Number.parseInt(dailyHour, 10);
    const parsedMinute = Number.parseInt(dailyMinute, 10);

    if (
      Number.isNaN(parsedHour) ||
      Number.isNaN(parsedMinute) ||
      parsedHour < 0 ||
      parsedHour > 23 ||
      parsedMinute < 0 ||
      parsedMinute > 59
    ) {
      Alert.alert('Waktu tidak valid', 'Masukkan jam (0–23) dan menit (0–59).');
      return;
    }

    try {
      const id = await scheduleDailyLunchReminder(parsedHour, parsedMinute);
      setLastNotificationId(id);
      Alert.alert(
        'Pengingat Harian Aktif',
        `Dijadwalkan setiap hari pukul ${String(parsedHour).padStart(2, '0')}:${String(parsedMinute).padStart(2, '0')}.`
      );
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      Alert.alert('Gagal', `Tidak dapat menjadwalkan pengingat harian: ${msg}`);
    }
  };

  // 2.4 CODELAB 2: MISSION REMINDER & SPECIFIC CANCEL BY ID
  const handleStartMissionReminder = async () => {
    if (!(await checkLocalPermission())) return;

    try {
      const id = await startMissionWithReminder();
      setLastNotificationId(id);
      Alert.alert('Terjadwal', 'Pengingat misi 30 menit berhasil dijadwalkan.');
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      Alert.alert('Gagal', `Tidak dapat menjadwalkan pengingat misi: ${msg}`);
    }
  };

  const handleCancelLastById = async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Mode Web', 'Notifikasi lokal memerlukan perangkat Android atau iOS.');
      return;
    }

    try {
      const canceled = await completeMissionAndCancelAlert(lastNotificationId);
      if (canceled) {
        setLastNotificationId(null);
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      Alert.alert('Gagal', `Tidak dapat membatalkan notifikasi: ${msg}`);
    }
  };

  // 2.5 CLEAR ALL SCHEDULED & TRAY NOTIFICATIONS
  const handleClearAll = async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Mode Web', 'Notifikasi lokal memerlukan perangkat Android atau iOS.');
      return;
    }

    try {
      await clearAllReminders();
      setLastNotificationId(null);
      Alert.alert('Selesai', 'Semua jadwal notifikasi dan daftar tray telah dihapus.');
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      Alert.alert('Gagal', `Tidak dapat menghapus notifikasi: ${msg}`);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      {/* Top Header */}
      <View style={styles.topBar}>
        <Pressable
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>← Kembali</Text>
        </Pressable>
        <Text style={styles.topTitle}>Notifikasi Lokal</Text>
        <View style={styles.topSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Stored ID Info */}
        <View style={styles.idBox}>
          <Text style={styles.idLabel}>ID Notifikasi Terakhir</Text>
          <Text style={styles.idValue} selectable numberOfLines={2}>
            {lastNotificationId ?? 'Belum ada jadwal aktif'}
          </Text>
        </View>

        {/* Section 1: Instant & 5s */}
        <Text style={styles.sectionTitle}>Notifikasi Dasar</Text>
        <View style={styles.card}>
          <Pressable
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
            onPress={triggerInstantNotification}
          >
            <Text style={styles.primaryBtnText}>Kirim Notifikasi Instan</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.secondaryBtn, styles.noMb, pressed && styles.pressed]}
            onPress={scheduleFiveSecondNotification}
          >
            <Text style={styles.secondaryBtnText}>Jadwalkan 5 Detik</Text>
          </Pressable>
        </View>

        {/* Section 2: Codelab 1 Daily */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Pengingat Harian</Text>
          <Pressable onPress={setQuickDemoTime}>
            <Text style={styles.linkText}>Set +1 menit</Text>
          </Pressable>
        </View>
        <View style={styles.card}>
          <Text style={styles.cardNote}>
            Berulang otomatis setiap hari pada waktu yang dipilih (trigger DAILY).
          </Text>

          <View style={styles.timeRow}>
            <View style={styles.timeField}>
              <Text style={styles.inputLabel}>Jam</Text>
              <TextInput
                style={styles.input}
                value={dailyHour}
                onChangeText={(text) => setDailyHour(text.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
                maxLength={2}
                placeholder="12"
                placeholderTextColor="#9CA3AF"
              />
            </View>
            <Text style={styles.colon}>:</Text>
            <View style={styles.timeField}>
              <Text style={styles.inputLabel}>Menit</Text>
              <TextInput
                style={styles.input}
                value={dailyMinute}
                onChangeText={(text) => setDailyMinute(text.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
                maxLength={2}
                placeholder="00"
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [styles.secondaryBtn, styles.noMb, pressed && styles.pressed]}
            onPress={handleDailyLunchReminder}
          >
            <Text style={styles.secondaryBtnText}>
              Simpan Pengingat ({dailyHour.padStart(2, '0')}:{dailyMinute.padStart(2, '0')})
            </Text>
          </Pressable>
        </View>

        {/* Section 3: Codelab 2 Cancel by ID */}
        <Text style={styles.sectionTitle}>Batalkan Pengingat</Text>
        <View style={styles.card}>
          <Text style={styles.cardNote}>
            Membatalkan hanya notifikasi berdasarkan ID terakhir yang tersimpan tanpa menghapus jadwal lain.
          </Text>

          <Pressable
            style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
            onPress={handleStartMissionReminder}
          >
            <Text style={styles.secondaryBtnText}>Mulai Pengingat Misi (30 Menit)</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.dangerBtn,
              !lastNotificationId && styles.disabledBtn,
              pressed && styles.pressed,
            ]}
            onPress={handleCancelLastById}
          >
            <Text style={styles.dangerBtnText}>Batalkan Notifikasi Terakhir</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.textBtn, pressed && styles.pressed]}
            onPress={handleClearAll}
          >
            <Text style={styles.textBtnLabel}>Hapus Semua Jadwal & Tray</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F6F8',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backBtn: {
    paddingVertical: 4,
    paddingRight: 8,
    minWidth: 76,
  },
  backText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563EB',
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  topSpacer: {
    minWidth: 76,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 36,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  idBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 14,
    marginBottom: 20,
  },
  idLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
  },
  idValue: {
    fontSize: 12.5,
    color: '#111827',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
    marginLeft: 4,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
    marginBottom: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
    marginBottom: 20,
  },
  cardNote: {
    fontSize: 13,
    lineHeight: 18,
    color: '#6B7280',
    marginBottom: 14,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 14,
  },
  timeField: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 6,
  },
  input: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  colon: {
    fontSize: 18,
    fontWeight: '700',
    color: '#6B7280',
    paddingHorizontal: 10,
    paddingBottom: 10,
  },
  primaryBtn: {
    backgroundColor: '#2563EB',
    height: 45,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryBtn: {
    backgroundColor: '#F3F4F6',
    height: 45,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 10,
  },
  secondaryBtnText: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '600',
  },
  dangerBtn: {
    backgroundColor: '#FEF2F2',
    height: 45,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
    marginBottom: 10,
  },
  dangerBtnText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '600',
  },
  disabledBtn: {
    opacity: 0.5,
  },
  textBtn: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  textBtnLabel: {
    color: '#6B7280',
    fontSize: 13,
    fontWeight: '500',
  },
  noMb: {
    marginBottom: 0,
  },
  pressed: {
    opacity: 0.75,
  },
});
