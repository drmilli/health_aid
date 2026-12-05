import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { PaymentsModule } from "../payments/payments.module";
import { UsersModule } from "../users/users.module";
import { WalletService } from "./wallet.service";
import { WalletController, WalletAdminController } from "./wallet.controller";
@Module({
  imports: [DatabaseModule, PaymentsModule, UsersModule],
  controllers: [WalletController, WalletAdminController],
  providers: [WalletService],
  exports: [WalletService],
})
export class WalletModule {}
