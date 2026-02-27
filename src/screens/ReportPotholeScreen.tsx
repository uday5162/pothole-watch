import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
  Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { useApp } from '../context/AppContext';

const COLORS = {
  primary: '#2563EB',
  bg: '#F8FAFC',
  card: '#FFFFFF',
  text: '#1E293B',
  muted: '#64748B',
  success: '#16A34A',
  danger: '#DC2626',
};

type Step = 'camera' | 'confirm' | 'duplicate' | 'success';

export default function ReportPotholeScreen() {
  const navigation = useNavigation<any>();
  const [permission, requestPermission] = useCameraPermissions();
  const [locationPermission, setLocationPermission] = useState<boolean | null>(null);
  const [step, setStep] = useState<Step>('camera');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [severity, setSeverity] = useState<'low' | 'medium' | 'high'>('medium');
  const [loading, setLoading] = useState(false);
  const [nearbyExisting, setNearbyExisting] = useState<any[]>([]);
  const [complaintNumber, setComplaintNumber] = useState('');

  const { checkNearby, submitPothole, user } = useApp();

  useEffect(() => {
    if (step === 'confirm' && location) {
      reverseGeocode(location.lat, location.lng);
    }
  }, [step, location?.lat, location?.lng]);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationPermission(status === 'granted');
    })();
  }, []);

  const capturePhoto = async () => {
    if (!permission?.granted) {
      const r = await requestPermission();
      if (!r.granted) {
        Alert.alert('Camera access is needed to report a pothole.');
        return;
      }
    }
    // We use a placeholder "capture" since expo-camera CameraView doesn't expose takePictureAsync in the same way in SDK 55.
    // Use ImagePicker as fallback for actual photo capture so we don't block.
    const loc = await getCurrentLocation();
    if (loc) {
      setLocation(loc);
      setAddress(`Location ${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`);
      setPhotoUri('captured'); // Placeholder; in production use expo-image-picker or camera ref
      setStep('confirm');
    } else {
      Alert.alert('Location required', 'Please enable location to geo-tag the pothole.');
    }
  };

  const getCurrentLocation = async (): Promise<{ lat: number; lng: number } | null> => {
    if (locationPermission === false) return null;
    try {
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      return {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      };
    } catch {
      return null;
    }
  };

  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      const results = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      if (results[0]) {
        const r = results[0];
        const parts = [r.street, r.district, r.city, r.region].filter(Boolean);
        setAddress(parts.join(', ') || `Lat ${lat.toFixed(4)}, Lng ${lng.toFixed(4)}`);
        if (r.postalCode) setPincode(r.postalCode);
      }
    } catch (_) {}
  };

  const checkDuplicateAndSubmit = async () => {
    if (!location) return;
    setLoading(true);
    try {
      const nearby = await checkNearby(location.lat, location.lng);
      if (nearby.length > 0) {
        setNearbyExisting(nearby);
        setStep('duplicate');
        setLoading(false);
        return;
      }
      await doSubmit();
    } catch (e) {
      Alert.alert('Error', (e as Error).message);
    }
    setLoading(false);
  };

  const doSubmit = async () => {
    if (!location) return;
    const locLabel = address.trim() || `Location ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`;
    const pin = pincode.trim() || '000000';
    try {
      const res = await submitPothole({
        location: locLabel,
        latitude: location.lat,
        longitude: location.lng,
        pincode: pin,
        severity,
        userId: user?.id,
      });
      setComplaintNumber(res.pothole.complaintNumber);
      setStep('success');
    } catch (e) {
      Alert.alert('Submit failed', (e as Error).message);
    }
  };

  const submitAnyway = async () => {
    setLoading(true);
    await doSubmit();
    setLoading(false);
  };

  if (step === 'camera') {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Report a Pothole</Text>
        </View>
        {!permission?.granted ? (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>Camera access needed</Text>
            <TouchableOpacity style={styles.btn} onPress={() => requestPermission()}>
              <Text style={styles.btnText}>Grant permission</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.cameraWrap}>
            <CameraView style={styles.camera} />
            <View style={styles.captureBar}>
              <TouchableOpacity
                style={styles.captureBtn}
                onPress={capturePhoto}
              >
                <Text style={styles.captureBtnText}>Capture & use location</Text>
              </TouchableOpacity>
              <Text style={styles.hint}>We'll use your GPS to geo-tag this report</Text>
            </View>
          </View>
        )}
      </View>
    );
  }

  if (step === 'confirm') {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.formContent}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setStep('camera')}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Confirm report</Text>
        </View>
        <View style={styles.form}>
          <Text style={styles.label}>Location (editable)</Text>
          <TextInput
            style={styles.input}
            value={address}
            onChangeText={setAddress}
            placeholder="Address or landmark"
            placeholderTextColor={COLORS.muted}
          />
          <Text style={styles.label}>Pincode</Text>
          <TextInput
            style={styles.input}
            value={pincode}
            onChangeText={setPincode}
            placeholder="6-digit pincode"
            placeholderTextColor={COLORS.muted}
            keyboardType="number-pad"
            maxLength={6}
          />
          <Text style={styles.label}>Severity</Text>
          <View style={styles.severityRow}>
            {(['low', 'medium', 'high'] as const).map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.severityBtn, severity === s && styles.severityBtnActive]}
                onPress={() => setSeverity(s)}
              >
                <Text style={[styles.severityText, severity === s && styles.severityTextActive]}>
                  {s}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 24 }} />
          ) : (
            <TouchableOpacity
              style={styles.submitBtn}
              onPress={checkDuplicateAndSubmit}
            >
              <Text style={styles.submitBtnText}>Submit report</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    );
  }

  if (step === 'duplicate') {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Similar pothole reported</Text>
        </View>
        <View style={styles.dupContent}>
          <Text style={styles.dupText}>
            We found {nearbyExisting.length} pothole(s) already reported within ~50m. You can still
            submit a new report if this is a different spot.
          </Text>
          {nearbyExisting.slice(0, 3).map((p) => (
            <View key={p.id} style={styles.dupCard}>
              <Text style={styles.dupLocation}>{p.location}</Text>
              <Text style={styles.dupPincode}>{p.pincode} · {p.status}</Text>
              {p.complaintNumber && (
                <Text style={styles.dupComplaint}>Complaint: {p.complaintNumber}</Text>
              )}
            </View>
          ))}
          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} />
          ) : (
            <>
              <TouchableOpacity style={styles.submitBtn} onPress={submitAnyway}>
                <Text style={styles.submitBtnText}>Submit anyway</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => navigation.goBack()}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  }

  // success
  return (
    <View style={styles.container}>
      <View style={styles.successContent}>
        <Text style={styles.successIcon}>✅</Text>
        <Text style={styles.successTitle}>Report submitted</Text>
        <Text style={styles.successMsg}>
          Official complaint has been raised on your behalf.
        </Text>
        {complaintNumber ? (
          <View style={styles.complaintBox}>
            <Text style={styles.complaintLabel}>Complaint number</Text>
            <Text style={styles.complaintValue}>{complaintNumber}</Text>
          </View>
        ) : null}
        <TouchableOpacity
          style={styles.submitBtn}
          onPress={() => navigation.navigate('Dashboard')}
        >
          <Text style={styles.submitBtnText}>Back to dashboard</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    paddingTop: Platform.OS === 'ios' ? 48 : 32,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backText: { fontSize: 16, color: COLORS.primary },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginTop: 4 },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  placeholderText: { fontSize: 16, color: COLORS.muted, marginBottom: 16 },
  cameraWrap: { flex: 1 },
  camera: { flex: 1 },
  captureBar: {
    padding: 20,
    backgroundColor: COLORS.card,
    alignItems: 'center',
  },
  captureBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  captureBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  hint: { fontSize: 12, color: COLORS.muted, marginTop: 8 },
  formContent: { paddingBottom: 32 },
  form: { padding: 16 },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  severityRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  severityBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
  },
  severityBtnActive: { backgroundColor: COLORS.primary },
  severityText: { fontSize: 14, fontWeight: '600', color: COLORS.muted },
  severityTextActive: { color: '#fff' },
  submitBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  secondaryBtn: {
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  secondaryBtnText: { color: COLORS.muted, fontSize: 16 },
  dupContent: { padding: 16 },
  dupText: { fontSize: 15, color: COLORS.text, marginBottom: 16 },
  dupCard: {
    backgroundColor: COLORS.card,
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  dupLocation: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  dupPincode: { fontSize: 13, color: COLORS.muted },
  dupComplaint: { fontSize: 12, color: COLORS.primary, marginTop: 4 },
  successContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  successIcon: { fontSize: 64, marginBottom: 16 },
  successTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  successMsg: { fontSize: 15, color: COLORS.muted, marginTop: 8, textAlign: 'center' },
  complaintBox: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#DCFCE7',
    borderRadius: 12,
    alignSelf: 'stretch',
  },
  complaintLabel: { fontSize: 12, color: COLORS.muted },
  complaintValue: { fontSize: 18, fontWeight: '700', color: COLORS.success, marginTop: 4 },
});
