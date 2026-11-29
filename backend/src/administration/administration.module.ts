import { Module } from '@nestjs/common';
import { BullModule, getQueueToken } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { AdministrationController } from './administration.controller';
import { AdministrationService } from './administration.service';
import { HEALTH_QUEUES, HEALTH_QUEUE_NAMES, SystemHealthService } from './system-health.service';
import { SmsActivityService } from './sms-activity.service';
import { StaffPasswordResetService } from './staff-password-reset.service';
import { StaffPasswordResetController } from './staff-password-reset.controller';
import { StorageProbe } from './storage-probe';
import { AuditModule } from '../audit/audit.module';
import { SessionsModule } from '../auth/sessions/sessions.module';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    AuditModule,
    SessionsModule,
    AuthModule,
    NotificationsModule,
    // Read-only handles for health counts; no worker is registered here.
    BullModule.registerQueue(...HEALTH_QUEUE_NAMES.map((name) => ({ name }))),
  ],
  controllers: [AdministrationController, StaffPasswordResetController],
  providers: [
    AdministrationService,
    SystemHealthService,
    SmsActivityService,
    StaffPasswordResetService,
    StorageProbe,
    {
      provide: HEALTH_QUEUES,
      inject: HEALTH_QUEUE_NAMES.map((name) => getQueueToken(name)),
      useFactory: (...queues: Queue[]) => queues,
    },
  ],
  exports: [AdministrationService],
})
export class AdministrationModule {}
