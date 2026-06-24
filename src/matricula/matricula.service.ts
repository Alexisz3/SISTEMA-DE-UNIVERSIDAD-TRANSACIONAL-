import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EstadoMatricula } from '@prisma/client';
import { rethrowKnownPrismaError } from '../common/prisma-error.util';
import { RegistrarMatriculaDto } from './dto/registrar-matricula.dto';
import { MatriculaRepository } from './matricula.repository';

export interface MatriculaResponse {
  estudiante: string;
  carrera: string;
  ciclo: string;
  estado: EstadoMatricula;
}

export interface MatriculasEstudianteResponse {
  estudiante: string;
  matriculas: Array<{
    carrera: string;
    ciclo: string;
    estado: EstadoMatricula;
  }>;
}

@Injectable()
export class MatriculaService {
  constructor(private readonly repository: MatriculaRepository) {}

  async registrar(dto: RegistrarMatriculaDto): Promise<MatriculaResponse> {
    try {
      return await this.repository.transaction(async (tx) => {
        const ciclo = await this.repository.findCiclo(tx, dto.cicloId);
        if (!ciclo) {
          throw new NotFoundException('El ciclo no existe');
        }
        if (!ciclo.activo) {
          throw new BadRequestException('El ciclo no está activo');
        }

        const carrera = await this.repository.findCarrera(tx, dto.carreraId);
        if (!carrera) {
          throw new NotFoundException('La carrera no existe');
        }

        const estudiante = await this.repository.findEstudiante(
          tx,
          dto.estudianteId,
        );
        if (!estudiante) {
          throw new NotFoundException('El estudiante no existe');
        }

        const activa = await this.repository.findActiveEnrollment(
          tx,
          dto.estudianteId,
          dto.cicloId,
        );
        if (activa) {
          throw new BadRequestException(
            'El estudiante ya posee una matrícula activa en este ciclo',
          );
        }

        const matricula = await this.repository.create(tx, dto);
        return {
          estudiante: matricula.estudiante.nombre,
          carrera: matricula.carrera.nombre,
          ciclo: matricula.ciclo.nombre,
          estado: matricula.estado,
        };
      });
    } catch (error) {
      rethrowKnownPrismaError(
        error,
        'El estudiante ya posee una matrícula activa en este ciclo',
      );
    }
  }

  async consultarPorEstudiante(
    estudianteId: string,
  ): Promise<MatriculasEstudianteResponse> {
    const estudiante =
      await this.repository.findEstudianteWithMatriculas(estudianteId);
    if (!estudiante) {
      throw new NotFoundException('El estudiante no existe');
    }

    return {
      estudiante: estudiante.nombre,
      matriculas: estudiante.matriculas.map(({ carrera, ciclo, estado }) => ({
        carrera: carrera.nombre,
        ciclo: ciclo.nombre,
        estado,
      })),
    };
  }
}
