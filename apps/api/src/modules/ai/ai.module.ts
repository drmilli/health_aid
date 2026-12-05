import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { ConfigModule } from "../../config/config.module";
import { UsersModule } from "../users/users.module";
import { DirectoryModule } from "../directory/directory.module";
import { SpecialtiesModule } from "../specialties/specialties.module";
import { SupportModule } from "../support/support.module";
import { TelehealthModule } from "../telehealth/telehealth.module";
import { AI_MODEL, NvidiaAdapter } from "../../integrations/ai/nvidia.adapter";
import { AiService } from "./ai.service";
import { AiController } from "./ai.controller";
@Module({
  imports: [
    DatabaseModule,
    ConfigModule,
    UsersModule,
    DirectoryModule,
    SpecialtiesModule,
    SupportModule,
    TelehealthModule,
  ],
  providers: [AiService, { provide: AI_MODEL, useClass: NvidiaAdapter }],
  controllers: [AiController],
})
export class AiModule {}
