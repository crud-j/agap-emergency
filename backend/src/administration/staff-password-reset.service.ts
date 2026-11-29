import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { AuditAction } from '@agap/shared';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { isAccountBlocked } from '../auth/account-status';
import { TEMPORARY_PASSWORD_ISSUED } from '../auth/temporary-password';

/** account_lifecycle_events.event_type values for the staff reset request (MOD-49). */
export const RESET_REQUESTED = 'PASSWORD_RESET_REQUESTED';
export const RESET_DISMISSED = 'PASSWORD_RESET_REQUEST_DISMISSED';
/** Written by AdministrationService.issueTemporaryPassword: answers the request. */
export { TEMPORARY_PASSWORD_ISSUED };

/** A request nobody answered drops off the list after this; the person can ask again. */
export const REQUEST_OPEN_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Citizens and bystanders reset their own password with a texted code (mobile app).
 * Every other account is staff: a person resets it, never a link or an SMS code.
 */
const SELF_SERVICE_ROLES: ReadonlySet<string> = new Set(['CITIZEN', 'BYSTANDER']);

/** Same answer whatever the email, so the form never tells a stranger which accounts exist. */
export const REQUEST_RECEIVED = {
  message: 'If this is a staff account, a System Administrator will contact you to give you a temporary password.',
};

export interface PasswordResetRequestRow {
  userId: string;
  name: string;
  email: string | null;
  role: string;
  status: string;
  organization: string | null;
  requestedAt: string;
  /** The account can still sign in without a password (passkey), or has a second step set up. */
  hasPasskey: boolean;
  hasAuthenticator: boolean;
  locked: boolean;
}

/**
 * Staff "forgot password" requests (MOD-49). A request only puts the account on the
 * System Administrator's list; nothing about the account changes. The administrator
 * confirms who is asking (in person or by calling the number on file), then issues a
 * temporary password, which the person must replace at their next sign-in.
 *
 * Kept in account_lifecycle_events beside TEMPORARY_PASSWORD_ISSUED, so the account's
 * history reads as one timeline: requested → issued (or dismissed).
 */
@Injectable()
export class StaffPasswordResetService {
  private readonly logger = new Logger(StaffPasswordResetService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async request(email: string, ctx: { ipAddress?: string | undefined; userAgent?: string | undefined } = {}) {
    const wanted = email.trim();
    if (!wanted.includes('@')) return REQUEST_RECEIVED;

    const user = await this.prisma.user.findFirst({
      where: { email: { equals: wanted, mode: 'insensitive' } },
      select: { id: true, full_name: true, role: true, status: true, is_guest: true },
    });
    if (!user || user.is_guest || SELF_SERVICE_ROLES.has(user.role) || isAccountBlocked(user.status)) {
      return REQUEST_RECEIVED;
    }
    // One open request per account: asking again changes nothing and alerts nobody.
    if ((await this.openRequests([user.id])).has(user.id)) return REQUEST_RECEIVED;

    await this.prisma.$transaction(async (tx) => {
      await tx.account_lifecycle_events.create({
        data: { user_id: user.id, event_type: RESET_REQUESTED, reason: 'Asked on the sign-in page (forgot password)' },
      });
      await this.audit.logInTransaction(tx, {
        action: AuditAction.SYSTEM,
        entityType: 'user',
        entityId: user.id,
        moduleId: 'MOD-49',
        newValues: { event: RESET_REQUESTED },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });
    });

    // The request is saved; a failed alert must not undo it (the list still shows it).
    void this.alertAdministrators(user.id, user.full_name, user.role);
    return REQUEST_RECEIVED;
  }

  /** Open requests, newest first, with what the administrator needs to decide. */
  async listOpen(): Promise<PasswordResetRequestRow[]> {
    const since = new Date(Date.now() - REQUEST_OPEN_MS);
    const requested = await this.prisma.account_lifecycle_events.findMany({
      where: { event_type: RESET_REQUESTED, occurred_at: { gte: since } },
      orderBy: { occurred_at: 'desc' },
      select: { user_id: true },
    });
    const open = await this.openRequests([...new Set(requested.map((r) => r.user_id))]);
    if (open.size === 0) return [];

    const users = await this.prisma.user.findMany({
      where: { id: { in: [...open.keys()] } },
      select: {
        id: true,
        full_name: true,
        email: true,
        role: true,
        status: true,
        locked_until: true,
        user_mfa_totp: { select: { confirmed_at: true } },
        webauthn_credentials: { where: { is_active: true, revoked_at: null }, select: { id: true }, take: 1 },
        organization_memberships: {
          where: { is_active: true },
          orderBy: { joined_at: 'asc' },
          take: 1,
          select: { organizations: { select: { name: true } } },
        },
      },
    });
    const now = Date.now();
    return users
      .map((u) => ({
        userId: u.id,
        name: u.full_name,
        email: u.email,
        role: u.role,
        status: u.status,
        organization: u.organization_memberships[0]?.organizations.name ?? null,
        requestedAt: open.get(u.id)!.toISOString(),
        hasPasskey: u.webauthn_credentials.length > 0,
        hasAuthenticator: !!u.user_mfa_totp?.confirmed_at,
        locked: !!u.locked_until && u.locked_until.getTime() > now,
      }))
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  }

  async countOpen(): Promise<{ count: number }> {
    return { count: (await this.listOpen()).length };
  }

  /** Close a request without a new password, e.g. the person remembered it or could not be confirmed. */
  async dismiss(userId: string, reason: string, actorId: string) {
    const trimmed = typeof reason === 'string' ? reason.trim() : '';
    if (trimmed.length < 10) throw new BadRequestException('A reason of at least 10 characters is required');
    if (!(await this.openRequests([userId])).has(userId)) {
      throw new NotFoundException('This account has no open password reset request');
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.account_lifecycle_events.create({
        data: { user_id: userId, event_type: RESET_DISMISSED, performed_by_id: actorId, reason: trimmed },
      });
      await this.audit.logInTransaction(tx, {
        action: AuditAction.SYSTEM,
        actorId,
        entityType: 'user',
        entityId: userId,
        moduleId: 'MOD-49',
        newValues: { event: RESET_DISMISSED, reason: trimmed },
      });
    });
    return { userId, message: 'Request closed' };
  }

  /**
   * userId → time of the open request. A request is open until a temporary password is
   * issued, it is dismissed, or the person changes their password themselves (they
   * remembered it, or signed in with a passkey and changed it).
   */
  private async openRequests(userIds: string[]): Promise<Map<string, Date>> {
    const out = new Map<string, Date>();
    if (userIds.length === 0) return out;
    const since = new Date(Date.now() - REQUEST_OPEN_MS);
    const events = await this.prisma.account_lifecycle_events.findMany({
      where: {
        user_id: { in: userIds },
        event_type: { in: [RESET_REQUESTED, RESET_DISMISSED, TEMPORARY_PASSWORD_ISSUED] },
        occurred_at: { gte: since },
      },
      orderBy: { occurred_at: 'asc' },
      select: { user_id: true, event_type: true, occurred_at: true },
    });
    for (const e of events) {
      if (e.event_type === RESET_REQUESTED) {
        if (!out.has(e.user_id)) out.set(e.user_id, e.occurred_at);
      } else {
        out.delete(e.user_id);
      }
    }
    if (out.size === 0) return out;
    const changed = await this.prisma.user.findMany({
      where: { id: { in: [...out.keys()] } },
      select: { id: true, password_changed_at: true },
    });
    for (const u of changed) {
      const at = out.get(u.id);
      if (at && u.password_changed_at && u.password_changed_at > at) out.delete(u.id);
    }
    return out;
  }

  private async alertAdministrators(userId: string, name: string, role: string): Promise<void> {
    try {
      const admins = await this.prisma.user.findMany({
        where: { role: 'SYSTEM_ADMINISTRATOR', status: { notIn: ['SUSPENDED', 'DEACTIVATED'] }, id: { not: userId } },
        select: { id: true },
      });
      const roleName = role.replace(/_/g, ' ').toLowerCase();
      await Promise.all(admins.map((a) => this.notifications.create({
        userId: a.id,
        eventType: RESET_REQUESTED,
        title: 'Password reset request',
        body: `${name} (${roleName}) forgot their password. Confirm it is them, then give a temporary password in Users & Accounts.`,
        dataPayload: { userId },
      })));
    } catch (err) {
      this.logger.warn(`Could not alert administrators about a password reset request: ${String(err)}`);
    }
  }
}
