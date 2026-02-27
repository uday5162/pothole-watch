import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import type { Pothole, ReportStatusFilter } from '../types';

const COLORS = {
  primary: '#2563EB',
  bg: '#F8FAFC',
  card: '#FFFFFF',
  text: '#1E293B',
  muted: '#64748B',
  success: '#16A34A',
  warning: '#EA580C',
  blue: '#2563EB',
};

const TABS: { key: ReportStatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'reported', label: 'Reported' },
  { key: 'acknowledged', label: "Ack'd" },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'fixed', label: 'Fixed' },
];

export default function MyReportsScreen() {
  const navigation = useNavigation<any>();
  const { potholes } = useApp();
  const [filter, setFilter] = useState<ReportStatusFilter>('all');

  const filtered =
    filter === 'all'
      ? potholes
      : potholes.filter((p) => p.status === filter);

  const counts = {
    reported: potholes.filter((p) => p.status === 'reported').length,
    acknowledged: potholes.filter((p) => p.status === 'acknowledged').length,
    'in-progress': potholes.filter((p) => p.status === 'in-progress').length,
    fixed: potholes.filter((p) => p.status === 'fixed').length,
  };

  const formatDate = (d: string) => {
    const [y, m, day] = d.split('-');
    return `${Number(m)}/${Number(day)}/${y}`;
  };

  const statusColor = (s: string) => {
    if (s === 'fixed') return COLORS.success;
    if (s === 'in-progress') return COLORS.blue;
    if (s === 'acknowledged') return COLORS.warning;
    return COLORS.muted;
  };

  const severityColor = (s: string) => {
    if (s === 'high') return '#DC2626';
    if (s === 'medium') return COLORS.text;
    return COLORS.muted;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>My Reports</Text>
          <Text style={styles.subtitle}>{potholes.length} total reports</Text>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.summaryScroll}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNum}>{counts.reported}</Text>
            <Text style={styles.summaryLabel}>Reported</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={[styles.summaryNum, { color: COLORS.warning }]}>{counts.acknowledged}</Text>
            <Text style={styles.summaryLabel}>Acknowledged</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={[styles.summaryNum, { color: COLORS.blue }]}>{counts['in-progress']}</Text>
            <Text style={styles.summaryLabel}>In Progress</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={[styles.summaryNum, { color: COLORS.success }]}>{counts.fixed}</Text>
            <Text style={styles.summaryLabel}>Fixed</Text>
          </View>
        </View>
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabsScroll}
        contentContainerStyle={styles.tabsContent}
      >
        {TABS.map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tab, filter === t.key && styles.tabActive]}
            onPress={() => setFilter(t.key)}
          >
            <Text style={[styles.tabText, filter === t.key && styles.tabTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {filtered.map((p) => (
          <ReportCard
            key={p.id}
            pothole={p}
            formatDate={formatDate}
            statusColor={statusColor}
            severityColor={severityColor}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function ReportCard({
  pothole,
  formatDate,
  statusColor,
  severityColor,
}: {
  pothole: Pothole;
  formatDate: (d: string) => string;
  statusColor: (s: string) => string;
  severityColor: (s: string) => string;
}) {
  const statusLabel =
    pothole.status === 'in-progress' ? 'In Progress' : pothole.status;

  return (
    <View style={styles.card}>
      <View style={styles.cardThumb}>
        <Text style={styles.cardThumbIcon}>{pothole.imageUrl ? '🖼' : '🕳'}</Text>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardLocation}>{pothole.location}</Text>
        <Text style={styles.cardPincode}>{pothole.pincode}</Text>
        <View style={styles.cardMeta}>
          <View style={[styles.pill, { backgroundColor: severityColor(pothole.severity) + '25' }]}>
            <Text style={[styles.pillText, { color: severityColor(pothole.severity) }]}>
              {pothole.severity}
            </Text>
          </View>
          <View style={[styles.pill, { backgroundColor: statusColor(pothole.status) + '25' }]}>
            <Text style={[styles.pillText, { color: statusColor(pothole.status) }]}>
              {statusLabel}
            </Text>
          </View>
        </View>
        {pothole.complaintNumber && (
          <Text style={styles.complaint}>Complaint: {pothole.complaintNumber}</Text>
        )}
        <Text style={styles.date}>Reported: {formatDate(pothole.reportedDate)}</Text>
        {pothole.fixedDate && (
          <Text style={styles.date}>Fixed: {formatDate(pothole.fixedDate)}</Text>
        )}
      </View>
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
  subtitle: { fontSize: 13, color: 'rgba(255,255,255,0.9)' },
  summaryScroll: { maxHeight: 80, backgroundColor: COLORS.card },
  summaryRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 10,
  },
  summaryCard: {
    minWidth: 72,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    alignItems: 'center',
  },
  summaryNum: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  summaryLabel: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  tabsScroll: { maxHeight: 44 },
  tabsContent: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 13, fontWeight: '600', color: COLORS.muted },
  tabTextActive: { color: '#fff' },
  list: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 32 },
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    marginBottom: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardThumb: {
    width: 72,
    height: 72,
    backgroundColor: '#E2E8F0',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardThumbIcon: { fontSize: 28 },
  cardBody: { flex: 1, marginLeft: 12 },
  cardLocation: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  cardPincode: { fontSize: 13, color: COLORS.muted },
  cardMeta: { flexDirection: 'row', gap: 8, marginTop: 6 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  pillText: { fontSize: 12, fontWeight: '600' },
  complaint: { fontSize: 12, color: COLORS.primary, marginTop: 6, fontWeight: '500' },
  date: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
});
