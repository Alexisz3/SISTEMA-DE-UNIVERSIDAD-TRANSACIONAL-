import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { rethrowKnownPrismaError } from '../common/prisma-error.util';
import { CarreraMateriaRepository } from './carrera-materia.repository';
import { AsignarMateriasDto } from './dto/asignar-materias.dto';

export interface CarreraMateriasResponse {
  carrera: string;
  materias: string[];
}

@Injectable()
export class CarreraMateriaService {
  constructor(private readonly repository: CarreraMateriaRepository) {}

  async asignar(dto: AsignarMateriasDto): Promise<CarreraMateriasResponse> {
    try {
      return await this.repository.transaction(async (tx) => {
        const carrera = await this.repository.findCarrera(tx, dto.carreraId);
        if (!carrera) {
          throw new NotFoundException('La carrera no existe');
        }

        const materias = await this.repository.findMaterias(tx, dto.materiaIds);
        if (materias.length !== dto.materiaIds.length) {
          const encontradas = new Set(materias.map(({ id }) => id));
          const faltantes = dto.materiaIds.filter((id) => !encontradas.has(id));
          throw new NotFoundException(
            `Las siguientes materias no existen: ${faltantes.join(', ')}`,
          );
        }

        const existentes = await this.repository.findExistingMateriaIds(
          tx,
          dto.carreraId,
          dto.materiaIds,
        );
        if (existentes.length > 0) {
          throw new BadRequestException(
            `Materias ya asignadas a la carrera: ${existentes
              .map(({ materia }) => materia.nombre)
              .join(', ')}`,
          );
        }

        await this.repository.createAssignments(
          tx,
          dto.carreraId,
          dto.materiaIds,
        );
        const nombresPorId = new Map(
          materias.map(({ id, nombre }) => [id, nombre]),
        );

        return {
          carrera: carrera.nombre,
          materias: dto.materiaIds.map((id) => nombresPorId.get(id)!),
        };
      });
    } catch (error) {
      rethrowKnownPrismaError(
        error,
        'Una o más materias ya están asignadas a la carrera',
      );
    }
  }

  async consultarMaterias(carreraId: string): Promise<CarreraMateriasResponse> {
    const carrera = await this.repository.findCarreraWithMaterias(carreraId);
    if (!carrera) {
      throw new NotFoundException('La carrera no existe');
    }

    return {
      carrera: carrera.nombre,
      materias: carrera.materias.map(({ materia }) => materia.nombre),
    };
  }
}
