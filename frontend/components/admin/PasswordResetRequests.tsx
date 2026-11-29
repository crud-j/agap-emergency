'use client';

import { useState, type JSX } from 'react';
import {
  Check, Copy, Fingerprint, KeyRound, Lock, Phone, ShieldCheck, UserRound, XCircle,
} from 'lucide-react';
import {
  Badge, Button,
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui';
import { ApiError } from '@/lib/api';
import { timeAgo, titleCase } from '@/lib/incident-format';
import {
  useDismissPasswordResetRequest,
  useIssueTemporaryPassword,
  usePasswordResetRequests,
} from '@/features/admin/hooks';
import type { PasswordResetRequest } from '@/features/admin/api';

/** Who the temporary password is for: from a request, or picked in the Users table. */
export interface TemporaryPasswordTarget {
  userId: string;
  name: string;
  email: string | null;
  role: string;
  /** Answering a "forgot password" request (the reason says so). */
  fromRequest: boolean;
}

/** How the administrator made sure it is really the account holder. Goes into the audit reason. */
const CONFIRMED_BY = [
  { value: 'in person', label: 'In person, with their ID' },
  { value: 'by calling the phone number on file', label: 'I called the number on their account' },
  { value: 'through their supervisor, who vouched for them', label: 'Their supervisor vouched for them' },
] as const;

/**
 * MOD-49 — staff who forgot their password and have no passkey to fall back on. The list
 * shows open requests from the sign-in page; each is answered with a one-time temporary
 * password (changed at next sign-in) or closed. Hidden when there is nothing waiting.
 */
export function PasswordResetRequests(): JSX.Element | null {
  const { data: requests = [], isLoading, isError } = usePasswordResetRequests();
  const [issueFor, setIssueFor] = useState<TemporaryPasswordTarget | null>(null);
  const [dismissFor, setDismissFor] = useState<PasswordResetRequest | null>(null);

  if (isLoading || (!isError && requests.length === 0)) return null;

  return (
    <section aria-labelledby="reset-requests-title" className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <KeyRound size={16} className="text-amber-700" aria-hidden="true" />
        <h2 id="reset-requests-title" className="text-[15px] font-bold text-slate-900">
          Password reset requests
        </h2>
        {!isError && <Badge variant="amber">{requests.length}</Badge>}
      </div>
      <p className="mt-1 text-[13px] text-slate-700">
        Staff who forgot their password. Make sure it is really them before you give a temporary password.
      </p>

      {isError ? (
        <p role="alert" className="mt-3 text-[13px] font-semibold text-agap-danger">Couldn&apos;t load the requests. They will show again when the server answers.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {requests.map((r) => (
            <li key={r.userId} className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-white px-4 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                <UserRound size={17} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 text-[14px] font-bold text-slate-900">
                  {r.name}
                  <span className="text-[12px] font-semibold text-slate-500">{titleCase(r.role)}</span>
                </p>
                <p className="truncate text-[12px] text-slate-600">
                  {r.email ?? 'No email'}{r.organization ? ` · ${r.organization}` : ''} · asked {timeAgo(r.requestedAt)}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {r.hasPasskey && (
                    <Hint icon={Fingerprint} tone="blue">Has a passkey: can sign in without a password</Hint>
                  )}
                  {r.hasAuthenticator && (
                    <Hint icon={ShieldCheck} tone="muted">Authenticator app set up: still asked after the new password</Hint>
                  )}
                  {r.locked && <Hint icon={Lock} tone="amber">Locked: the temporary password also unlocks it</Hint>}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="secondary" size="sm" onClick={() => setDismissFor(r)}>Close request</Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setIssueFor({ userId: r.userId, name: r.name, email: r.email, role: r.role, fromRequest: true })}
                >
                  <KeyRound size={14} aria-hidden="true" /> Give temporary password
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <TemporaryPasswordDialog target={issueFor} onClose={() => setIssueFor(null)} />
      <DismissRequestDialog target={dismissFor} onClose={() => setDismissFor(null)} />
    </section>
  );
}

function Hint({ icon: Icon, tone, children }: { icon: typeof KeyRound; tone: 'blue' | 'amber' | 'muted'; children: string }): JSX.Element {
  const cls = tone === 'blue' ? 'bg-blue-50 text-blue-800' : tone === 'amber' ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700';
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium ${cls}`}>
      <Icon size={12} aria-hidden="true" /> {children}
    </span>
  );
}

/**
 * Two steps: confirm who you are talking to, then the one-time password, shown once. The
 * server keeps only its hash, ends the person's sessions and trusted browsers, unlocks the
 * account and makes them choose a new password at next sign-in (and closes the request).
 */
export function TemporaryPasswordDialog({ target, onClose }: { target: TemporaryPasswordTarget | null; onClose: () => void }): JSX.Element {
  const issue = useIssueTemporaryPassword();
  const [confirmed, setConfirmed] = useState(false);
  const [how, setHow] = useState<string>(CONFIRMED_BY[1].value);
  const [password, setPassword] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    // Forget the password as soon as the dialog closes; it is never shown again.
    setPassword(null);
    setExpiresAt(null);
    setConfirmed(false);
    setHow(CONFIRMED_BY[1].value);
    setCopied(false);
    setError(null);
    onClose();
  }

  async function make() {
    if (!target || !confirmed) return;
    setError(null);
    const why = target.fromRequest ? 'Forgot their password (request from the sign-in page)' : 'Temporary password from Users & Accounts';
    try {
      const result = await issue.mutateAsync({ userId: target.userId, reason: `${why}; identity confirmed ${how}` });
      setPassword(result.temporaryPassword);
      setExpiresAt(result.expiresAt);
    } catch (e: unknown) {
      if (e instanceof ApiError && e.body?.code === 'STEP_UP_REQUIRED') {
        setError('For safety, enter your own password in the box that opened, then press "Make temporary password" again.');
      } else {
        setError(e instanceof Error ? e.message : 'The temporary password was not made. Try again.');
      }
    }
  }

  async function copy() {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Dialog open={!!target} onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound size={16} className="text-agap-green" aria-hidden="true" />
            {password ? 'Temporary password ready' : 'Give a temporary password'}
          </DialogTitle>
          {target && (
            <DialogDescription>
              {target.name}{target.email ? ` · ${target.email}` : ''} · {titleCase(target.role)}
            </DialogDescription>
          )}
        </DialogHeader>

        {password ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
              <code className="flex-1 select-all break-all font-mono text-[18px] font-bold tracking-wide text-slate-900">{password}</code>
              <Button variant="secondary" size="sm" onClick={() => void copy()} aria-label="Copy the temporary password">
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <ul className="space-y-1.5 text-[13px] text-slate-700">
              <li className="flex gap-2"><Phone size={14} className="mt-0.5 shrink-0 text-agap-green" aria-hidden="true" />Tell it to them in person or on a phone call. Don&apos;t text, email or chat it.</li>
              <li className="flex gap-2"><KeyRound size={14} className="mt-0.5 shrink-0 text-agap-green" aria-hidden="true" />
                <span>
                  It works once, for 24 hours{expiresAt ? <> (until <strong>{fmtUntil(expiresAt)}</strong>)</> : null}. When they sign in, they must choose their own new password.
                  After that, they ask again.
                </span>
              </li>
              <li className="flex gap-2"><Lock size={14} className="mt-0.5 shrink-0 text-agap-green" aria-hidden="true" />Their other sign-ins were ended, and the account is unlocked.</li>
            </ul>
            <p className="text-[12px] text-slate-500">This is the only time it is shown. If it is lost, make a new one.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <fieldset>
              <legend className="mb-1.5 text-[13px] font-semibold text-slate-800">How did you make sure it is them?</legend>
              <div className="space-y-1.5">
                {CONFIRMED_BY.map((o) => (
                  <label key={o.value} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-[13px] text-slate-800 has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50">
                    <input type="radio" name="confirmed-by" value={o.value} checked={how === o.value} onChange={() => setHow(o.value)} className="accent-emerald-600" />
                    {o.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="flex cursor-pointer items-start gap-2 text-[13px] font-medium text-slate-800">
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-600" />
              I am sure I am talking to {target?.name ?? 'the account holder'}.
            </label>
            <p className="text-[12px] text-slate-500">
              Their current password stops working right away. This is written to the audit log with your name.
            </p>
            {error && <p role="alert" className="text-[13px] font-semibold text-agap-danger">{error}</p>}
          </div>
        )}

        <DialogFooter>
          {password ? (
            <Button variant="primary" onClick={close}>Done, I gave it to them</Button>
          ) : (
            <>
              <Button variant="secondary" onClick={close}>Cancel</Button>
              <Button variant="primary" loading={issue.isPending} disabled={!confirmed} onClick={() => void make()}>
                Make temporary password
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** "Nov 30, 11:42 AM": when the temporary password stops working. */
function fmtUntil(iso: string): string {
  return new Date(iso).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

const DISMISS_REASONS = [
  'They remembered their password',
  'Could not confirm it was them',
  'They signed in with their passkey',
  'Not a real request',
] as const;

function DismissRequestDialog({ target, onClose }: { target: PasswordResetRequest | null; onClose: () => void }): JSX.Element {
  const dismiss = useDismissPasswordResetRequest();
  const [reason, setReason] = useState<string>(DISMISS_REASONS[0]);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (!target) return;
    try {
      setError(null);
      await dismiss.mutateAsync({ userId: target.userId, reason });
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'The request was not closed.');
    }
  }

  return (
    <Dialog open={!!target} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <XCircle size={16} className="text-slate-500" aria-hidden="true" />
            Close this request?
          </DialogTitle>
          {target && <DialogDescription>{target.name}&apos;s password stays as it is.</DialogDescription>}
        </DialogHeader>
        <fieldset className="space-y-1.5">
          <legend className="mb-1.5 text-[13px] font-semibold text-slate-800">Why</legend>
          {DISMISS_REASONS.map((r) => (
            <label key={r} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-[13px] text-slate-800 has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50">
              <input type="radio" name="dismiss-reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-emerald-600" />
              {r}
            </label>
          ))}
        </fieldset>
        {error && <p role="alert" className="text-[13px] font-semibold text-agap-danger">{error}</p>}
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>Back</Button>
          <Button variant="primary" loading={dismiss.isPending} onClick={() => void confirm()}>Close request</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
