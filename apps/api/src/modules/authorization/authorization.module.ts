import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { UsersModule } from "../users/users.module";
import { AuthorizationRepository } from "./authorization.repository";
import { AuthorizationService } from "./authorization.service";
import { AuthorizationController } from "./authorization.controller";
@Module({
  imports: [DatabaseModule, UsersModule],
  providers: [AuthorizationRepository, AuthorizationService],
  controllers: [AuthorizationController],
  exports: [AuthorizationService],
})
export class AuthorizationModule {}
