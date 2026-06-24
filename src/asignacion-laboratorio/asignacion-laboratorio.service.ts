import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { rethrowKnownPrismaError } from '../common/prisma-error.util';
import { AsignacionLaboratorioRepository } from './asignacion-laboratorio.repository';
import { AsignarLaboratorioDto } from './dto/asignar-laboratorio.dto';

export interface AsignacionLaboratorioResponse {
  laboratorio: string;
  materia: string;
  estudiante: string;
  ciclo: string;
}

export interface CapacidadLaboratorioResponse {
  laboratorio: string;
  ciclo: string;
  capacidadTotal: number;
  cuposOcupados: number;
  cuposDisponibles: number;
}

export interface AsignacionesLaboratorioResponse {
  laboratorio: string;
  asignaciones: Array<{
    estudiante: string;
    materia: string;
    ciclo: string;
  }>;
}

@Injectable()
export class AsignacionLaboratorioService {
  constructor(
    private readonly repository: AsignacionLaboratorioRepository,
  ) {}

  async asignar(
    dto: AsignarLaboratorioDto,
  ): Promise<AsignacionLaboratorioResponse> {
    try {
      return await this.repository.transaction(async (tx) => {
        const ciclo = await this.repository.findCiclo(tx, dto.cicloId);
        if (!ciclo) {
          throw new NotFoundException('El ciclo no existe');
        }
        if (!ciclo.activo) {
          throw new BadRequestException('El ciclo no está activo');
        }

        const matricula = await this.repository.findActiveEnrollment(
          tx,
          dto.estudianteId,
          dto.cicloId,
        );
        if (!matricula) {
          throw new NotFoundException(
            'No existe una matrícula activa para el estudiante en este ciclo',
          );
        }

        const materia = await this.repository.findMateria(tx, dto.materiaId);
        if (!materia) {
          throw new NotFoundException('La materia no existe');
        }

        const laboratorio = await this.repository.findLaboratorio(
          tx,
          dto.laboratorioId,
        );
        if (!laboratorio) {
          throw new NotFoundException('El laboratorio no existe');
        }
        if (laboratorio.capacidad <= 0) {
          throw new BadRequestException(
            'El laboratorio debe tener una capacidad mayor que cero',
          );
        }

        const pertenece = await this.repository.isMateriaFromCarrera(
          tx,
          matricula.carreraId,
          dto.materiaId,
        );
        if (!pertenece) {
          throw new BadRequestException(
            'La materia no está asignada a la carrera del estudiante',
          );
        }

        const ocupados = await this.repository.countLaboratoryAssignments(
          tx,
          dto.laboratorioId,
          dto.cicloId,
        );
        if (ocupados >= laboratorio.capacidad) {
          throw new BadRequestException(
            'El laboratorio no tiene capacidad disponible en este ciclo',
          );
        }

        const duplicada = await this.repository.findDuplicate(
          tx,
          matricula.id,
          dto.materiaId,
        );
        if (duplicada) {
          throw new BadRequestException(
            'El estudiante ya tiene un laboratorio asignado para esta materia',
          );
        }

        const asignacion = await this.repository.create(tx, {
          matriculaId: matricula.id,
          materiaId: dto.materiaId,
          laboratorioId: dto.laboratorioId,
        });

        return {
          laboratorio: asignacion.laboratorio.nombre,
          materia: asignacion.materia.nombre,
          estudiante: asignacion.matricula.estudiante.nombre,
          ciclo: asignacion.matricula.ciclo.nombre,
        };
      });
    } catch (error) {
      rethrowKnownPrismaError(
        error,
        'El estudiante ya tiene un laboratorio asignado para esta materia',
      );
    }
  }

  async consultarCapacidad(
    cicloId: string,
    laboratorioId: string,
  ): Promise<CapacidadLaboratorioResponse> {
    const ciclo = await this.repository.findCicloById(cicloId);
    if (!ciclo) {
      throw new NotFoundException('El ciclo no existe');
    }

    const laboratorio =
      await this.repository.findLaboratorioById(laboratorioId);
    if (!laboratorio) {
      throw new NotFoundException('El laboratorio no existe');
    }

    const cuposOcupados =
      await this.repository.countAssignmentsByLaboratorioAndCiclo(
        laboratorioId,
        cicloId,
      );

    return {
      laboratorio: laboratorio.nombre,
      ciclo: ciclo.nombre,
      capacidadTotal: laboratorio.capacidad,
      cuposOcupados,
      cuposDisponibles: Math.max(laboratorio.capacidad - cuposOcupados, 0),
    };
  }

  async consultarAsignaciones(
    laboratorioId: string,
  ): Promise<AsignacionesLaboratorioResponse> {
    const laboratorio =
      await this.repository.findLaboratorioWithAsignaciones(laboratorioId);
    if (!laboratorio) {
      throw new NotFoundException('El laboratorio no existe');
    }

    return {
      laboratorio: laboratorio.nombre,
      asignaciones: laboratorio.asignaciones.map(
        ({ materia, matricula }) => ({
          estudiante: matricula.estudiante.nombre,
          materia: materia.nombre,
          ciclo: matricula.ciclo.nombre,
        }),
      ),
    };
  }
}
