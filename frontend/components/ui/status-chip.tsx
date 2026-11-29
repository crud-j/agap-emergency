import * as React from 'react';
import {
  Ambulance, Ban, CheckCircle2, CircleDot, Copy, Eye, HandHelping, Hospital, Hourglass, MapPin,
  PhoneCall, Send, Share2, XCircle, type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const STATUS_CONFIG: Record<string, { text: string; bg: string }> = {
  // Intake
  DRAFT:             { text: 'text-agap-textSub', bg: 'bg-agap-surface' },
  SUBMITTED:         { text: 'text-red-600',      bg: 'bg-red-50' },
  RECEIVED:          { text: 'text-red-600',       bg: 'bg-red-50' },
  // Active
  ACKNOWLEDGED:      { text: 'text-amber-600',    bg: 'bg-amber-50' },
  ASSESSED:          { text: 'text-amber-600',    bg: 'bg-amber-50' },
  DISPATCH_PENDING:  { text: 'text-amber-600',    bg: 'bg-amber-50' },
  // En-route
  DISPATCHED:        { text: 'text-blue-600',     bg: 'bg-blue-50' },
  EN_ROUTE:          { text: 'text-blue-600',     bg: 'bg-blue-50' },
  // On-scene
  ON_SCENE:          { text: 'text-emerald-700',  bg: 'bg-emerald-50' },
  TRANSPORTING:      { text: 'text-emerald-700',  bg: 'bg-emerald-50' },
  ASSISTING:         { text: 'text-emerald-700',  bg: 'bg-emerald-50' },
  // Terminal positive
  RESOLVED:          { text: 'text-agap-green',   bg: 'bg-agap-greenSoft' },
  CLOSED:            { text: 'text-agap-textSub', bg: 'bg-agap-surface' },
  // Terminal negative
  CANCELLED:         { text: 'text-agap-textSub', bg: 'bg-agap-surface' },
  FALSE_ALERT:       { text: 'text-agap-textSub', bg: 'bg-agap-surface' },
  DUPLICATE:         { text: 'text-agap-textSub', bg: 'bg-agap-surface' },
  UNABLE_TO_RESPOND: { text: 'text-red-600',      bg: 'bg-red-50' },
  REFERRED:          { text: 'text-blue-600',     bg: 'bg-blue-50' },
};

/**
 * Plain words and a picture for each status, for screens a dispatcher reads at a glance
 * (Live Dispatch). Screens that work status by status (Triage, the Incident Queue) keep the
 * exact status names, so their buttons and chips still match.
 */
const PLAIN_STATUS: Record<string, { label: string; Icon: LucideIcon }> = {
  DRAFT:             { label: 'Draft',             Icon: CircleDot },
  SUBMITTED:         { label: 'New',               Icon: CircleDot },
  RECEIVED:          { label: 'Seen',              Icon: Eye },
  ACKNOWLEDGED:      { label: 'Call taken',        Icon: PhoneCall },
  ASSESSED:          { label: 'Checked',           Icon: PhoneCall },
  DISPATCH_PENDING:  { label: 'Needs a unit',      Icon: Hourglass },
  DISPATCHED:        { label: 'Unit sent',         Icon: Send },
  EN_ROUTE:          { label: 'On the way',        Icon: Ambulance },
  ON_SCENE:          { label: 'At scene',          Icon: MapPin },
  TRANSPORTING:      { label: 'To hospital',       Icon: Hospital },
  ASSISTING:         { label: 'Helping on scene',  Icon: HandHelping },
  RESOLVED:          { label: 'Done',              Icon: CheckCircle2 },
  CLOSED:            { label: 'Closed',            Icon: CheckCircle2 },
  CANCELLED:         { label: 'Cancelled',         Icon: XCircle },
  FALSE_ALERT:       { label: 'False alert',       Icon: Ban },
  DUPLICATE:         { label: 'Same as another',   Icon: Copy },
  UNABLE_TO_RESPOND: { label: 'Could not respond', Icon: XCircle },
  REFERRED:          { label: 'Passed on',         Icon: Share2 },
};

/** The plain-words name of a status (see PLAIN_STATUS). */
export function plainStatusLabel(status?: string | null): string {
  return PLAIN_STATUS[status ?? '']?.label ?? titleCase(status ?? '—');
}

function titleCase(s: string) {
  return s.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

interface StatusChipProps {
  status?: string | null;
  className?: string;
  /** Plain words and an icon instead of the exact status name (PLAIN_STATUS). */
  plain?: boolean;
  /** Text to show instead, e.g. the plain words in the reader's language. */
  label?: string;
}

export function StatusChip({ status, className, plain = false, label }: StatusChipProps) {
  const c = STATUS_CONFIG[status ?? ''] ?? { text: 'text-agap-textSub', bg: 'bg-agap-surface' };
  const p = plain ? PLAIN_STATUS[status ?? ''] : undefined;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold',
        c.bg, c.text, className,
      )}
    >
      {p && <p.Icon size={12} className="shrink-0" aria-hidden="true" />}
      {label ?? (p ? p.label : titleCase(status ?? '—'))}
    </span>
  );
}

