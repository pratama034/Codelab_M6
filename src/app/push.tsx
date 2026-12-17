// 1.1 IMPORT SECTION
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import {
  fetchDevicePushToken,
  sendTestPushViaExpoApi,
} from '../lib/notificationService';
import { useNotificationLog } from '../lib/notificationContext';

const SAMPLE_PAYLOAD_LOCAL = JSON.stringify(
  { screen: '/local', orderId: 'ORD-771', discount: 99 },
  null,
  2
);
const SAMPLE_PAYLOAD_PUSH = JSON.stringify(
  { screen: '/push', promoCode: 'EATGOOD99' },
  null,
  2
);

export default function PushScreen() {
  const router = useRouter();
  const { lastNotification } = useNotificationLog();
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [expoPushToken, setExpoPushToken] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [apiResponse, setApiResponse] = useState<string>('');
  const [copiedLabel, setCopiedLabel] = useState<string>('');

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // 1.2 RETRIEVE PUSH TOKEN
  const handleGetToken = async () => {
    setIsLoading(true);
    setErrorMessage('');
    setStatusMessage('Memeriksa perangkat dan izin notifikasi...');

    try {
      const result = await fetchDevicePushToken();
      if (result.token) {
        setExpoPushToken(result.token);
        setStatusMessage('Token berhasil diperoleh.');
        Alert.alert('Berhasil', 'Push token siap digunakan.');
      } else {
        setStatusMessage('');
        setErrorMessage(result.error ?? 'Gagal mengambil Expo Push Token.');
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      setStatusMessage('');
      setErrorMessage(msg);
      Alert.alert('Error', msg);
    } finally {
      setIsLoading(false);
    }
  };

  // 1.3 COPY HELPER VIA EXPO-CLIPBOARD
  const copyText = async (value: string, label: string) => {
    if (!value) return;
    try {
      await Clipboard.setStringAsync(value);
      setCopiedLabel(label);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => setCopiedLabel(''), 2500);
      Alert.alert('Disalin', `${label} disalin ke clipboard.`);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      Alert.alert('Gagal Menyalin', msg);
    }
  };

  // 1.4 OPTIONAL TEST: HTTP POST TO EXPO PUSH API (MATERI 3.5)
  const handleSendTestPush = async () => {
    if (!expoPushToken) {
      Alert.alert('Belum ada token', 'Ambil Expo Push Token terlebih dahulu.');
      return;
    }

    setIsSending(true);
    setApiResponse('');
    const result = await sendTestPushViaExpoApi(
      expoPushToken,
      'Uji Push Notification',
      'Ketuk notifikasi ini untuk membuka halaman Notifikasi Lokal.',
      { screen: '/local', orderId: 'ORD-771', discount: 99 }
    );
    setIsSending(false);

    if (result.ok) {
      setApiResponse(JSON.stringify(result.ticket, null, 2));
      Alert.alert('Terkirim', 'Permintaan push dikirim ke Expo Push API.');
    } else {
      setApiResponse(
        result.ticket
          ? JSON.stringify(result.ticket, null, 2)
          : result.error ?? 'Gagal mengirim push.'
      );
      Alert.alert('Gagal', result.error ?? 'Terjadi kesalahan saat memanggil Expo Push API.');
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
        <Text style={styles.topTitle}>Push Notification</Text>
        <View style={styles.topSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Section 1: Token */}
        <Text style={styles.sectionTitle}>Expo Push Token</Text>
        <View style={styles.card}>
          <View style={styles.codeBox}>
            <Text
              style={[styles.codeText, !expoPushToken && styles.placeholderText]}
              selectable
            >
              {expoPushToken || 'Belum ada token. Tekan tombol di bawah pada perangkat fisik.'}
            </Text>
          </View>

          {statusMessage ? (
            <View style={styles.successBox}>
              <Text style={styles.successText}>{statusMessage}</Text>
            </View>
          ) : null}

          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <Pressable
            style={({ pressed }) => [
              styles.primaryBtn,
              isLoading && styles.disabledBtn,
              pressed && !isLoading && styles.pressed,
            ]}
            onPress={handleGetToken}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.primaryBtnText}>Daftarkan & Ambil Push Token</Text>
            )}
          </Pressable>

          {expoPushToken ? (
            <Pressable
              style={({ pressed }) => [styles.secondaryBtn, styles.noMb, pressed && styles.pressed]}
              onPress={() => copyText(expoPushToken, 'Token')}
            >
              <Text style={styles.secondaryBtnText}>
                {copiedLabel === 'Token' ? 'Token disalin!' : 'Salin Token'}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* Section 2: Expo Push API */}
        <Text style={styles.sectionTitle}>Uji Kirim via Expo Push API</Text>
        <View style={styles.card}>
          <Text style={styles.cardNote}>
            Mengirim HTTP POST ke https://exp.host/--/api/v2/push/send menggunakan token aktif.
          </Text>

          <Pressable
            style={({ pressed }) => [
              styles.secondaryBtn,
              styles.noMb,
              (!expoPushToken || isSending) && styles.disabledBtn,
              pressed && expoPushToken && !isSending && styles.pressed,
            ]}
            onPress={handleSendTestPush}
            disabled={!expoPushToken || isSending}
          >
            {isSending ? (
              <ActivityIndicator color="#111827" size="small" />
            ) : (
              <Text style={styles.secondaryBtnText}>Kirim Uji Push via Expo API</Text>
            )}
          </Pressable>

          {apiResponse ? (
            <View style={[styles.codeBox, styles.mt12]}>
              <Text style={styles.codeText} selectable>
                {apiResponse}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Section 3: Sample Payloads */}
        <Text style={styles.sectionTitle}>Contoh Payload (expo.dev/notifications)</Text>
        <View style={styles.card}>
          <View style={styles.payloadHeader}>
            <Text style={styles.payloadLabel}>Arahkan ke /local</Text>
            <Pressable onPress={() => copyText(SAMPLE_PAYLOAD_LOCAL, 'Payload /local')}>
              <Text style={styles.copyLink}>
                {copiedLabel === 'Payload /local' ? 'Tersalin' : 'Salin'}
              </Text>
            </Pressable>
          </View>
          <View style={[styles.codeBox, styles.mb14]}>
            <Text style={styles.codeText} selectable>
              {SAMPLE_PAYLOAD_LOCAL}
            </Text>
          </View>

          <View style={styles.payloadHeader}>
            <Text style={styles.payloadLabel}>Arahkan ke /push</Text>
            <Pressable onPress={() => copyText(SAMPLE_PAYLOAD_PUSH, 'Payload /push')}>
              <Text style={styles.copyLink}>
                {copiedLabel === 'Payload /push' ? 'Tersalin' : 'Salin'}
              </Text>
            </Pressable>
          </View>
          <View style={styles.codeBox}>
            <Text style={styles.codeText} selectable>
              {SAMPLE_PAYLOAD_PUSH}
            </Text>
          </View>
        </View>

        {/* Section 4: Last Payload */}
        <Text style={styles.sectionTitle}>Payload Terakhir Diterima</Text>
        <View style={styles.card}>
          <View style={styles.codeBox}>
            <Text
              style={[styles.codeText, !lastNotification && styles.placeholderText]}
              selectable
            >
              {lastNotification
                ? JSON.stringify(
                    {
                      source: lastNotification.source,
                      timestamp: lastNotification.timestamp,
                      title: lastNotification.title,
                      data: lastNotification.data,
                    },
                    null,
                    2
                  )
                : 'Belum ada payload notifikasi masuk pada sesi ini.'}
            </Text>
          </View>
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
    padding: 16,
    marginBottom: 20,
  },
  cardNote: {
    fontSize: 13,
    lineHeight: 18,
    color: '#6B7280',
    marginBottom: 14,
  },
  codeBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 12,
  },
  codeText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#1F2937',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  placeholderText: {
    color: '#9CA3AF',
    fontFamily: undefined,
  },
  successBox: {
    marginTop: 10,
    backgroundColor: '#ECFDF5',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    padding: 10,
  },
  successText: {
    fontSize: 12.5,
    color: '#065F46',
    lineHeight: 18,
  },
  errorBox: {
    marginTop: 10,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 10,
  },
  errorText: {
    fontSize: 12.5,
    color: '#B91C1C',
    lineHeight: 18,
  },
  primaryBtn: {
    backgroundColor: '#2563EB',
    height: 45,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryBtn: {
    backgroundColor: '#F3F4F6',
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginTop: 10,
    marginBottom: 10,
  },
  secondaryBtnText: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '600',
  },
  disabledBtn: {
    opacity: 0.5,
  },
  payloadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  payloadLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  copyLink: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
  },
  mb14: {
    marginBottom: 14,
  },
  mt12: {
    marginTop: 12,
  },
  noMb: {
    marginBottom: 0,
  },
  pressed: {
    opacity: 0.75,
  },
});
