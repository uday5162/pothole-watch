import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Share,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';

const COLORS = {
  primary: '#7C3AED',
  bg: '#F8FAFC',
  card: '#FFFFFF',
  text: '#1E293B',
  muted: '#64748B',
  success: '#16A34A',
  danger: '#DC2626',
  rank: '#EA580C',
};

type Tab = 'most' | 'fixRate';

export default function CityRankingsScreen() {
  const navigation = useNavigation<any>();
  const { cityRankings } = useApp();
  const [tab, setTab] = useState<Tab>('most');

  const sortedByPotholes = [...cityRankings].sort((a, b) => a.rank - b.rank);
  const sortedByFixRate = [...cityRankings].sort((a, b) => b.fixVelocity - a.fixVelocity);

  const list = tab === 'most' ? sortedByPotholes : sortedByFixRate;
  const top3 = list.slice(0, 3);

  const shareRankings = async () => {
    const title = tab === 'most' ? 'Most potholes by city' : 'Best fix rate by city';
    const lines = list.slice(0, 5).map((c, i) => `${i + 1}. ${c.cityName} (${c.pincode})`);
    const message = `PotholeWatch – ${title}\n${lines.join('\n')}\nTrack and report with PotholeWatch!`;
    try {
      await Share.share({ message, title: 'PotholeWatch Rankings' });
    } catch (_) {}
  };

  const progress = (c: { fixed: number; totalPotholes: number }) =>
    Math.round((c.fixed / c.totalPotholes) * 100);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>City Rankings</Text>
          <Text style={styles.subtitle}>Pincode-wise pothole tracking</Text>
        </View>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, tab === 'most' && styles.tabActive]}
          onPress={() => setTab('most')}
        >
          <Text style={styles.tabIcon}>📍</Text>
          <Text style={[styles.tabText, tab === 'most' && styles.tabTextActive]}>
            Most Potholes
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'fixRate' && styles.tabActive]}
          onPress={() => setTab('fixRate')}
        >
          <Text style={styles.tabIcon}>📈</Text>
          <Text style={[styles.tabText, tab === 'fixRate' && styles.tabTextActive]}>
            Best Fix Rate
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionTitle}>
          {tab === 'most' ? 'Top 3 Cities with Most Potholes' : 'Fix Velocity Rankings'}
        </Text>
        <View style={styles.top3}>
          {top3.map((c, i) => (
            <View
              key={c.pincode}
              style={[
                styles.top3Card,
                i === 0 && styles.top3CardFirst,
              ]}
            >
              <Text style={styles.medal}>{i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}</Text>
              <Text style={styles.top3Rank}>{i + 1}</Text>
              <Text style={styles.top3City}>{c.cityName}</Text>
              <Text style={styles.top3Pincode}>{c.pincode}</Text>
              <View style={[styles.top3Pill, i === 0 && styles.top3PillFirst]}>
                <Text style={styles.top3PillText}>{c.totalPotholes}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle2}>All City Rankings</Text>
          <TouchableOpacity onPress={shareRankings}>
            <Text style={styles.shareText}>Share</Text>
          </TouchableOpacity>
        </View>

        {list.map((c, index) => (
          <View key={c.pincode} style={styles.cityCard}>
            <Text style={[styles.rankNum, index === 0 && styles.rankNumFirst]}>
              #{index + 1}
            </Text>
            <View style={styles.cityCardBody}>
              <Text style={styles.cityName}>{c.cityName}</Text>
              <Text style={styles.cityPincode}>{c.pincode}</Text>
              <View style={styles.totalPill}>
                <Text style={styles.totalPillText}>{c.totalPotholes} Total</Text>
              </View>
              <View style={styles.statusRow}>
                <View style={styles.statusBox}>
                  <Text style={styles.statusLabel}>Reported</Text>
                  <Text style={styles.statusValRed}>{c.reported}</Text>
                </View>
                <View style={[styles.statusBox, styles.statusBoxBlue]}>
                  <Text style={styles.statusLabel}>In Progress</Text>
                  <Text style={styles.statusValBlue}>{c.inProgress}</Text>
                </View>
                <View style={[styles.statusBox, styles.statusBoxGreen]}>
                  <Text style={styles.statusLabel}>Fixed</Text>
                  <Text style={styles.statusValGreen}>{c.fixed}</Text>
                </View>
              </View>
              <View style={styles.metricsRow}>
                <Text style={styles.metric}>📈 {c.fixVelocity}/week fix rate</Text>
                <Text style={styles.metric}>🕐 {c.avgFixTime} days avg fix time</Text>
              </View>
              <View style={styles.progressRow}>
                <View style={styles.progressBg}>
                  <View
                    style={[styles.progressFill, { width: `${progress(c)}%` }]}
                  />
                </View>
                <Text style={styles.progressPct}>{progress(c)}%</Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 48 : 32,
    paddingBottom: 16,
    paddingHorizontal: 16,
    gap: 12,
  },
  backBtn: { padding: 8 },
  backArrow: { fontSize: 24, color: '#fff' },
  title: { fontSize: 20, fontWeight: '700', color: '#fff' },
  subtitle: { fontSize: 12, color: 'rgba(255,255,255,0.9)' },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  tabActive: { backgroundColor: '#E2E8F0' },
  tabIcon: { fontSize: 16 },
  tabText: { fontSize: 14, fontWeight: '600', color: COLORS.muted },
  tabTextActive: { color: COLORS.text },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  top3: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    alignItems: 'flex-end',
  },
  top3Card: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 12,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  top3CardFirst: { borderColor: COLORS.rank, borderWidth: 2 },
  medal: { fontSize: 28, marginBottom: 4 },
  top3Rank: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  top3City: { fontSize: 12, fontWeight: '600', color: COLORS.text },
  top3Pincode: { fontSize: 11, color: COLORS.muted },
  top3Pill: {
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COLORS.text,
  },
  top3PillFirst: { backgroundColor: COLORS.danger },
  top3PillText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle2: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  shareText: { fontSize: 14, color: COLORS.primary, fontWeight: '600' },
  cityCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  rankNum: {
    width: 44,
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.muted,
    padding: 12,
    paddingTop: 14,
  },
  rankNumFirst: { color: COLORS.rank },
  cityCardBody: { flex: 1, padding: 12, paddingLeft: 0 },
  cityName: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  cityPincode: { fontSize: 13, color: COLORS.muted },
  totalPill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.danger,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 6,
  },
  totalPillText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  statusRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  statusBox: {
    flex: 1,
    backgroundColor: '#FEE2E2',
    padding: 6,
    borderRadius: 6,
  },
  statusBoxBlue: { backgroundColor: '#DBEAFE' },
  statusBoxGreen: { backgroundColor: '#DCFCE7' },
  statusLabel: { fontSize: 10, color: COLORS.muted },
  statusValRed: { fontSize: 14, fontWeight: '700', color: COLORS.danger },
  statusValBlue: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  statusValGreen: { fontSize: 14, fontWeight: '700', color: COLORS.success },
  metricsRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  metric: { fontSize: 12, color: COLORS.text },
  progressRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 8 },
  progressBg: {
    flex: 1,
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.success,
    borderRadius: 4,
  },
  progressPct: { fontSize: 12, fontWeight: '600', color: COLORS.text },
});
