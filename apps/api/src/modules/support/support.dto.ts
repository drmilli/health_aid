import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
} from "class-validator";
export class TicketDto {
  @IsUUID() requestKey!: string;
  @IsIn(["account", "booking", "payment", "technical", "complaint"])
  category!: string;
  @IsString() @Length(1, 160) subject!: string;
  @IsString() @Length(1, 4000) message!: string;
}
export class SupportMessageDto {
  @IsUUID() requestKey!: string;
  @IsString() @Length(1, 4000) body!: string;
}
export class TicketActionDto {
  @IsInt() @Min(1) version!: number;
  @IsIn(["claim", "escalate", "resolve", "close", "reopen"]) action!: string;
  @IsString() @Length(3, 200) evidenceReference!: string;
}
export class ArticleDto {
  @IsString() @Length(1, 160) title!: string;
  @IsString() @Length(1, 20000) body!: string;
  @IsBoolean() published!: boolean;
  @IsOptional() @IsInt() @Min(1) version?: number;
}
