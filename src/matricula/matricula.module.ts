import { Module } from '@nestjs/common';
import { MatriculaController } from './matricula.controller';
import { MatriculaRepository } from './matricula.repository';
import { MatriculaService } from './matricula.service';

@Module({
  controllers: [MatriculaController],
  providers: [MatriculaService, MatriculaRepository],
})
export class MatriculaModule {}
