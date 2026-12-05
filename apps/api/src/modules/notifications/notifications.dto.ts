import {
  IsBoolean,
  IsInt,
  IsString,
  IsUrl,
  Length,
  MaxLength,
  Min,
} from "class-validator";
export class NotificationPreferencesDto {
  @IsInt() @Min(1) version!: number;
  @IsBoolean() email!: boolean;
  @IsBoolean() sms!: boolean;
  @IsBoolean() push!: boolean;
}
export class PushSubscriptionDto {
  @IsUrl({ protocols: ["https"], require_protocol: true })
  @MaxLength(2048)
  endpoint!: string;
  @IsString() @Length(80, 100) p256dh!: string;
  @IsString() @Length(20, 30) auth!: string;
}
