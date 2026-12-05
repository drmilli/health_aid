import { IsBoolean, IsIn, IsString, Length } from "class-validator";
export class AiPolicyDto {
  @IsBoolean() enabled!: boolean;
  @IsString() @Length(1, 160) model!: string;
  @IsString() @Length(1, 100) consentVersion!: string;
  @IsString() @Length(5, 2000) emergencyInstructions!: string;
  @IsString() @Length(3, 200) evidenceReference!: string;
}
export class AiConsentDto {
  @IsString() @Length(1, 100) version!: string;
  @IsBoolean() active!: boolean;
}
export class AiQuestionDto {
  @IsString() @Length(1, 2000) question!: string;
}
export class AiGuidanceDto extends AiQuestionDto {
  @IsBoolean() emergency!: boolean;
}
export class AiEvaluationDto {
  @IsIn(["support", "navigation", "summary"]) fixture!: string;
}
