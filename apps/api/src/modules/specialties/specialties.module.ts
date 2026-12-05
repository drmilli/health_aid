import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { SpecialtiesService } from "./specialties.service";
import { SpecialtiesController } from "./specialties.controller";
@Module({
  imports: [DatabaseModule],
  providers: [SpecialtiesService],
  controllers: [SpecialtiesController],
  exports: [SpecialtiesService],
})
export class SpecialtiesModule {}
