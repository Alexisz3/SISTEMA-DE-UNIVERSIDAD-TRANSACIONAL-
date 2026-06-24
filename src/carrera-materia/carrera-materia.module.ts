import { Module } from '@nestjs/common';
import { CarreraMateriaController } from './carrera-materia.controller';
import { CarreraMateriaRepository } from './carrera-materia.repository';
import { CarreraMateriaService } from './carrera-materia.service';

@Module({
  controllers: [CarreraMateriaController],
  providers: [CarreraMateriaService, CarreraMateriaRepository],
})
export class CarreraMateriaModule {}
