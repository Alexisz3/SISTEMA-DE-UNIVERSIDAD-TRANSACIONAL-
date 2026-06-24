import { Controller, Get } from '@nestjs/common';
import {
  DashboardCatalogosResponse,
  DashboardResumenResponse,
  DashboardService,
} from './dashboard.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Get('resumen')
  consultarResumen(): Promise<DashboardResumenResponse> {
    return this.service.consultarResumen();
  }

  @Get('catalogos')
  consultarCatalogos(): Promise<DashboardCatalogosResponse> {
    return this.service.consultarCatalogos();
  }

  @Get('estado-completo')
  consultarEstadoCompleto() {
    return this.service.consultarEstadoCompleto();
  }
}
