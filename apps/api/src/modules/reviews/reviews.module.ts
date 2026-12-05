import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { BookingsModule } from "../bookings/bookings.module";
import { ReviewsService } from "./reviews.service";
import { ReviewsController } from "./reviews.controller";
@Module({
  imports: [DatabaseModule, BookingsModule],
  providers: [ReviewsService],
  controllers: [ReviewsController],
})
export class ReviewsModule {}
