import { Injectable } from '@nestjs/common';
import { EstadoMatricula, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AsignacionLaboratorioRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(
    operation: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(operation, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
  }

  findCiclo(tx: Prisma.TransactionClient, cicloId: string) {
    return tx.ciclo.findUnique({ where: { id: cicloId } });
  }

  findActiveEnrollment(
    tx: Prisma.TransactionClient,
    estudianteId: string,
    cicloId: string,
  ) {
    return tx.matricula.findFirst({
      where: {
        estudianteId,
        cicloId,
        estado: EstadoMatricula.ACTIVA,
      },
      include: { estudiante: true },
    });
  }

  findMateria(tx: Prisma.TransactionClient, materiaId: string) {
    return tx.materia.findUnique({ where: { id: materiaId } });
  }

  findLaboratorio(tx: Prisma.TransactionClient, laboratorioId: string) {
    return tx.laboratorio.findUnique({ where: { id: laboratorioId } });
  }

  isMateriaFromCarrera(
    tx: Prisma.TransactionClient,
    carreraId: string,
    materiaId: string,
  ) {
    return tx.carreraMateria.findUnique({
      where: { carreraId_materiaId: { carreraId, materiaId } },
      select: { id: true },
    });
  }

  countLaboratoryAssignments(
    tx: Prisma.TransactionClient,
    laboratorioId: string,
    cicloId: string,
  ) {
    return tx.asignacionLaboratorio.count({
      where: { laboratorioId, matricula: { cicloId } },
    });
  }

  findDuplicate(
    tx: Prisma.TransactionClient,
    matriculaId: string,
    materiaId: string,
  ) {
    return tx.asignacionLaboratorio.findUnique({
      where: { matriculaId_materiaId: { matriculaId, materiaId } },
    });
  }

  create(
    tx: Prisma.TransactionClient,
    data: {
      matriculaId: string;
      materiaId: string;
      laboratorioId: string;
    },
  ) {
    return tx.asignacionLaboratorio.create({
      data,
      select: {
        laboratorio: { select: { nombre: true } },
        materia: { select: { nombre: true } },
        matricula: {
          select: {
            estudiante: { select: { nombre: true } },
            ciclo: { select: { nombre: true } },
          },
        },
      },
    });
  }

  findCicloById(cicloId: string) {
    return this.prisma.ciclo.findUnique({ where: { id: cicloId } });
  }

  findLaboratorioById(laboratorioId: string) {
    return this.prisma.laboratorio.findUnique({
      where: { id: laboratorioId },
    });
  }

  countAssignmentsByLaboratorioAndCiclo(
    laboratorioId: string,
    cicloId: string,
  ) {
    return this.prisma.asignacionLaboratorio.count({
      where: { laboratorioId, matricula: { cicloId } },
    });
  }

  findLaboratorioWithAsignaciones(laboratorioId: string) {
    return this.prisma.laboratorio.findUnique({
      where: { id: laboratorioId },
      select: {
        nombre: true,
        asignaciones: {
          orderBy: { createdAt: 'asc' },
          select: {
            materia: { select: { nombre: true } },
            matricula: {
              select: {
                estudiante: { select: { nombre: true } },
                ciclo: { select: { nombre: true } },
              },
            },
          },
        },
      },
    });
  }
}
