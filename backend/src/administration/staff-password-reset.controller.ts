import { Body, Controller, HttpCode, Post, Request } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator';
import { authContextFromRequest } from '../auth/request-context';
import { StaffPasswordResetService } from './staff-password-reset.service';
import { StaffPasswordResetRequestDto } from './dto/admin-requests.dto';

/**
 * Staff "forgot password" (MOD-49). Signed-out, so it is public and tightly rate-limited.
 * It only queues a request for a System Administrator; it never changes the account
 * and answers the same way for every email.
 */
@ApiTags('auth')
@Controller({ path: 'auth/staff-password-reset', version: '1' })
export class StaffPasswordResetController {
  constructor(private readonly resets: StaffPasswordResetService) {}

  @Post()
  @Public()
  @HttpCode(202)
  @Throttle({ burst: { ttl: 60000, limit: 3 }, sustained: { ttl: 900000, limit: 10 } })
  @ApiOperation({ summary: 'Ask a System Administrator for a temporary password (staff accounts)' })
  async request(@Body() dto: StaffPasswordResetRequestDto, @Request() req: any) {
    return this.resets.request(dto.email, authContextFromRequest(req));
  }
}
