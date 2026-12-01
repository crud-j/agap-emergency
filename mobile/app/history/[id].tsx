import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  StyleSheet,
  Platform,
  Share,
  Linking,
  LayoutAnimation,
  UIManager,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';

import { colors, cardShadow, radius } from '../../src/theme/tokens';
import { useAuthStore } from '../../src/stores/auth.store';
import {
  getIncidentHistoryDetail,
  type IncidentHistoryDetail,
  type IncidentTimelineEntry,
  type IncidentNotificationEntry,
} from '../../src/services/api/incidents.api';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ─── Type aliases ─────────────────────────────────────────────────────────────

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

// ─── Display maps ─────────────────────────────────────────────────────────────

const TYPE_LABELS: Record<string, string> = {
  MEDICAL: 'Medical Emergency', ROAD_ACCIDENT: 'Road Traffic Accident',
  FLOOD: 'Flood / Water Emergency', NATURAL_DISASTER: 'Natural Disaster',
  RESCUE: 'Search & Rescue', FIRE: 'Fire Emergency',
  INDUSTRIAL: 'Industrial Hazard', DEBRIS: 'Debris / Structural', OTHER: 'Other Emergency',
};

const TYPE_ICONS: Record<string, IoniconName> = {
  MEDICAL: 'pulse', ROAD_ACCIDENT: 'car-sport', FLOOD: 'water',
  NATURAL_DISASTER: 'thunderstorm', RESCUE: 'hand-left', FIRE: 'flame',
  INDUSTRIAL: 'warning', DEBRIS: 'layers', OTHER: 'alert-circle',
};

const TYPE_COLORS: Record<string, string> = {
  MEDICAL: '#DC2626', ROAD_ACCIDENT: '#EA580C', FLOOD: '#2563EB',
  NATURAL_DISASTER: '#0E7490', RESCUE: '#7C3AED', FIRE: '#EA580C',
  INDUSTRIAL: '#D97706', DEBRIS: '#6B7280', OTHER: '#0D6053',
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft', SUBMITTED: 'Submitted', RECEIVED: 'Received',
  ACKNOWLEDGED: 'Acknowledged', ASSESSED: 'Assessed',
  DISPATCH_PENDING: 'Dispatching', DISPATCHED: 'Dispatched',
  EN_ROUTE: 'En Route', ON_SCENE: 'On Scene',
  TRANSPORTING: 'Transporting', ASSISTING: 'Assisting',
  RESOLVED: 'Resolved', CLOSED: 'Closed',
  CANCELLED: 'Cancelled', FALSE_ALERT: 'False Alert',
  DUPLICATE: 'Duplicate', UNABLE_TO_RESPOND: 'Unable to Respond', REFERRED: 'Referred',
};

const TIMELINE_ICONS: Record<string, IoniconName> = {
  DRAFT: 'document-outline', SUBMITTED: 'document-text-outline',
  RECEIVED: 'document-text', ACKNOWLEDGED: 'business-outline',
  ASSESSED: 'clipboard-outline', DISPATCH_PENDING: 'time-outline',
  DISPATCHED: 'car-outline', EN_ROUTE: 'navigate',
  ON_SCENE: 'location', TRANSPORTING: 'medkit',
  ASSISTING: 'hand-left', RESOLVED: 'flag',
  CLOSED: 'checkmark-circle', CANCELLED: 'close-circle',
  FALSE_ALERT: 'alert-circle', DUPLICATE: 'copy-outline',
  UNABLE_TO_RESPOND: 'close-circle-outline', REFERRED: 'arrow-forward-circle',
};

const NOTIF_ICONS: Record<string, IoniconName> = {
  SMS: 'chatbubble-ellipses-outline', PUSH: 'phone-portrait-outline',
  EMAIL: 'mail-outline', IN_APP: 'phone-portrait-outline', SYSTEM: 'notifications-outline',
};

const ACTIVE_STATUSES = new Set([
  'DRAFT', 'SUBMITTED', 'RECEIVED', 'ACKNOWLEDGED', 'ASSESSED',
  'DISPATCH_PENDING', 'DISPATCHED', 'EN_ROUTE', 'ON_SCENE', 'TRANSPORTING', 'ASSISTING',
]);

const TERMINAL_POSITIVE = new Set(['RESOLVED', 'CLOSED', 'REFERRED']);
const TERMINAL_NEGATIVE = new Set(['CANCELLED', 'FALSE_ALERT', 'DUPLICATE', 'UNABLE_TO_RESPOND']);
const DELIVERED         = new Set(['SENT', 'DELIVERED']);

const SUB        = '#5E7185';
const GREEN_TEXT = '#15803D';
const RED_TEXT   = '#B91C1C';
const AMBER_TEXT = '#A35500';
const HIT_SLOP   = { top: 8, bottom: 8, left: 8, right: 8 };

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-PH', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString('en-PH', { hour: '2-digit', minute: '2-digit' });
}

function titleCase(s: string): string {
  return s.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

function statusBadgeStyle(status: string): { bg: string; fg: string; icon: IoniconName } {
  if (TERMINAL_POSITIVE.has(status)) return { bg: '#DCFCE7', fg: GREEN_TEXT, icon: 'checkmark-circle' };
  if (TERMINAL_NEGATIVE.has(status)) return { bg: '#FEF2F2', fg: RED_TEXT,   icon: 'close-circle'     };
  return { bg: colors.primarySoft, fg: colors.primary, icon: 'radio-button-on' };
}

function timelineColor(status: string): string {
  if (TERMINAL_POSITIVE.has(status)) return '#16A34A';
  if (TERMINAL_NEGATIVE.has(status)) return '#DC2626';
  return colors.primary;
}

// ─── Accordion ────────────────────────────────────────────────────────────────

function Accordion({
  icon, title, defaultOpen = false, badge, children,
}: {
  icon: IoniconName;
  title: string;
  defaultOpen?: boolean;
  badge?: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  function toggle() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((v) => !v);
  }

  return (
    <View style={styles.accordion}>
      <TouchableOpacity
        style={styles.accordionHeader}
        onPress={toggle}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <View style={styles.accordionIconWrap}>
          <Ionicons name={icon} size={16} color={colors.primary} />
        </View>
        <Text style={styles.accordionTitle}>{title}</Text>
        {badge != null && badge > 0 && (
          <View style={styles.accordionBadge}>
            <Text style={styles.accordionBadgeText}>{badge}</Text>
          </View>
        )}
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={SUB} />
      </TouchableOpacity>

      {open && <View style={styles.accordionBody}>{children}</View>}
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function HistoryIncidentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router  = useRouter();
  const token   = useAuthStore((s) => s.accessToken);

  const { data, isLoading, isError, refetch } = useQuery<IncidentHistoryDetail>({
    queryKey: ['incident-detail', id],
    queryFn:  () => getIncidentHistoryDetail(id!, token!),
    enabled:  !!id && !!token,
    staleTime: 30_000,
  });

  function handleBack() {
    router.replace('/history');
  }

  async function handleShare() {
    if (!data) return;
    try {
      await Share.share({
        title: `AGAP Incident ${data.reference}`,
        message: [
          `Incident Report: ${data.reference}`,
          `Type: ${TYPE_LABELS[data.type] ?? data.type}`,
          `Status: ${STATUS_LABELS[data.status] ?? data.status}`,
          `Reported: ${formatDate(data.reportedAt)}`,
          data.location?.address ? `Location: ${data.location.address}` : null,
        ].filter(Boolean).join('\n'),
      });
    } catch { /* cancelled */ }
  }

  // ── Loading ───────────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <View style={styles.fullBg}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />
        <SafeAreaView style={styles.loadingCenter} edges={['top']}>
          <ActivityIndicator size="large" color={colors.primary} />
        </SafeAreaView>
      </View>
    );
  }

  // ── Error ─────────────────────────────────────────────────────────────────────

  if (isError || !data) {
    return (
      <View style={styles.fullBg}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.white} />
        <SafeAreaView style={{ flex: 1 }} edges={['top']}>
          <View style={styles.appBar}>
            <TouchableOpacity style={styles.backBtn} onPress={handleBack} hitSlop={HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
              <Ionicons name="chevron-back" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>
          <View style={styles.errorCenter}>
            <Ionicons name="alert-circle-outline" size={48} color={colors.danger} />
            <Text style={styles.errorTitle}>Could not load incident</Text>
            <Text style={styles.errorSub}>Check your connection and try again.</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()} activeOpacity={0.85}>
              <Text style={styles.retryText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  // ── Derived values ────────────────────────────────────────────────────────────

  const typeColor   = TYPE_COLORS[data.type]  ?? colors.primary;
  const typeIcon    = TYPE_ICONS[data.type]   ?? 'alert-circle';
  const typeLabel   = TYPE_LABELS[data.type]  ?? data.type;
  const badge       = statusBadgeStyle(data.status);
  const statusLabel = STATUS_LABELS[data.status] ?? data.status;
  const isActive    = ACTIVE_STATUSES.has(data.status);
  const isTerminal  = TERMINAL_POSITIVE.has(data.status) || TERMINAL_NEGATIVE.has(data.status);

  const locationShort =
    [data.location?.barangay, data.location?.municipality].filter(Boolean).join(', ') ||
    data.location?.address ||
    'Location not recorded';

  const reporterName = data.reporter.name ?? (data.reporter.isGuest ? 'Guest reporter' : 'You');

  const fullAddress =
    data.location?.address ??
    [data.location?.street, data.location?.barangay, data.location?.municipality]
      .filter(Boolean).join(', ') ??
    '—';

  return (
    <View style={styles.fullBg}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      {/* ── App bar ────────────────────────────────────────────────────────── */}
      <SafeAreaView style={{ backgroundColor: colors.white }} edges={['top']}>
        <View style={styles.appBar}>
          <TouchableOpacity style={styles.backBtn} onPress={handleBack} hitSlop={HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <Text style={styles.appBarTitle}>Incident Details</Text>
            <Text style={styles.appBarRef}>{data.reference}</Text>
          </View>

          <TouchableOpacity style={styles.shareBtn} onPress={handleShare} hitSlop={HIT_SLOP} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel="Share report">
            <Ionicons name="share-social-outline" size={18} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* ── Scrollable body ───────────────────────────────────────────────── */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* ── Hero card ─────────────────────────────────────────────────── */}
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={[styles.heroIconCircle, { backgroundColor: `${typeColor}15` }]}>
              <Ionicons name={typeIcon} size={28} color={typeColor} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroType}>{typeLabel}</Text>
              <Text style={styles.heroRef}>{data.reference}</Text>
            </View>
            <View style={[styles.heroBadge, { backgroundColor: badge.bg }]}>
              <Ionicons name={badge.icon} size={12} color={badge.fg} style={{ marginRight: 4 }} />
              <Text style={[styles.heroBadgeText, { color: badge.fg }]}>{statusLabel}</Text>
            </View>
          </View>

          <View style={styles.heroDivider} />

          <View style={styles.heroMeta}>
            <View style={styles.heroMetaRow}>
              <Ionicons name="calendar-outline" size={13} color={SUB} style={{ marginRight: 6 }} />
              <Text style={styles.heroMetaText}>{formatDate(data.reportedAt)}</Text>
            </View>
            <View style={styles.heroMetaRow}>
              <Ionicons name="location-outline" size={13} color={SUB} style={{ marginRight: 6 }} />
              <Text style={styles.heroMetaText} numberOfLines={1}>{locationShort}</Text>
            </View>
            {data.numberOfPatients != null && (
              <View style={styles.heroMetaRow}>
                <Ionicons name="people-outline" size={13} color={SUB} style={{ marginRight: 6 }} />
                <Text style={styles.heroMetaText}>{data.numberOfPatients} person(s) involved</Text>
              </View>
            )}
          </View>
        </View>

        {/* ── Track Transmission ────────────────────────────────────────── */}
        {isActive && (
          <TouchableOpacity
            style={styles.trackBtn}
            onPress={() => router.push(`/tracking/${id}` as any)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Track live incident transmission"
          >
            <View style={styles.trackLeft}>
              <View style={styles.trackIconCircle}>
                <Ionicons name="navigate" size={16} color={colors.white} />
              </View>
              <View>
                <Text style={styles.trackTitle}>Track Transmission</Text>
                <Text style={styles.trackSub}>Live responder location & ETA estimate</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={15} color="rgba(255,255,255,0.5)" />
          </TouchableOpacity>
        )}

        {/* ── What Happened ─────────────────────────────────────────────── */}
        <Accordion icon="document-text-outline" title="What Happened" defaultOpen>
          {data.description ? (
            <View style={styles.descBox}>
              <Text style={styles.descText}>{data.description}</Text>
            </View>
          ) : (
            <Text style={styles.emptyNote}>No description was provided.</Text>
          )}
          <View style={styles.infoGrid}>
            <InfoRow icon="person-outline"       label="Reported By"      value={reporterName} />
            <InfoRow
              icon="people-outline"
              label="People Involved"
              value={data.numberOfPatients != null ? `${data.numberOfPatients} person(s)` : 'Not specified'}
            />
            <InfoRow
              icon="phone-portrait-outline"
              label="Submitted Via"
              value={data.reporter.isGuest ? 'Guest Report' : 'Mobile App'}
            />
          </View>
        </Accordion>

        {/* ── Status Updates ────────────────────────────────────────────── */}
        <Accordion
          icon="git-branch-outline"
          title="Status Updates"
          defaultOpen={data.timeline.length > 0}
          badge={data.timeline.length}
        >
          {data.timeline.length === 0 ? (
            <Text style={styles.emptyNote}>No status updates yet.</Text>
          ) : (
            data.timeline.map((entry, i) => (
              <TimelineRow
                key={`${entry.status}-${i}`}
                entry={entry}
                isLast={i === data.timeline.length - 1}
              />
            ))
          )}
        </Accordion>

        {/* ── Location ──────────────────────────────────────────────────── */}
        <Accordion icon="location-outline" title="Location" defaultOpen={!!data.location}>
          {!data.location ? (
            <Text style={styles.emptyNote}>No location was captured for this incident.</Text>
          ) : (
            <>
              <View style={styles.locRow}>
                <View style={styles.locIconCircle}>
                  <Ionicons name="location" size={16} color={colors.danger} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.locAddress}>{fullAddress}</Text>
                  {data.location.municipality && (
                    <Text style={styles.locSub}>
                      {[data.location.municipality, data.location.province].filter(Boolean).join(', ')}
                    </Text>
                  )}
                  {data.location.lat != null && data.location.lng != null && (
                    <Text style={styles.locCoords}>
                      {data.location.lat.toFixed(5)}, {data.location.lng.toFixed(5)}
                    </Text>
                  )}
                </View>
              </View>

              {data.location.lat != null && data.location.lng != null && (
                <TouchableOpacity
                  style={styles.mapBtn}
                  onPress={() =>
                    Linking.openURL(
                      `https://www.google.com/maps/search/?api=1&query=${data.location!.lat},${data.location!.lng}`,
                    )
                  }
                  activeOpacity={0.85}
                  accessibilityRole="button"
                >
                  <Ionicons name="map-outline" size={15} color={colors.primary} style={{ marginRight: 7 }} />
                  <Text style={styles.mapBtnText}>Open in Maps</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </Accordion>

        {/* ── Notifications Sent ────────────────────────────────────────── */}
        <Accordion
          icon="notifications-outline"
          title="Notifications Sent"
          defaultOpen={false}
          badge={data.notifications.length}
        >
          {data.notifications.length === 0 ? (
            <Text style={styles.emptyNote}>No notifications were sent.</Text>
          ) : (
            data.notifications.map((n, i) => (
              <NotifRow key={i} notif={n} isLast={i === data.notifications.length - 1} />
            ))
          )}
        </Accordion>

        {/* ── Resolution ────────────────────────────────────────────────── */}
        <Accordion icon="flag-outline" title="Resolution" defaultOpen={isTerminal}>
          <ResolutionContent data={data} />
        </Accordion>

        {/* ── Hotline reminder ──────────────────────────────────────────── */}
        <View style={styles.hotlineCard}>
          <Ionicons name="call-outline" size={15} color={SUB} style={{ marginRight: 10, marginTop: 1 }} />
          <Text style={styles.hotlineText}>
            AGAP complements — never replaces —{' '}
            <Text style={styles.hotlineNum}>911</Text> and the{' '}
            <Text style={styles.hotlineNum}>MDRRMO hotline</Text>.
          </Text>
        </View>

      </ScrollView>
    </View>
  );
}

// ─── Resolution content ───────────────────────────────────────────────────────

function ResolutionContent({ data }: { data: IncidentHistoryDetail }) {
  const r         = data.resolution;
  const isTermNeg = TERMINAL_NEGATIVE.has(data.status);

  if (!r) {
    if (ACTIVE_STATUSES.has(data.status)) {
      return (
        <View style={styles.resEmptyRow}>
          <Ionicons name="time-outline" size={20} color={SUB} style={{ marginRight: 10 }} />
          <Text style={[styles.emptyNote, { flex: 1 }]}>
            This incident is still active. Resolution details will appear here once it is closed.
          </Text>
        </View>
      );
    }
    if (isTermNeg) {
      return (
        <View style={styles.resEmptyRow}>
          <Ionicons name="close-circle-outline" size={20} color={colors.danger} style={{ marginRight: 10 }} />
          <Text style={[styles.emptyNote, { flex: 1, color: RED_TEXT }]}>
            Marked as {(STATUS_LABELS[data.status] ?? data.status).toLowerCase()}.
          </Text>
        </View>
      );
    }
    return <Text style={styles.emptyNote}>No resolution recorded.</Text>;
  }

  return (
    <>
      <View style={styles.resHeadRow}>
        <View style={[styles.resIconCircle, { backgroundColor: '#DCFCE7' }]}>
          <Ionicons name="checkmark-circle" size={20} color="#16A34A" />
        </View>
        <Text style={styles.resOutcome}>{r.outcome?.replace(/_/g, ' ') ?? 'Resolved'}</Text>
      </View>

      {r.notes ? (
        <View style={styles.descBox}>
          <Text style={styles.descText}>{r.notes}</Text>
        </View>
      ) : null}

      <View style={styles.infoGrid}>
        {r.disposition && (
          <InfoRow icon="walk-outline"      label="Patient Disposition"  value={titleCase(r.disposition)} />
        )}
        <InfoRow icon="person-outline"      label="Resolved By"          value="MDRRMO Operations Center" />
        <InfoRow icon="calendar-outline"    label="Resolved At"          value={formatDate(r.closedAt)} />
        <InfoRow icon="refresh-outline"     label="Follow-up Required"   value={r.followUpRequired ? 'Yes' : 'No'} />
      </View>

      {r.followUpRequired && (
        <View style={styles.followUpBanner}>
          <Ionicons name="alert-circle" size={15} color={AMBER_TEXT} style={{ marginRight: 8 }} />
          <Text style={styles.followUpText}>Follow-up action required</Text>
        </View>
      )}
    </>
  );
}

// ─── Shared primitives ────────────────────────────────────────────────────────

function InfoRow({ icon, label, value }: { icon: IoniconName; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIconWrap}>
        <Ionicons name={icon} size={14} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

function TimelineRow({ entry, isLast }: { entry: IncidentTimelineEntry; isLast: boolean }) {
  const color = timelineColor(entry.status);
  const icon  = TIMELINE_ICONS[entry.status] ?? 'ellipse-outline';
  const label = STATUS_LABELS[entry.status]  ?? entry.status;

  return (
    <View style={styles.tlRow}>
      <View style={styles.tlLeft}>
        <View style={[styles.tlDot, { backgroundColor: `${color}18`, borderColor: `${color}30` }]}>
          <Ionicons name={icon} size={12} color={color} />
        </View>
        {!isLast && <View style={[styles.tlLine, { backgroundColor: `${color}25` }]} />}
      </View>
      <View style={styles.tlBody}>
        <View style={styles.tlHeadRow}>
          <Text style={styles.tlLabel}>{label}</Text>
          <Text style={styles.tlTime}>{formatTime(entry.at)}</Text>
        </View>
        {entry.notes ? <Text style={styles.tlNote}>{entry.notes}</Text> : null}
        <Text style={styles.tlDate}>{formatDate(entry.at)}</Text>
      </View>
    </View>
  );
}

function NotifRow({ notif, isLast }: { notif: IncidentNotificationEntry; isLast: boolean }) {
  const icon      = NOTIF_ICONS[notif.channel?.toUpperCase()] ?? 'notifications-outline';
  const sent      = DELIVERED.has(notif.status?.toUpperCase());
  const failed    = notif.status?.toUpperCase() === 'FAILED';
  const tintFg    = sent ? GREEN_TEXT : failed ? RED_TEXT   : AMBER_TEXT;
  const tintBg    = sent ? '#DCFCE7'  : failed ? '#FEF2F2'  : '#FFFBEB';
  const checkIcon: IoniconName = sent ? 'checkmark-circle' : failed ? 'close-circle' : 'time-outline';

  return (
    <View style={[styles.notifRow, !isLast && styles.notifBorder]}>
      <View style={styles.notifIconWrap}>
        <Ionicons name={icon} size={15} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.notifTitle} numberOfLines={1}>{notif.title}</Text>
        <Text style={styles.notifMeta}>
          {titleCase(notif.channel)}{notif.sentAt ? ` · ${formatTime(notif.sentAt)}` : ''}
        </Text>
      </View>
      <View style={[styles.notifBadge, { backgroundColor: tintBg }]}>
        <Ionicons name={checkIcon} size={12} color={tintFg} style={{ marginRight: 4 }} />
        <Text style={[styles.notifBadgeText, { color: tintFg }]}>
          {sent ? 'Sent' : titleCase(notif.status)}
        </Text>
      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({

  fullBg:       { flex: 1, backgroundColor: colors.bg },
  loadingCenter:{ flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll:       { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 48, gap: 12 },

  // ── App bar ──────────────────────────────────────────────────────────────────
  appBar: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 12, paddingVertical: 10, minHeight: 56,
    backgroundColor: colors.white,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.bg,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  appBarTitle: { fontSize: 17, fontWeight: '800', color: '#1A2B4A' },
  appBarRef: {
    fontSize: 12, fontWeight: '700', color: colors.primary, marginTop: 1,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  shareBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },

  // ── Hero card ────────────────────────────────────────────────────────────────
  heroCard: {
    backgroundColor: colors.white, borderRadius: radius.xl,
    borderWidth: 1, borderColor: colors.border,
    padding: 16, ...cardShadow,
  },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  heroIconCircle: {
    width: 52, height: 52, borderRadius: 26,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  heroType: { fontSize: 17, fontWeight: '800', color: '#1A2B4A', lineHeight: 22, flex: 1 },
  heroRef: {
    fontSize: 12, fontWeight: '700', color: colors.primary, marginTop: 4,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  heroBadge: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 10, minHeight: 28, borderRadius: 14,
    flexShrink: 0, alignSelf: 'flex-start',
  },
  heroBadgeText: { fontSize: 12, fontWeight: '700' },
  heroDivider:   { height: 1, backgroundColor: colors.border, marginVertical: 14 },
  heroMeta:      { gap: 8 },
  heroMetaRow:   { flexDirection: 'row', alignItems: 'center' },
  heroMetaText:  { fontSize: 13, color: SUB, flex: 1, lineHeight: 18 },

  // ── Track Transmission ───────────────────────────────────────────────────────
  trackBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#1A2B4A', borderRadius: radius.lg,
    paddingVertical: 14, paddingHorizontal: 16,
    ...cardShadow, shadowColor: '#1A2B4A', shadowOpacity: 0.2,
  },
  trackLeft:       { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  trackIconCircle: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  trackTitle: { fontSize: 15, fontWeight: '700', color: colors.white },
  trackSub:   { fontSize: 12, color: 'rgba(255,255,255,0.78)', marginTop: 2 },

  // ── Accordion ────────────────────────────────────────────────────────────────
  accordion: {
    backgroundColor: colors.white, borderRadius: radius.xl,
    borderWidth: 1, borderColor: colors.border,
    overflow: 'hidden', ...cardShadow,
  },
  accordionHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 16, minHeight: 54,
  },
  accordionIconWrap: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  accordionTitle:     { fontSize: 15, fontWeight: '800', color: '#1A2B4A', flex: 1 },
  accordionBadge:     { backgroundColor: colors.bg, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  accordionBadgeText: { fontSize: 12, fontWeight: '700', color: colors.textMid },
  accordionBody: {
    paddingHorizontal: 16, paddingBottom: 16, paddingTop: 12,
    borderTopWidth: 1, borderTopColor: colors.border,
    gap: 0,
  },

  // ── Description box ──────────────────────────────────────────────────────────
  descBox: {
    backgroundColor: colors.bg, borderRadius: radius.md,
    padding: 12, marginBottom: 14,
    borderWidth: 1, borderColor: colors.border,
  },
  descText:  { fontSize: 14, color: colors.textMid, lineHeight: 21 },
  emptyNote: { fontSize: 14, color: SUB, fontStyle: 'italic', lineHeight: 20 },

  // ── Info grid ────────────────────────────────────────────────────────────────
  infoGrid: { gap: 12 },
  infoRow:  { flexDirection: 'row', alignItems: 'center', gap: 12 },
  infoIconWrap: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  infoLabel: { fontSize: 12, color: SUB, fontWeight: '600', marginBottom: 2 },
  infoValue: { fontSize: 14, color: '#1A2B4A', fontWeight: '600', lineHeight: 20 },

  // ── Timeline ─────────────────────────────────────────────────────────────────
  tlRow:   { flexDirection: 'row', alignItems: 'flex-start', minHeight: 48 },
  tlLeft:  { width: 30, alignItems: 'center' },
  tlDot: {
    width: 26, height: 26, borderRadius: 13,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1,
  },
  tlLine:    { flex: 1, width: 2, marginTop: 2, borderRadius: 1 },
  tlBody:    { flex: 1, paddingLeft: 12, paddingBottom: 16, paddingTop: 3 },
  tlHeadRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tlLabel:   { flex: 1, fontSize: 14, fontWeight: '700', color: '#1A2B4A', lineHeight: 20 },
  tlTime:    { fontSize: 13, fontWeight: '600', color: SUB, marginLeft: 8 },
  tlNote:    { marginTop: 2, fontSize: 13, lineHeight: 18, color: SUB },
  tlDate:    { marginTop: 2, fontSize: 12, color: SUB },

  // ── Notifications ────────────────────────────────────────────────────────────
  notifRow:    { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, minHeight: 56 },
  notifBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  notifIconWrap: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center', marginRight: 11,
  },
  notifTitle:     { fontSize: 14, fontWeight: '700', color: '#1A2B4A', lineHeight: 20 },
  notifMeta:      { fontSize: 12, color: SUB, marginTop: 2 },
  notifBadge:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, minHeight: 26, borderRadius: 13, marginLeft: 8 },
  notifBadgeText: { fontSize: 12, fontWeight: '700' },

  // ── Location ─────────────────────────────────────────────────────────────────
  locRow:        { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 14 },
  locIconCircle: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  locAddress: { fontSize: 15, fontWeight: '700', color: '#1A2B4A', lineHeight: 21 },
  locSub:     { fontSize: 13, color: SUB, marginTop: 2 },
  locCoords: {
    fontSize: 12, color: SUB, marginTop: 3,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  mapBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    minHeight: 44, borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1, borderColor: `${colors.primary}22`,
  },
  mapBtnText: { fontSize: 14, fontWeight: '700', color: colors.primary },

  // ── Resolution ───────────────────────────────────────────────────────────────
  resEmptyRow:   { flexDirection: 'row', alignItems: 'flex-start' },
  resHeadRow:    { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  resIconCircle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  resOutcome:    { flex: 1, fontSize: 15, fontWeight: '800', color: '#1A2B4A' },
  followUpBanner: {
    flexDirection: 'row', alignItems: 'center',
    marginTop: 14, padding: 12, borderRadius: radius.md,
    backgroundColor: colors.amberSoft,
  },
  followUpText: { flex: 1, fontSize: 14, fontWeight: '700', color: AMBER_TEXT },

  // ── Hotline ──────────────────────────────────────────────────────────────────
  hotlineCard: {
    flexDirection: 'row', alignItems: 'flex-start',
    padding: 14, borderRadius: radius.lg,
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border,
  },
  hotlineText: { flex: 1, fontSize: 13, lineHeight: 20, color: SUB },
  hotlineNum:  { fontWeight: '700', color: colors.textMid },

  // ── Error state ───────────────────────────────────────────────────────────────
  errorCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  errorTitle: {
    fontSize: 17, fontWeight: '800', color: '#1A2B4A',
    marginTop: 14, marginBottom: 6, textAlign: 'center',
  },
  errorSub:  { fontSize: 14, color: SUB, textAlign: 'center', marginBottom: 24, lineHeight: 21 },
  retryBtn:  {
    minHeight: 48, minWidth: 160, paddingHorizontal: 28,
    borderRadius: radius.lg, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  retryText: { fontSize: 15, fontWeight: '700', color: colors.white },
});
