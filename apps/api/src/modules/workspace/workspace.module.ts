import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { AdminWorkspaceController, PartnerWorkspaceController, ProviderWorkspaceController } from "./workspace.controller";
import { WorkspaceService } from "./workspace.service";

@Module({
  imports: [DatabaseModule],
  providers: [WorkspaceService],
  controllers: [ProviderWorkspaceController, PartnerWorkspaceController, AdminWorkspaceController],
})
export class WorkspaceModule {}
