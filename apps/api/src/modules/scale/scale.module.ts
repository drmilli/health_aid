import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { UsersModule } from "../users/users.module";
import { ScaleService } from "./scale.service";
import { ScaleController } from "./scale.controller";
@Module({
  imports: [DatabaseModule, UsersModule],
  providers: [ScaleService],
  controllers: [ScaleController],
})
export class ScaleModule {}
