import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Share,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';

const COLORS = {
  primary: '#2563EB',
  bg: '#F8FAFC',
  card: '#FFFFFF',
  text: '#1E293B',
  muted: '#64748B',
  success: '#16A34A',
  warning: '#EA580C',
  danger: '#DC2626',
};

export default function DashboardScreen() {
  const navigation = useNavigation<any>();
  const { potholes, cityRankings } = useApp();

  const myReports = potholes;
  const fixedCount = myReports.filter((p) => p.status === 'fixed').length;
  const topCity = cityRankings[0];
  const recent = myReports.slice(0, 3);

  const handleShare = async () => {
    const message = topCity
      ? `${topCity.cityName} (${topCity.pincode}) has ${topCity.totalPotholes} potholes. Fix rate: ${topCity.fixVelocity}/week. Report potholes with PotholeWatch!`
      : 'Report potholes and track fixes with PotholeWatch!';
    try {
      await Share.share({
        message,
        title: 'PotholeWatch – City rankings',
      });
    } catch (_) {}
  };

  const formatDate = (d: string) => {
    const [y, m, day] = d.split('-');
    return `${Number(m)}/${Number(day)}/${y}`;
  };

  const statusColor = (s: string) => {
    if (s === 'fixed') return COLORS.success;
    if (s === 'in-progress') return COLORS.primary;
    return COLORS.muted;
  };

  const severityColor = (s: string) => {
    if (s === 'high') return COLORS.danger;
    if (s === 'medium') return COLORS.text;
    return COLORS.muted;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={styles.alertIcon}>⚠</Text>
          <Text style={styles.title}>PotholeWatch</Text>
        </View>
        <Text style={styles.tagline}>Report potholes. Track fixes. Make roads safer.</Text>
      </View>

      <TouchableOpacity
        style={styles.reportButton}
        onPress={() => navigation.navigate('ReportPothole')}
        activeOpacity={0.8}
      >
        <Text style={styles.reportButtonIcon}>📷</Text>
        <Text style={styles.reportButtonText}>Report a Pothole</Text>
      </TouchableOpacity>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📍</Text>
          <Text style={styles.statLabel}>Your Reports</Text>
          <Text style={styles.statValue}>{myReports.length}</Text>
          <Text style={styles.statSub}>Total submitted</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📈</Text>
          <Text style={styles.statLabel}>Fixed</Text>
          <Text style={styles.statValue}>{fixedCount}</Text>
          <Text style={styles.statSub}>Potholes resolved</Text>
        </View>
      </View>

      {topCity && (
        <TouchableOpacity style={styles.mostCard} onPress={handleShare} activeOpacity={0.9}>
          <View style={styles.mostLeft} />
          <View style={styles.mostContent}>
            <Text style={styles.mostTitle}>MOST POTHOLES</Text>
            <Text style={styles.mostCity}>{topCity.cityName}</Text>
            <Text style={styles.mostPincode}>{topCity.pincode}</Text>
            <Text style={styles.mostTotal}>{topCity.totalPotholes} total potholes</Text>
            <View style={styles.mostBadge}>
              <Text style={styles.mostBadgeText}>#1</Text>
            </View>
            <Text style={styles.mostVelocity}>{topCity.fixVelocity}/week fixed</Text>
          </View>
        </TouchableOpacity>
      )}

      <View style={styles.section}>
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Recent Reports</Text>
          <TouchableOpacity onPress={() => navigation.navigate('MyReports')}>
            <Text style={styles.viewAll}>View All</Text>
          </TouchableOpacity>
        </View>
        {recent.map((p) => (
          <View key={p.id} style={styles.reportCard}>
            <Text style={styles.reportLocation}>{p.location}</Text>
            <Text style={styles.reportPincode}>{p.pincode}</Text>
            <View style={styles.reportMeta}>
              <View style={[styles.pill, { backgroundColor: statusColor(p.status) + '20' }]}>
                <Text style={[styles.pillText, { color: statusColor(p.status) }]}>
                  {p.status === 'in-progress' ? 'in-progress' : p.status}
                </Text>
              </View>
              <View style={[styles.pill, { backgroundColor: severityColor(p.severity) + '20' }]}>
                <Text style={[styles.pillText, { color: severityColor(p.severity) }]}>
                  {p.severity}
                </Text>
              </View>
            </View>
            <Text style={styles.reportDate}>{formatDate(p.reportedDate)}</Text>
          </View>
        ))}
      </View>

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => navigation.navigate('CityRankings')}
        >
          <Text style={styles.tabIcon}>📈</Text>
          <Text style={styles.tabLabel}>City Rankings</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tabButton}
          onPress={() => navigation.navigate('MyReports')}
        >
          <Text style={styles.tabIcon}>📄</Text>
          <Text style={styles.tabLabel}>My Reports</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { paddingBottom: 24 },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 48 : 32,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  alertIcon: { fontSize: 24, color: '#fff' },
  title: { fontSize: 22, fontWeight: '700', color: '#fff' },
  tagline: { fontSize: 13, color: 'rgba(255,255,255,0.9)', marginTop: 4 },
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    marginHorizontal: 20,
    marginTop: -12,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  reportButtonIcon: { fontSize: 22 },
  reportButtonText: { fontSize: 17, fontWeight: '600', color: '#fff' },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: 20,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statIcon: { fontSize: 20, marginBottom: 4 },
  statLabel: { fontSize: 13, color: COLORS.muted, fontWeight: '500' },
  statValue: { fontSize: 28, fontWeight: '700', color: COLORS.text },
  statSub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  mostCard: {
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    overflow: 'hidden',
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  mostLeft: { width: 4, backgroundColor: COLORS.warning },
  mostContent: { flex: 1, padding: 16, position: 'relative' },
  mostTitle: { fontSize: 11, color: COLORS.muted, fontWeight: '600', letterSpacing: 0.5 },
  mostCity: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginTop: 4 },
  mostPincode: { fontSize: 14, color: COLORS.muted },
  mostTotal: { fontSize: 14, color: COLORS.text, marginTop: 4 },
  mostBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: COLORS.danger,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  mostBadgeText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  mostVelocity: { fontSize: 13, color: COLORS.success, marginTop: 8, fontWeight: '500' },
  section: { marginTop: 24, paddingHorizontal: 20 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  viewAll: { fontSize: 14, color: COLORS.primary, fontWeight: '600' },
  reportCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  reportLocation: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  reportPincode: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  reportMeta: { flexDirection: 'row', gap: 8, marginTop: 8 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  pillText: { fontSize: 12, fontWeight: '600' },
  reportDate: { fontSize: 12, color: COLORS.muted, marginTop: 6 },
  tabBar: {
    flexDirection: 'row',
    marginTop: 24,
    marginHorizontal: 20,
    gap: 12,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  tabIcon: { fontSize: 18 },
  tabLabel: { fontSize: 15, fontWeight: '600', color: '#fff' },
});
