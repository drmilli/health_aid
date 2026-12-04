import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { DirectoryModule } from "../directory/directory.module";
import { UsersModule } from "../users/users.module";
import { AuthorizationModule } from "../authorization/authorization.module";
import {
  VIDEO,
  DailyVideoAdapter,
} from "../../integrations/video/video.adapter";
import { TelehealthRepository } from "./telehealth.repository";
import { TelehealthService } from "./telehealth.service";
import { TelehealthController } from "./telehealth.controller";
@Module({
  imports: [DatabaseModule, DirectoryModule, UsersModule, AuthorizationModule],
  providers: [
    TelehealthRepository,
    TelehealthService,
    { provide: VIDEO, useClass: DailyVideoAdapter },
  ],
  controllers: [TelehealthController],
  exports: [TelehealthService],
})
export class TelehealthModule {}
