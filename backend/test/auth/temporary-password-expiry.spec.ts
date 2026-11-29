import { ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from '../../src/auth/auth.service';
import {
  isTemporaryPasswordExpired,
  TEMPORARY_PASSWORD_ISSUED,
  TEMPORARY_PASSWORD_TTL_MS,
} from '../../src/auth/temporary-password';
import { makeAuthService, makeFakePrisma, makeFakeSessions, PASSWORD, resetFakePrisma, seedUser } from './fake-prisma';

const HOUR = 60 * 60 * 1000;

/** A System Administrator's temporary password works for 24 h (MOD-49). */
describe('Temporary password expiry', () => {
  describe('isTemporaryPasswordExpired', () => {
    const now = Date.now();
    const temp = { must_change_password: true, password_changed_at: null };

    it('is fresh within 24 h and expired after', () => {
      expect(isTemporaryPasswordExpired(temp, new Date(now - 23 * HOUR), now)).toBe(false);
      expect(isTemporaryPasswordExpired(temp, new Date(now - TEMPORARY_PASSWORD_TTL_MS - 1000), now)).toBe(true);
      expect(isTemporaryPasswordExpired(temp, new Date(now - 25 * HOUR), now)).toBe(true);
    });

    it('never applies to an account that never got one, or already chose a new password', () => {
      // Seeded accounts are "must change" with no temporary password on record.
      expect(isTemporaryPasswordExpired(temp, null, now)).toBe(false);
      expect(isTemporaryPasswordExpired({ must_change_password: false, password_changed_at: null }, new Date(now - 48 * HOUR), now)).toBe(false);
      expect(isTemporaryPasswordExpired({ must_change_password: true, password_changed_at: new Date(now - HOUR) }, new Date(now - 48 * HOUR), now)).toBe(false);
    });
  });

  describe('AuthService', () => {
    const jwt = new JwtService({ secret: 'temp-expiry-secret', signOptions: { expiresIn: '15m' } });
    let prisma: any;
    let audit: { log: jest.Mock; logInTransaction: jest.Mock };
    let service: AuthService;

    beforeEach(() => {
      prisma = makeFakePrisma();
      resetFakePrisma(prisma);
      audit = { log: jest.fn(), logInTransaction: jest.fn().mockResolvedValue(undefined) };
      service = makeAuthService(prisma, jwt, { add: jest.fn().mockResolvedValue(undefined) } as any, audit as any, makeFakeSessions() as any);
      jest.spyOn(service, 'hashPassword').mockResolvedValue('new-password-hash');
    });

    function staffWithTemporaryPassword(hoursAgo: number) {
      const user = seedUser(prisma, { email: 'dispatcher1@example.com', must_change_password: true, password_changed_at: null });
      const at = new Date(Date.now() - hoursAgo * HOUR);
      prisma.db.lifecycle.push({ id: 'le-1', user_id: user.id, event_type: TEMPORARY_PASSWORD_ISSUED, occurred_at: at, created_at: at });
      return user;
    }

    it('signs in with a temporary password issued an hour ago', async () => {
      staffWithTemporaryPassword(1);
      await expect(service.validateUser('dispatcher1@example.com', PASSWORD)).resolves.toMatchObject({ email: 'dispatcher1@example.com' });
    });

    it('refuses a temporary password issued over 24 h ago, says why, and audits it', async () => {
      const user = staffWithTemporaryPassword(25);
      const attempt = service.validateUser('dispatcher1@example.com', PASSWORD);
      await expect(attempt).rejects.toBeInstanceOf(ForbiddenException);
      await expect(service.validateUser('dispatcher1@example.com', PASSWORD)).rejects.toThrow(/expired/);
      expect(audit.log).toHaveBeenCalledWith(expect.objectContaining({
        action: 'LOGIN_FAILED', entityId: user.id, newValues: { reason: 'TEMPORARY_PASSWORD_EXPIRED', method: 'password' },
      }));
    });

    it('a wrong password on an expired account still gets the generic failure (nothing disclosed)', async () => {
      staffWithTemporaryPassword(25);
      await expect(service.validateUser('dispatcher1@example.com', 'Wrong-Password-1')).resolves.toBeNull();
    });

    it('an expired temporary password cannot be swapped for a new one either', async () => {
      const user = staffWithTemporaryPassword(25);
      await expect(
        service.changePassword(user.id, { currentPassword: PASSWORD, newPassword: 'CedarRiverMoss731' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(user.must_change_password).toBe(true);
    });

    it('a seeded "must change" account with no temporary password on record is not affected', async () => {
      seedUser(prisma, { email: 'seeded@example.com', must_change_password: true, password_changed_at: null });
      await expect(service.validateUser('seeded@example.com', PASSWORD)).resolves.toMatchObject({ email: 'seeded@example.com' });
    });
  });
});
