import { IsEmail, IsString, Length } from 'class-validator';

export class MagicLinkRequestDto {
  @IsEmail()
  email!: string;
}

export class MagicLinkVerifyDto {
  @IsString()
  @Length(10, 200)
  token!: string;
}
