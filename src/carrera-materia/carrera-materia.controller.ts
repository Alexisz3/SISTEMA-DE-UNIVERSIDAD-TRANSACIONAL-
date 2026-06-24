import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import {
  CarreraMateriasResponse,
  CarreraMateriaService,
} from './carrera-materia.service';
import { AsignarMateriasDto } from './dto/asignar-materias.dto';

@Controller('carreras')
export class CarreraMateriaController {
  constructor(private readonly service: CarreraMateriaService) {}

  @Post('materias/asignaciones')
  @HttpCode(HttpStatus.CREATED)
  asignar(@Body() dto: AsignarMateriasDto): Promise<CarreraMateriasResponse> {
    return this.service.asignar(dto);
  }

  @Get(':carreraId/materias')
  consultarMaterias(
    @Param('carreraId') carreraId: string,
  ): Promise<CarreraMateriasResponse> {
    return this.service.consultarMaterias(carreraId);
  }
}
