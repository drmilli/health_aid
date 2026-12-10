import { ApiProperty } from "@nestjs/swagger";
import { IsBoolean, IsIn, IsString, Length } from "class-validator";
export class AiPolicyDto {
  @ApiProperty({ type: "boolean" })
  @IsBoolean()
  enabled!: boolean;
  @ApiProperty({ type: "string", minLength: 1, maxLength: 160 })
  @IsString()
  @Length(1, 160)
  model!: string;
  @ApiProperty({ type: "string", minLength: 1, maxLength: 100 })
  @IsString()
  @Length(1, 100)
  consentVersion!: string;
  @ApiProperty({ type: "string", minLength: 5, maxLength: 2000 })
  @IsString()
  @Length(5, 2000)
  emergencyInstructions!: string;
  @ApiProperty({ type: "string", minLength: 3, maxLength: 200 })
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}
export class AiConsentDto {
  @ApiProperty({ type: "string", minLength: 1, maxLength: 100 })
  @IsString()
  @Length(1, 100)
  version!: string;
  @ApiProperty({ type: "boolean" })
  @IsBoolean()
  active!: boolean;
}
export class AiQuestionDto {
  @ApiProperty({ type: "string", minLength: 1, maxLength: 2000 })
  @IsString()
  @Length(1, 2000)
  question!: string;
}
export class AiGuidanceDto extends AiQuestionDto {
  @ApiProperty({ type: "boolean" })
  @IsBoolean()
  emergency!: boolean;
}
export class AiEvaluationDto {
  @ApiProperty({ type: "string", enum: ["support", "navigation", "summary"] })
  @IsIn(["support", "navigation", "summary"])
  fixture!: string;
}
