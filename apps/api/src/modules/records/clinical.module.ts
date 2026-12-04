import { DirectoryModule } from "../directory/directory.module";
import { StorageModule } from "../../integrations/storage/storage.module";
import {
  FILE_SCANNER,
  HttpFileScanner,
} from "../../integrations/storage/file-scanner";
import { FilesRepository } from "./files.repository";
import { RecordsController } from "./records.controller";
import { SafeguardsRepository } from "./safeguards.repository";
import { SafeguardsController } from "./safeguards.controller";
import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { TelehealthModule } from "../telehealth/telehealth.module";
import { ClinicalController } from "./clinical.controller";
import { ClinicalRepository } from "./clinical.repository";
import { ClinicalService } from "./clinical.service";
@Module({
  imports: [DatabaseModule, TelehealthModule, DirectoryModule, StorageModule],
  controllers: [ClinicalController, RecordsController, SafeguardsController],
  providers: [
    ClinicalRepository,
    ClinicalService,
    FilesRepository,
    SafeguardsRepository,
    { provide: FILE_SCANNER, useClass: HttpFileScanner },
  ],
  exports: [ClinicalService, FilesRepository],
})
export class ClinicalModule {}
