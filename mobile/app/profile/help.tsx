import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Linking,
  Platform,
  Alert,
  LayoutAnimation,
  UIManager,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '../../src/components/ui/screen-header';
import { useTranslations } from '../../src/hooks/useAccessibility';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

// ─── Content ──────────────────────────────────────────────────────────────────

const FAQ_GETTING_STARTED: { q: string; a: string }[] = [
  {
    q: 'How do I report an emergency?',
    a: 'Open AGAP and press the red SOS button on the home screen. AGAP will capture your GPS location and send an alert to the Bocaue MDRRMO Operations Center. You can add a description and photo before or after sending.',
  },
  {
    q: 'What happens after I press SOS?',
    a: "Your alert goes straight to the MDRRMO dispatch dashboard. A dispatcher will acknowledge it, assess the situation, and assign the nearest available responder. You will receive real-time status updates and can track the responder's ETA.",
  },
  {
    q: 'How do I cancel a false alarm?',
    a: 'Open the incident from your Incident History, then tap "Cancel Incident." You will be asked for a reason. Cancelling promptly frees up resources for real emergencies — there is no penalty for accidental alerts.',
  },
  {
    q: 'Can I use AGAP if I am not a Bocaue resident?',
    a: 'Registration requires a Bocaue, Bulacan address. However, anyone inside Bocaue can submit a guest emergency report without signing in — just tap "Report Emergency Without Account" on the sign-in screen.',
  },
  {
    q: 'Is my location always being tracked?',
    a: 'No. AGAP only reads your GPS when you trigger an SOS or when a responder has been assigned to your active incident. Location sharing stops automatically when the incident is closed. It is never tracked in the background outside of an active emergency.',
  },
  {
    q: 'What is the SMS fallback?',
    a: 'If your data connection drops during an SOS, AGAP will offer to send your alert via SMS to the MDRRMO operations number. Your phone opens the Messages app pre-filled with your location and incident type — just press Send.',
  },
];

const FAQ_TROUBLESHOOTING: { q: string; a: string }[] = [
  {
    q: 'My SOS is not sending',
    a: 'Check that you have an active internet connection (Wi-Fi or mobile data). If the connection is poor, AGAP will offer an SMS fallback automatically. You can also call 911 or the MDRRMO hotline directly while AGAP retries.',
  },
  {
    q: 'GPS is not accurate or not found',
    a: 'Move to an open area away from tall buildings. Make sure Location permission is set to "While using the app" in your device settings. If the problem continues, tap "Enter location manually" on the incident form to type your address.',
  },
  {
    q: 'I cannot sign in to my account',
    a: 'Tap "Forgot password?" on the sign-in screen to reset via SMS code. If your account is locked after too many wrong attempts, wait 15 minutes and try again, or contact MDRRMO staff to reset it. You can still report emergencies as a guest while locked out.',
  },
  {
    q: 'Push notifications are not arriving',
    a: 'Open your device Settings → Apps → AGAP → Notifications and confirm they are enabled. Also check that Battery Saver or Do Not Disturb mode is not blocking AGAP. Restart the app after enabling notifications.',
  },
  {
    q: 'The map shows the wrong location',
    a: 'The map pin reflects the GPS coordinates captured at the moment you pressed SOS. If it is wrong, open the incident and tap "Correct location" to submit the right address. The dispatcher will see your correction immediately.',
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function openPhone(number: string) {
  Linking.openURL(`tel:${number}`).catch(() =>
    Alert.alert('Cannot open dialler', 'Please dial ' + number + ' manually.'),
  );
}

function openEmail(address: string) {
  Linking.openURL(`mailto:${address}`).catch(() =>
    Alert.alert('Cannot open email', 'Please email ' + address + ' manually.'),
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionLabel({ title }: { title: string }) {
  return <Text style={styles.sectionLabel}>{title}</Text>;
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);

  function toggle() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((v) => !v);
  }

  return (
    <View style={styles.faqItem}>
      <TouchableOpacity
        style={styles.faqHeader}
        onPress={toggle}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <Text style={styles.faqQuestion}>{q}</Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={16}
          color="#9CA3AF"
          style={{ flexShrink: 0, marginLeft: 10 }}
        />
      </TouchableOpacity>
      {open && (
        <View style={styles.faqBody}>
          <Text style={styles.faqAnswer}>{a}</Text>
        </View>
      )}
    </View>
  );
}

function ContactRow({
  icon, label, value, onPress, last,
}: {
  icon: IoniconName; label: string; value: string; onPress: () => void; last?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.contactRow, !last && styles.contactDivider]}
      onPress={onPress}
      activeOpacity={0.65}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
    >
      <View style={styles.contactIconWrap}>
        <Ionicons name={icon} size={18} color="#0D6053" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.contactLabel}>{label}</Text>
        <Text style={styles.contactValue}>{value}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#C4C9D1" />
    </TouchableOpacity>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function HelpScreen() {
  const t = useTranslations();

  return (
    <View style={styles.root}>
      <ScreenHeader title={t.profile.help} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >

        {/* ── Emergency hotlines (always visible — Rule 9) ───────────── */}
        <View style={styles.hotlineCard}>
          <View style={styles.hotlineCardHeader}>
            <View style={styles.hotlineIconWrap}>
              <Ionicons name="call" size={16} color="#DC2626" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.hotlineCardTitle}>Need help right now?</Text>
              <Text style={styles.hotlineCardSub}>
                AGAP complements — never replaces — these hotlines.
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.call911Btn}
            activeOpacity={0.85}
            onPress={() => openPhone('911')}
            accessibilityRole="button"
            accessibilityLabel="Call 911"
          >
            <Ionicons name="call" size={16} color="#FFFFFF" style={{ marginRight: 7 }} />
            <Text style={styles.call911Text}>Call 911 — National Emergency</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mdrrmoBtn}
            activeOpacity={0.85}
            onPress={() => openPhone('+6344691-1830')}
            accessibilityRole="button"
            accessibilityLabel="Call MDRRMO hotline"
          >
            <Ionicons name="shield-outline" size={16} color="#0D6053" style={{ marginRight: 7 }} />
            <Text style={styles.mdrrmoBtnText}>Bocaue MDRRMO Hotline</Text>
          </TouchableOpacity>
        </View>

        {/* ── Getting Started ────────────────────────────────────────── */}
        <SectionLabel title="GETTING STARTED" />
        <View style={styles.group}>
          {FAQ_GETTING_STARTED.map((item, i) => (
            <View key={i} style={i < FAQ_GETTING_STARTED.length - 1 ? styles.faqDivider : undefined}>
              <FaqItem q={item.q} a={item.a} />
            </View>
          ))}
        </View>

        {/* ── Troubleshooting ────────────────────────────────────────── */}
        <SectionLabel title="TROUBLESHOOTING" />
        <View style={styles.group}>
          {FAQ_TROUBLESHOOTING.map((item, i) => (
            <View key={i} style={i < FAQ_TROUBLESHOOTING.length - 1 ? styles.faqDivider : undefined}>
              <FaqItem q={item.q} a={item.a} />
            </View>
          ))}
        </View>

        {/* ── Contact Support ────────────────────────────────────────── */}
        <SectionLabel title="CONTACT SUPPORT" />
        <View style={styles.group}>
          <ContactRow
            icon="call-outline"
            label="MDRRMO Operations Center"
            value="+63 (44) 691-1830"
            onPress={() => openPhone('+6344691-1830')}
          />
          <ContactRow
            icon="mail-outline"
            label="Email Support"
            value="mdrrmo@bocaue.gov.ph"
            onPress={() => openEmail('mdrrmo@bocaue.gov.ph')}
          />
          <ContactRow
            icon="location-outline"
            label="MDRRMO Office"
            value="Bocaue Municipal Hall, Bocaue, Bulacan"
            onPress={() =>
              Linking.openURL(
                'https://www.google.com/maps/search/?api=1&query=Bocaue+Municipal+Hall+Bulacan',
              )
            }
            last
          />
        </View>

        {/* ── Tip card ──────────────────────────────────────────────── */}
        <View style={styles.tipCard}>
          <Ionicons name="bulb-outline" size={18} color="#B45309" style={{ marginRight: 10, flexShrink: 0, marginTop: 1 }} />
          <Text style={styles.tipText}>
            <Text style={styles.tipBold}>Tip: </Text>
            Keep your Emergency Contacts and Medical Profile up to date in AGAP. When you trigger an SOS, responders see this information before they arrive.
          </Text>
        </View>

        <Text style={styles.versionNote}>AGAP · Bocaue MDRRMO · LGU Operations Center</Text>

      </ScrollView>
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

  // ── Emergency hotlines ───────────────────────────────────────────────────────
  hotlineCard: {
    backgroundColor: '#FFFDFC', borderRadius: 17,
    padding: 16, borderWidth: 1, borderColor: '#F2D9D5',
    marginBottom: 4,
  },
  hotlineCardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 14 },
  hotlineIconWrap: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: '#FDEBE8', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  hotlineCardTitle: { fontSize: 15, fontWeight: '800', color: '#25332F', marginBottom: 2 },
  hotlineCardSub:   { fontSize: 12, color: '#9CA3AF', lineHeight: 17 },
  call911Btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    height: 48, borderRadius: 12, backgroundColor: '#C92F2A', marginBottom: 10,
  },
  call911Text:  { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  mdrrmoBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    height: 46, borderRadius: 12,
    backgroundColor: '#EEF6F2', borderWidth: 1, borderColor: '#C5DDD6',
  },
  mdrrmoBtnText: { fontSize: 14, fontWeight: '700', color: '#0D6053' },

  // ── Card group ───────────────────────────────────────────────────────────────
  group: {
    backgroundColor: '#FFFFFF', borderRadius: 17, marginBottom: 4,
    borderWidth: 1, borderColor: '#E1E8E5', overflow: 'hidden',
    ...Platform.select({
      ios:     { shadowColor: '#183A31', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.04, shadowRadius: 10 },
      android: { elevation: 1 },
    }),
  },

  // ── FAQ items ────────────────────────────────────────────────────────────────
  faqDivider: { borderBottomWidth: 1, borderBottomColor: '#EEF2F0' },
  faqItem:    {},
  faqHeader: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 14, minHeight: 52,
  },
  faqQuestion: { flex: 1, fontSize: 14, fontWeight: '700', color: '#1F302A', lineHeight: 20 },
  faqBody:     { paddingHorizontal: 14, paddingBottom: 14, paddingTop: 2 },
  faqAnswer: {
    fontSize: 14, color: '#4B5563', lineHeight: 21,
    backgroundColor: '#F8FAF9', borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: '#E5EBE8',
  },

  // ── Contact rows ─────────────────────────────────────────────────────────────
  contactRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 13,
  },
  contactDivider: { borderBottomWidth: 1, borderBottomColor: '#EEF2F0' },
  contactIconWrap: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: '#EEF6F2', alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  contactLabel: { fontSize: 12, color: '#78847F', fontWeight: '600', marginBottom: 2 },
  contactValue: { fontSize: 14, fontWeight: '700', color: '#1F302A' },

  // ── Tip card ─────────────────────────────────────────────────────────────────
  tipCard: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: '#FFFBEB', borderRadius: 14,
    padding: 14, marginTop: 20,
    borderWidth: 1, borderColor: '#FDE68A',
  },
  tipText:  { flex: 1, fontSize: 13, color: '#78601A', lineHeight: 20 },
  tipBold:  { fontWeight: '800' },

  versionNote: {
    fontSize: 11, color: '#97A49E', textAlign: 'center',
    fontWeight: '700', letterSpacing: 0.7, marginTop: 24,
  },
});
