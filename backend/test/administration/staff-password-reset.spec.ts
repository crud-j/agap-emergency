import { BadRequestException, NotFoundException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import {
  REQUEST_RECEIVED,
  RESET_DISMISSED,
  RESET_REQUESTED,
  StaffPasswordResetService,
  TEMPORARY_PASSWORD_ISSUED,
} from '../../src/administration/staff-password-reset.service';

const USER_ID = uuidv4();
const ADMIN_ID = uuidv4();
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000);

/** Staff "forgot password" requests (MOD-49): queue only, same answer for every email. */
describe('StaffPasswordResetService', () => {
  function build(opts: {
    user?: Record<string, unknown> | null;
    events?: Array<{ user_id: string; event_type: string; occurred_at: Date }>;
    passwordChangedAt?: Date | null;
  } = {}) {
    const tx = {
      account_lifecycle_events: { create: jest.fn() },
    };
    const prisma = {
      user: {
        findFirst: jest.fn().mockResolvedValue(
          opts.user === undefined
            ? { id: USER_ID, full_name: 'Juan dela Cruz', role: 'DISPATCHER', status: 'ACTIVE', is_guest: false }
            : opts.user,
        ),
        findMany: jest.fn().mockResolvedValue([{ id: USER_ID, password_changed_at: opts.passwordChangedAt ?? null }]),
      },
      account_lifecycle_events: { findMany: jest.fn().mockResolvedValue(opts.events ?? []) },
      $transaction: jest.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
    };
    const audit = { logInTransaction: jest.fn() };
    const notifications = { create: jest.fn().mockResolvedValue({}) };
    const service = new StaffPasswordResetService(prisma as any, audit as any, notifications as any);
    return { service, prisma, tx, audit };
  }

  it('queues a request for a staff account and audits it', async () => {
    const { service, tx, audit } = build();
    await expect(service.request('Dispatcher1@MDRRMO.bocaue.gov.ph')).resolves.toEqual(REQUEST_RECEIVED);
    expect(tx.account_lifecycle_events.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ user_id: USER_ID, event_type: RESET_REQUESTED }),
    });
    expect(audit.logInTransaction).toHaveBeenCalledWith(tx, expect.objectContaining({
      entityId: USER_ID, moduleId: 'MOD-49', newValues: { event: RESET_REQUESTED },
    }));
  });

  it.each([
    ['an unknown email', null],
    ['a citizen (resets by texted code)', { id: USER_ID, full_name: 'C', role: 'CITIZEN', status: 'ACTIVE', is_guest: false }],
    ['a guest', { id: USER_ID, full_name: 'G', role: 'BYSTANDER', status: 'ACTIVE', is_guest: true }],
    ['a deactivated account', { id: USER_ID, full_name: 'D', role: 'DISPATCHER', status: 'DEACTIVATED', is_guest: false }],
  ])('gives the same answer and records nothing for %s', async (_label, user) => {
    const { service, tx } = build({ user });
    await expect(service.request('someone@example.com')).resolves.toEqual(REQUEST_RECEIVED);
    expect(tx.account_lifecycle_events.create).not.toHaveBeenCalled();
  });

  it('does not queue a second request while one is open', async () => {
    const { service, tx } = build({ events: [{ user_id: USER_ID, event_type: RESET_REQUESTED, occurred_at: minutesAgo(30) }] });
    await service.request('dispatcher1@mdrrmo.bocaue.gov.ph');
    expect(tx.account_lifecycle_events.create).not.toHaveBeenCalled();
  });

  it.each([
    ['a temporary password was issued', [{ event_type: TEMPORARY_PASSWORD_ISSUED, occurred_at: minutesAgo(10) }], null],
    ['it was dismissed', [{ event_type: RESET_DISMISSED, occurred_at: minutesAgo(10) }], null],
    ['the person changed their password themselves', [], minutesAgo(5)],
  ])('a request is closed once %s', async (_label, later, changedAt) => {
    const events = [
      { user_id: USER_ID, event_type: RESET_REQUESTED, occurred_at: minutesAgo(30) },
      ...later.map((e) => ({ user_id: USER_ID, ...e })),
    ];
    const { service } = build({ events, passwordChangedAt: changedAt });
    await expect(service.dismiss(USER_ID, 'Remembered the password', ADMIN_ID)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('a new request after an answered one is open again', async () => {
    const { service, tx } = build({
      events: [
        { user_id: USER_ID, event_type: RESET_REQUESTED, occurred_at: minutesAgo(60) },
        { user_id: USER_ID, event_type: TEMPORARY_PASSWORD_ISSUED, occurred_at: minutesAgo(50) },
        { user_id: USER_ID, event_type: RESET_REQUESTED, occurred_at: minutesAgo(5) },
      ],
    });
    await service.dismiss(USER_ID, 'Could not reach them by phone', ADMIN_ID);
    expect(tx.account_lifecycle_events.create).toHaveBeenCalledWith({
      data: { user_id: USER_ID, event_type: RESET_DISMISSED, performed_by_id: ADMIN_ID, reason: 'Could not reach them by phone' },
    });
  });

  it('dismissing needs a reason', async () => {
    const { service } = build({ events: [{ user_id: USER_ID, event_type: RESET_REQUESTED, occurred_at: minutesAgo(5) }] });
    await expect(service.dismiss(USER_ID, 'no', ADMIN_ID)).rejects.toBeInstanceOf(BadRequestException);
  });
});
