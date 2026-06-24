import { Module } from '@nestjs/common';
import { AsignacionLaboratorioController } from './asignacion-laboratorio.controller';
import { AsignacionLaboratorioRepository } from './asignacion-laboratorio.repository';
import { AsignacionLaboratorioService } from './asignacion-laboratorio.service';

@Module({
  controllers: [AsignacionLaboratorioController],
  providers: [
    AsignacionLaboratorioService,
    AsignacionLaboratorioRepository,
  ],
})
export class AsignacionLaboratorioModule {}
