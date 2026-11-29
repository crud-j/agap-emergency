'use client';

import { useState, type FormEvent, type JSX } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { AuthCard } from '@/components/auth/AuthCard';
import { useTranslations } from '@/hooks/use-translations';
import { requestStaffPasswordReset } from '@/features/admin/api';

/**
 * Staff passwords are reset by a person, not by an emailed link or a texted code: there is
 * no mailer, and a stolen SIM must not be enough to take over a console account. This form
 * only puts the account on the System Administrator's list (MOD-49); they confirm who is
 * asking, then give a one-time temporary password that must be changed at sign-in.
 * The answer is the same for every email, so the form never says which accounts exist.
 */
export default function ForgotPasswordPage(): JSX.Element {
  const t = useTranslations().mfa;
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending || !email.trim()) return;
    setSending(true);
    setError(null);
    try {
      await requestStaffPasswordReset(email.trim());
      setSent(true);
    } catch {
      setError(t.forgotError);
    } finally {
      setSending(false);
    }
  }

  return (
    <AuthCard title={sent ? t.forgotSentHeading : t.forgotHeading}>
      {sent ? (
        <p className="flex gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm leading-6 text-emerald-900" role="status">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />
          {t.forgotSent}
        </p>
      ) : (
        <>
          <p className="text-sm leading-6 text-slate-700">{t.forgotBody}</p>
          <p className="mt-3 text-sm leading-6 text-slate-600">{t.forgotPasskeyHint}</p>
          <form onSubmit={(e) => void submit(e)} className="mt-5 space-y-3">
            <label className="block text-sm font-semibold text-slate-800">
              {t.forgotEmailLabel}
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
                inputMode="email"
                placeholder="name@bocaue.gov.ph"
                className="mt-1.5 block h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#126247] focus:outline-none focus:ring-4 focus:ring-[#176B4B]/15"
              />
            </label>
            {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
            <button
              type="submit"
              disabled={sending}
              className="flex h-11 w-full items-center justify-center rounded-lg bg-[#126247] px-4 text-sm font-semibold text-white hover:bg-[#0F543D] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#176B4B]/20"
            >
              {sending ? t.forgotSending : t.forgotSubmit}
            </button>
          </form>
        </>
      )}
      <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        {t.forgotNote}
      </p>
      <Link
        href="/login"
        className={`mt-4 flex h-11 w-full items-center justify-center rounded-lg px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#176B4B]/20 ${
          sent ? 'bg-[#126247] text-white hover:bg-[#0F543D]' : 'border border-slate-300 text-slate-700 hover:bg-slate-50'
        }`}
      >
        {t.forgotBack}
      </Link>
    </AuthCard>
  );
}
