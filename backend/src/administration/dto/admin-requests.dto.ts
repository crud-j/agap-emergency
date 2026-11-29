import { ApiProperty } from '@nestjs/swagger';
import { IsDefined, IsEmail, IsEnum, MaxLength } from 'class-validator';
import { UserRole } from '@agap/shared';

export class ChangeRoleDto {
  @ApiProperty({ enum: UserRole })
  @IsEnum(UserRole)
  role!: UserRole;
}

export class ConfigValueDto {
  @ApiProperty({ description: 'Any JSON value' })
  @IsDefined()
  value!: unknown;
}

/** Public "forgot password" form on the staff sign-in page (MOD-49). */
export class StaffPasswordResetRequestDto {
  @ApiProperty({ example: 'dispatcher1@mdrrmo.bocaue.gov.ph' })
  @IsEmail()
  @MaxLength(255)
  email!: string;
}
