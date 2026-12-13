import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { UsersModule } from "../users/users.module";
import { WalletModule } from "../wallet/wallet.module";
import { HygieneController } from "./hygiene.controller";
import { HygieneService } from "./hygiene.service";

@Module({
  imports: [DatabaseModule, UsersModule, WalletModule],
  providers: [HygieneService],
  controllers: [HygieneController],
})
export class HygieneModule {}
