import { IsEnum, IsString, Length } from 'class-validator';
import { Plan } from '@prisma/client';

export class CreateBillingSessionDto {
  @IsString()
  @Length(10, 100)
  apiKeyId!: string;

  @IsEnum(Plan)
  plan!: Plan;
}

export class ConfirmBillingSessionDto {
  @IsString()
  @Length(10, 200)
  sessionId!: string;
}
