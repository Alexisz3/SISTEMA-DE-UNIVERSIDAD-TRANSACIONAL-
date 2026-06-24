import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import {
  AsignacionLaboratorioResponse,
  AsignacionLaboratorioService,
} from './asignacion-laboratorio.service';
import { AsignarLaboratorioDto } from './dto/asignar-laboratorio.dto';

@Controller()
export class AsignacionLaboratorioController {
  constructor(private readonly service: AsignacionLaboratorioService) {}

  @Post('laboratorios/asignaciones')
  asignar(
    @Body() dto: AsignarLaboratorioDto,
  ): Promise<AsignacionLaboratorioResponse> {
    return this.service.asignar(dto);
  }

  @Get('ciclos/:cicloId/laboratorios/:laboratorioId/capacidad')
  consultarCapacidad(
    @Param('cicloId') cicloId: string,
    @Param('laboratorioId') laboratorioId: string,
  ) {
    return this.service.consultarCapacidad(cicloId, laboratorioId);
  }

  @Get('laboratorios/:laboratorioId/asignaciones')
  consultarAsignaciones(@Param('laboratorioId') laboratorioId: string) {
    return this.service.consultarAsignaciones(laboratorioId);
  }
}
