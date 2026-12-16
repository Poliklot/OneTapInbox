import { plainToInstance } from 'class-transformer';
import { IsOptional, IsString, validateSync } from 'class-validator';

class EnvSchema {
  @IsString() DATABASE_URL!: string;
  @IsString() REDIS_URL!: string;
  @IsString() JWT_SECRET!: string;
  @IsString() PORT!: string;
  @IsString() ADMIN_COOKIE_SECRET!: string;
  @IsOptional() @IsString() MAIL_FROM?: string;
  @IsOptional() @IsString() SMTP_HOST?: string;
  @IsOptional() @IsString() SMTP_PORT?: string;
  @IsOptional() @IsString() SMTP_USERNAME?: string;
  @IsOptional() @IsString() SMTP_USER?: string;
  @IsOptional() @IsString() SMTP_PASSWORD?: string;
  @IsOptional() @IsString() SMTP_PASS?: string;
  @IsOptional() @IsString() SMTP_SECURITY?: string;
  @IsOptional() @IsString() SMTP_TIMEOUT_MS?: string;
  @IsOptional() @IsString() SMTP_CLIENT_NAME?: string;
  @IsOptional() @IsString() ASSETS_BASE_URL?: string;
  @IsOptional() @IsString() CDN_HOSTS?: string;
}

export function validate(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvSchema, config, { enableImplicitConversion: true });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(errors.map(e => JSON.stringify(e.constraints ?? e)).join('; '));
  }
  // ВОЗВРАЩАЕМ ПЛОСКИЙ ОБЪЕКТ, а не класс
  return {
    DATABASE_URL: validated.DATABASE_URL,
    REDIS_URL: validated.REDIS_URL,
    JWT_SECRET: validated.JWT_SECRET,
    PORT: validated.PORT,
    ADMIN_COOKIE_SECRET: validated.ADMIN_COOKIE_SECRET,
    MAIL_FROM: validated.MAIL_FROM,
    SMTP_HOST: validated.SMTP_HOST,
    SMTP_PORT: validated.SMTP_PORT,
    SMTP_USERNAME: validated.SMTP_USERNAME,
    SMTP_USER: validated.SMTP_USER,
    SMTP_PASSWORD: validated.SMTP_PASSWORD,
    SMTP_PASS: validated.SMTP_PASS,
    SMTP_SECURITY: validated.SMTP_SECURITY,
    SMTP_TIMEOUT_MS: validated.SMTP_TIMEOUT_MS,
    SMTP_CLIENT_NAME: validated.SMTP_CLIENT_NAME,
    ASSETS_BASE_URL: validated.ASSETS_BASE_URL,
    CDN_HOSTS: validated.CDN_HOSTS,
  } as Record<string, unknown>;
}
