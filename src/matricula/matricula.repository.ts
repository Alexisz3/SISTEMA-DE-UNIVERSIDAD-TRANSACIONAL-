import { Injectable } from '@nestjs/common';
import { EstadoMatricula, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MatriculaRepository {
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

  findCarrera(tx: Prisma.TransactionClient, carreraId: string) {
    return tx.carrera.findUnique({ where: { id: carreraId } });
  }

  findEstudiante(tx: Prisma.TransactionClient, estudianteId: string) {
    return tx.estudiante.findUnique({ where: { id: estudianteId } });
  }

  findActiveEnrollment(
    tx: Prisma.TransactionClient,
    estudianteId: string,
    cicloId: string,
  ) {
    return tx.matricula.findFirst({
      where: { estudianteId, cicloId, estado: EstadoMatricula.ACTIVA },
    });
  }

  create(
    tx: Prisma.TransactionClient,
    data: { estudianteId: string; carreraId: string; cicloId: string },
  ) {
    return tx.matricula.create({
      data: { ...data, estado: EstadoMatricula.ACTIVA },
      select: {
        estado: true,
        estudiante: { select: { nombre: true } },
        carrera: { select: { nombre: true } },
        ciclo: { select: { nombre: true } },
      },
    });
  }

  findEstudianteWithMatriculas(estudianteId: string) {
    return this.prisma.estudiante.findUnique({
      where: { id: estudianteId },
      select: {
        nombre: true,
        matriculas: {
          orderBy: { createdAt: 'desc' },
          select: {
            carrera: { select: { nombre: true } },
            ciclo: { select: { nombre: true } },
            estado: true,
          },
        },
      },
    });
  }
}
