import { ForbiddenException } from '@nestjs/common';

/**
 * A temporary password from a System Administrator (MOD-49) works for this long. After
 * that it can no longer sign in or be swapped for a new password; the person asks again.
 */
export const TEMPORARY_PASSWORD_TTL_HOURS = 24;
export const TEMPORARY_PASSWORD_TTL_MS = TEMPORARY_PASSWORD_TTL_HOURS * 60 * 60 * 1000;

/** account_lifecycle_events.event_type written when one is issued. */
export const TEMPORARY_PASSWORD_ISSUED = 'TEMPORARY_PASSWORD_ISSUED';

export const TEMPORARY_PASSWORD_EXPIRED = 'TEMPORARY_PASSWORD_EXPIRED';

/**
 * True when the account's current password is an administrator's temporary password
 * issued more than 24 h ago. Issuing one sets must_change_password and clears
 * password_changed_at; choosing a new password sets them back, so an account that has
 * never had a temporary password (e.g. a seeded one) is never "expired".
 */
export function isTemporaryPasswordExpired(
  user: { must_change_password: boolean; password_changed_at: Date | null },
  issuedAt: Date | null | undefined,
  now = Date.now(),
): boolean {
  if (!user.must_change_password || user.password_changed_at || !issuedAt) return false;
  return now - issuedAt.getTime() > TEMPORARY_PASSWORD_TTL_MS;
}

export function temporaryPasswordExpiredError(): ForbiddenException {
  return new ForbiddenException({
    statusCode: 403,
    code: TEMPORARY_PASSWORD_EXPIRED,
    message: `This temporary password has expired. It works for ${TEMPORARY_PASSWORD_TTL_HOURS} hours. Ask your System Administrator for a new one (Forgot password? on the sign-in page).`,
  });
}
