import React from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useNotificationLog } from '../lib/notificationContext';

export default function HomeScreen() {
  const router = useRouter();
  const { lastNotification } = useNotificationLog();

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Notifikasi</Text>
          <Text style={styles.subtitle}>
            Pengujian notifikasi lokal, jadwal harian, dan push notification.
          </Text>
        </View>

        {/* Menu List */}
        <Text style={styles.sectionTitle}>Menu</Text>
        <View style={styles.card}>
          <Pressable
            style={({ pressed }) => [styles.menuRow, pressed && styles.rowPressed]}
            onPress={() => router.push('/local')}
          >
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Notifikasi Lokal</Text>
              <Text style={styles.menuDesc}>
                Kirim instan, tunda 5 detik, pengingat harian, dan batalkan berdasarkan ID.
              </Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            style={({ pressed }) => [styles.menuRow, pressed && styles.rowPressed]}
            onPress={() => router.push('/push')}
          >
            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>Push Notification</Text>
              <Text style={styles.menuDesc}>
                Ambil Expo Push Token, salin contoh payload JSON, dan kirim uji via API.
              </Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        </View>

        {/* Recent Activity */}
        <Text style={styles.sectionTitle}>Aktivitas Terakhir</Text>
        <View style={styles.card}>
          {lastNotification ? (
            <View style={styles.logWrap}>
              <View style={styles.logHeader}>
                <Text style={styles.logSource}>{lastNotification.source}</Text>
                <Text style={styles.logTime}>{lastNotification.timestamp}</Text>
              </View>
              <Text style={styles.logTitle}>
                {lastNotification.title || 'Tanpa judul'}
              </Text>
              {lastNotification.body ? (
                <Text style={styles.logBody}>{lastNotification.body}</Text>
              ) : null}
              <View style={styles.codeBox}>
                <Text style={styles.codeText} selectable>
                  {JSON.stringify(lastNotification.data, null, 2)}
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>
                Belum ada notifikasi yang diterima pada sesi ini.
              </Text>
            </View>
          )}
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
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 36,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.4,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: '#6B7280',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 22,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  rowPressed: {
    backgroundColor: '#F9FAFB',
  },
  menuTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  menuTitle: {
    fontSize: 15.5,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 3,
  },
  menuDesc: {
    fontSize: 13,
    lineHeight: 18,
    color: '#6B7280',
  },
  chevron: {
    fontSize: 22,
    color: '#9CA3AF',
    fontWeight: '400',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginLeft: 16,
  },
  logWrap: {
    padding: 16,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  logSource: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
    textTransform: 'capitalize',
  },
  logTime: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  logTitle: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  logBody: {
    fontSize: 13,
    color: '#4B5563',
    marginBottom: 10,
  },
  codeBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 10,
    marginTop: 6,
  },
  codeText: {
    fontSize: 12,
    color: '#1F2937',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  emptyWrap: {
    padding: 16,
  },
  emptyText: {
    fontSize: 13,
    color: '#9CA3AF',
  },
});
