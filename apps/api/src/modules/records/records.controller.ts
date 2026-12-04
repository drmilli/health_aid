import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  StreamableFile,
} from "@nestjs/common";
import { Authorize } from "../../common/decorators/authorize.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { FilesRepository } from "./files.repository";
import { ClinicalService } from "./clinical.service";
import { TelehealthService } from "../telehealth";
import { TelehealthPageDto } from "../telehealth/dto/telehealth.dto";
import { FileUploadDto } from "./safeguards.dto";
@Controller("records")
@Authorize({ permissions: ["consultation:access"] })
export class RecordsController {
  constructor(
    private readonly files: FilesRepository,
    private readonly clinical: ClinicalService,
    private readonly telehealth: TelehealthService,
  ) {}
  @Get("timeline") @Header("Cache-Control", "no-store") timeline(
    @Req() r: AuthenticatedRequest,
    @Query() q: TelehealthPageDto,
  ) {
    return this.telehealth.mine(r.identity, q.offset);
  }
  @Get("consultations/:id") @Header("Cache-Control", "no-store") async record(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Query() q: TelehealthPageDto,
  ) {
    return {
      artifacts: await this.clinical.list(r.identity, id, q.offset),
      files: await this.files.list(r.identity, id, q.offset),
    };
  }
  @Post("consultations/:id/files") upload(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: FileUploadDto,
  ) {
    return this.files.upload(r.identity, id, d);
  }
  @Get("consultations/:id/files/:fileId")
  @Header("Cache-Control", "no-store")
  @Header("X-Content-Type-Options", "nosniff")
  async download(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("fileId", new ParseUUIDPipe()) fileId: string,
  ) {
    const rfile = await this.files.download(r.identity, id, fileId);
    return new StreamableFile(rfile.content, {
      type: rfile.type,
      disposition: 'attachment; filename="health-record"',
    });
  }
  @Delete("consultations/:id/files/:fileId") delete(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("fileId", new ParseUUIDPipe()) fileId: string,
  ) {
    return this.files.delete(r.identity, id, fileId);
  }
}
