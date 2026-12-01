import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Linking,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScreenHeader } from '../../src/components/ui/screen-header';
import { useTranslations } from '../../src/hooks/useAccessibility';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

const APP_VERSION  = '0.1.0';
const EXPO_SDK     = '57';
const BUILT_FOR    = 'Bocaue, Bulacan, Philippines';

// ─── Emergency categories ─────────────────────────────────────────────────────

const CATEGORIES: { label: string; icon: IoniconName; color: string }[] = [
  { label: 'Medical',    icon: 'pulse',       color: '#DC2626' },
  { label: 'Road',       icon: 'car-sport',   color: '#EA580C' },
  { label: 'Flood',      icon: 'water',       color: '#2563EB' },
  { label: 'Fire',       icon: 'flame',       color: '#EA580C' },
  { label: 'Rescue',     icon: 'hand-left',   color: '#7C3AED' },
  { label: 'Industrial', icon: 'warning',     color: '#D97706' },
  { label: 'Debris',     icon: 'layers',      color: '#6B7280' },
  { label: 'Other',      icon: 'alert-circle',color: '#0D6053' },
];

// ─── Bocaue operational facts ─────────────────────────────────────────────────

const COVERAGE_FACTS: { icon: IoniconName; text: string }[] = [
  { icon: 'water-outline',       text: 'River critical level: 11.50 m — triggers mandatory evacuation' },
  { icon: 'home-outline',        text: 'Flood-prone barangays: Lolomboy, Bunlo, Igulot, Bambang' },
  { icon: 'warning-outline',     text: 'Fireworks industry zone: Bundukan, Biñang 1st — high industrial risk' },
  { icon: 'car-outline',         text: 'High-traffic corridors: MacArthur Highway, NLEX Interchange, Gov. F. Halili Ave.' },
  { icon: 'shield-outline',      text: 'Multi-agency partner: BFP Bureau of Fire Protection (MOD-34)' },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionLabel({ title }: { title: string }) {
  return <Text style={styles.sectionLabel}>{title}</Text>;
}

function InfoRow({
  icon, text, last,
}: {
  icon: IoniconName; text: string; last?: boolean;
}) {
  return (
    <View style={[styles.infoRow, !last && styles.infoRowDivider]}>
      <View style={styles.infoIconWrap}>
        <Ionicons name={icon} size={16} color="#0D6053" />
      </View>
      <Text style={styles.infoText}>{text}</Text>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function AboutScreen() {
  const t      = useTranslations();
  const router = useRouter();

  return (
    <View style={styles.root}>
      <ScreenHeader title={t.profile.about} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >

        {/* ── Hero ──────────────────────────────────────────────────────── */}
        <View style={styles.heroCard}>
          <Image
            source={require('../../assets/icons/agap-icon.png')}
            style={styles.heroLogo}
            resizeMode="contain"
          />
          <Text style={styles.heroName}>AGAP</Text>
          <Text style={styles.heroTagline}>
            GPS-Based Mobile Emergency Alert System
          </Text>
          <Text style={styles.heroSubTagline}>
            Immediate Dispatch · Bocaue, Bulacan
          </Text>
          <View style={styles.versionBadge}>
            <Ionicons name="code-slash-outline" size={12} color="#0D6053" style={{ marginRight: 5 }} />
            <Text style={styles.versionBadgeText}>Version {APP_VERSION}</Text>
            <View style={styles.versionDot} />
            <Text style={styles.versionBadgeText}>Expo SDK {EXPO_SDK}</Text>
          </View>
        </View>

        {/* ── Mission ───────────────────────────────────────────────────── */}
        <View style={styles.missionCard}>
          <View style={styles.missionIconWrap}>
            <Ionicons name="shield-checkmark" size={20} color="#0D6053" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.missionTitle}>Our Mission</Text>
            <Text style={styles.missionBody}>
              Reduce the time and informational gap between when an emergency
              occurs and when the right responders are moving toward it with
              the correct information. AGAP complements — never replaces —
              911 and MDRRMO hotlines.
            </Text>
          </View>
        </View>

        {/* ── Emergency types ───────────────────────────────────────────── */}
        <SectionLabel title="EMERGENCY TYPES COVERED" />
        <View style={styles.categoryGrid}>
          {CATEGORIES.map((cat) => (
            <View key={cat.label} style={styles.categoryChip}>
              <View style={[styles.categoryIconCircle, { backgroundColor: `${cat.color}15` }]}>
                <Ionicons name={cat.icon} size={18} color={cat.color} />
              </View>
              <Text style={styles.categoryLabel}>{cat.label}</Text>
            </View>
          ))}
        </View>

        {/* ── Service coverage ──────────────────────────────────────────── */}
        <SectionLabel title="SERVICE AREA" />
        <View style={styles.group}>
          <View style={styles.coverageHeader}>
            <View style={styles.coverageIconWrap}>
              <Ionicons name="location" size={18} color="#DC2626" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.coverageTitle}>Municipality of Bocaue</Text>
              <Text style={styles.coverageSub}>Bulacan, Philippines · Central Luzon</Text>
            </View>
          </View>
          <View style={styles.coverageDivider} />
          {COVERAGE_FACTS.map((fact, i) => (
            <InfoRow
              key={i}
              icon={fact.icon}
              text={fact.text}
              last={i === COVERAGE_FACTS.length - 1}
            />
          ))}
        </View>

        {/* ── How AGAP works ────────────────────────────────────────────── */}
        <SectionLabel title="HOW IT WORKS" />
        <View style={styles.group}>
          <StepRow
            number="1"
            title="Trigger an SOS"
            body="Press the SOS button — AGAP captures your GPS coordinates and sends an alert to the MDRRMO Operations Center within seconds."
          />
          <StepRow
            number="2"
            title="Dispatch"
            body="A dispatcher reviews your location, incident type, and medical profile, then assigns the nearest available responder."
          />
          <StepRow
            number="3"
            title="Track & Update"
            body="Follow the responder live on your screen. You receive status updates at every stage until the incident is closed."
            last
          />
        </View>

        {/* ── Operated by ───────────────────────────────────────────────── */}
        <SectionLabel title="OPERATED BY" />
        <View style={styles.operatorCard}>
          <View style={styles.operatorRow}>
            <View style={styles.operatorIconWrap}>
              <Ionicons name="business" size={20} color="#0D6053" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.operatorName}>Bocaue MDRRMO</Text>
              <Text style={styles.operatorSub}>
                Municipal Disaster Risk Reduction and Management Office
              </Text>
            </View>
          </View>
          <View style={styles.operatorDivider} />
          <InfoRow icon="location-outline"  text="Bocaue Municipal Hall, Bocaue, Bulacan" />
          <InfoRow icon="call-outline"      text="+63 (44) 691-1830" />
          <InfoRow icon="shield-checkmark-outline" text="LGU Operations Center — 24/7 Dispatch" last />
        </View>

        {/* ── Legal ─────────────────────────────────────────────────────── */}
        <SectionLabel title="LEGAL & PRIVACY" />
        <View style={styles.group}>
          <TouchableOpacity
            style={[styles.legalRow, styles.legalRowDivider]}
            activeOpacity={0.65}
            onPress={() => router.push('/profile/privacy' as never)}
            accessibilityRole="button"
          >
            <Ionicons name="lock-closed-outline" size={18} color="#0D6053" style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.legalLabel}>Privacy Policy & Data Rights</Text>
              <Text style={styles.legalSub}>Manage consent, view access log, export your data</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#C4C9D1" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.legalRow}
            activeOpacity={0.65}
            onPress={() =>
              Linking.openURL('https://www.dilg.gov.ph/').catch(() => {})
            }
            accessibilityRole="link"
          >
            <Ionicons name="document-text-outline" size={18} color="#0D6053" style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.legalLabel}>Data Privacy Act of 2012</Text>
              <Text style={styles.legalSub}>Republic Act 10173 — National Privacy Commission</Text>
            </View>
            <Ionicons name="open-outline" size={15} color="#C4C9D1" />
          </TouchableOpacity>
        </View>

        {/* ── Important notice ──────────────────────────────────────────── */}
        <View style={styles.noticeCard}>
          <Ionicons name="information-circle" size={18} color="#B45309" style={{ marginRight: 10, flexShrink: 0, marginTop: 1 }} />
          <Text style={styles.noticeText}>
            <Text style={styles.noticeBold}>AGAP is not a replacement for emergency services. </Text>
            Always call{' '}
            <Text style={styles.noticeHighlight}>911</Text>
            {' '}or the{' '}
            <Text style={styles.noticeHighlight}>MDRRMO hotline</Text>
            {' '}in a life-threatening situation. AGAP is a supplemental
            reporting and dispatch coordination tool for Bocaue residents.
          </Text>
        </View>

        {/* ── Footer ────────────────────────────────────────────────────── */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>AGAP · {BUILT_FOR}</Text>
          <Text style={styles.footerSub}>Version {APP_VERSION} · Expo SDK {EXPO_SDK}</Text>
          <Text style={styles.footerSub}>Bocaue MDRRMO · LGU Operations Center</Text>
        </View>

      </ScrollView>
    </View>
  );
}

// ─── Step row ────────────────────────────────────────────────────────────────

function StepRow({
  number, title, body, last,
}: {
  number: string; title: string; body: string; last?: boolean;
}) {
  return (
    <View style={[styles.stepRow, !last && styles.stepRowDivider]}>
      <View style={styles.stepNumber}>
        <Text style={styles.stepNumberText}>{number}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepBody}>{body}</Text>
      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F3F6F5' },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 48, gap: 0 },

  sectionLabel: {
    fontSize: 11, fontWeight: '800', color: '#71817A',
    textTransform: 'uppercase', letterSpacing: 1.05,
    marginBottom: 9, marginLeft: 3, marginTop: 20,
  },

  // ── Card group ───────────────────────────────────────────────────────────────
  group: {
    backgroundColor: '#FFFFFF', borderRadius: 17, marginBottom: 4,
    borderWidth: 1, borderColor: '#E1E8E5', overflow: 'hidden',
    ...Platform.select({
      ios:     { shadowColor: '#183A31', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.04, shadowRadius: 10 },
      android: { elevation: 1 },
    }),
  },

  // ── Hero ─────────────────────────────────────────────────────────────────────
  heroCard: {
    backgroundColor: '#FFFFFF', borderRadius: 20,
    padding: 28, alignItems: 'center',
    borderWidth: 1, borderColor: '#E1E8E5',
    ...Platform.select({
      ios:     { shadowColor: '#183A31', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12 },
      android: { elevation: 2 },
    }),
  },
  heroLogo:       { width: 180, height: 44, marginBottom: 18 },
  heroName:       { fontSize: 32, fontWeight: '900', color: '#0D6053', letterSpacing: -0.8, marginBottom: 4 },
  heroTagline:    { fontSize: 15, fontWeight: '700', color: '#1F302A', textAlign: 'center', lineHeight: 22, marginBottom: 4 },
  heroSubTagline: { fontSize: 13, color: '#71817A', fontWeight: '600', textAlign: 'center', marginBottom: 18 },
  versionBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#EEF6F2', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 7,
    borderWidth: 1, borderColor: '#C5DDD6',
  },
  versionBadgeText: { fontSize: 12, fontWeight: '700', color: '#0D6053' },
  versionDot:       { width: 4, height: 4, borderRadius: 2, backgroundColor: '#9FC9B8', marginHorizontal: 8 },

  // ── Mission ──────────────────────────────────────────────────────────────────
  missionCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    backgroundColor: '#EEF6F2', borderRadius: 17,
    padding: 16, marginTop: 20,
    borderWidth: 1, borderColor: '#C5DDD6',
  },
  missionIconWrap: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
    ...Platform.select({
      ios:     { shadowColor: '#0D6053', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
      android: { elevation: 1 },
    }),
  },
  missionTitle: { fontSize: 14, fontWeight: '800', color: '#0D6053', marginBottom: 6 },
  missionBody:  { fontSize: 14, color: '#2D4A3E', lineHeight: 21 },

  // ── Category grid ────────────────────────────────────────────────────────────
  categoryGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 10,
    marginBottom: 4,
  },
  categoryChip: {
    width: '22%', flexGrow: 1,
    backgroundColor: '#FFFFFF', borderRadius: 14,
    paddingVertical: 12, paddingHorizontal: 8,
    alignItems: 'center', gap: 8,
    borderWidth: 1, borderColor: '#E1E8E5',
  },
  categoryIconCircle: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
  },
  categoryLabel: { fontSize: 11, fontWeight: '700', color: '#1F302A', textAlign: 'center' },

  // ── Coverage card ────────────────────────────────────────────────────────────
  coverageHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 14, paddingVertical: 14,
  },
  coverageIconWrap: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: '#FDEBE8', alignItems: 'center', justifyContent: 'center',
  },
  coverageTitle: { fontSize: 15, fontWeight: '800', color: '#1F302A' },
  coverageSub:   { fontSize: 12, color: '#71817A', marginTop: 2 },
  coverageDivider: { height: 1, backgroundColor: '#EEF2F0', marginHorizontal: 14 },

  // ── Info rows ────────────────────────────────────────────────────────────────
  infoRow: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    paddingHorizontal: 14, paddingVertical: 12,
  },
  infoRowDivider: { borderBottomWidth: 1, borderBottomColor: '#EEF2F0' },
  infoIconWrap: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: '#EEF6F2', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0, marginTop: 1,
  },
  infoText: { flex: 1, fontSize: 13, color: '#374151', lineHeight: 19, fontWeight: '500' },

  // ── Step rows ────────────────────────────────────────────────────────────────
  stepRow: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 14,
    paddingHorizontal: 14, paddingVertical: 14,
  },
  stepRowDivider: { borderBottomWidth: 1, borderBottomColor: '#EEF2F0' },
  stepNumber: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: '#0D6053', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0, marginTop: 1,
  },
  stepNumberText: { fontSize: 14, fontWeight: '900', color: '#FFFFFF' },
  stepTitle:      { fontSize: 14, fontWeight: '800', color: '#1F302A', marginBottom: 4 },
  stepBody:       { fontSize: 13, color: '#4B5563', lineHeight: 19 },

  // ── Operator card ────────────────────────────────────────────────────────────
  operatorCard: {
    backgroundColor: '#FFFFFF', borderRadius: 17,
    borderWidth: 1, borderColor: '#E1E8E5', overflow: 'hidden',
    ...Platform.select({
      ios:     { shadowColor: '#183A31', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.04, shadowRadius: 10 },
      android: { elevation: 1 },
    }),
  },
  operatorRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 14, paddingVertical: 14,
  },
  operatorIconWrap: {
    width: 42, height: 42, borderRadius: 13,
    backgroundColor: '#EEF6F2', alignItems: 'center', justifyContent: 'center',
  },
  operatorName:    { fontSize: 15, fontWeight: '800', color: '#1F302A' },
  operatorSub:     { fontSize: 12, color: '#71817A', lineHeight: 17, marginTop: 2 },
  operatorDivider: { height: 1, backgroundColor: '#EEF2F0', marginHorizontal: 14 },

  // ── Legal rows ───────────────────────────────────────────────────────────────
  legalRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 14,
  },
  legalRowDivider: { borderBottomWidth: 1, borderBottomColor: '#EEF2F0' },
  legalLabel:      { fontSize: 14, fontWeight: '700', color: '#1F302A' },
  legalSub:        { fontSize: 11, color: '#7C8983', marginTop: 3, lineHeight: 15 },

  // ── Notice card ──────────────────────────────────────────────────────────────
  noticeCard: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: '#FFFBEB', borderRadius: 14,
    padding: 14, marginTop: 20,
    borderWidth: 1, borderColor: '#FDE68A',
  },
  noticeText:      { flex: 1, fontSize: 13, color: '#78601A', lineHeight: 20 },
  noticeBold:      { fontWeight: '800' },
  noticeHighlight: { fontWeight: '700', color: '#B45309' },

  // ── Footer ───────────────────────────────────────────────────────────────────
  footer: {
    alignItems: 'center', paddingTop: 28, gap: 4,
  },
  footerText: { fontSize: 13, fontWeight: '800', color: '#71817A', letterSpacing: 0.3 },
  footerSub:  { fontSize: 11, color: '#97A49E', fontWeight: '600', letterSpacing: 0.5 },
});
