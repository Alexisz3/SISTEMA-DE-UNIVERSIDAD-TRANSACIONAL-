import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { RegistrarMatriculaDto } from './dto/registrar-matricula.dto';
import { MatriculaResponse, MatriculaService } from './matricula.service';

@Controller()
export class MatriculaController {
  constructor(private readonly service: MatriculaService) {}

  @Post('matriculas')
  registrar(@Body() dto: RegistrarMatriculaDto): Promise<MatriculaResponse> {
    return this.service.registrar(dto);
  }

  @Get('estudiantes/:estudianteId/matriculas')
  consultarPorEstudiante(@Param('estudianteId') estudianteId: string) {
    return this.service.consultarPorEstudiante(estudianteId);
  }
}
