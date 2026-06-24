import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CarreraMateriaRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(
    operation: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(operation, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
  }

  findCarrera(tx: Prisma.TransactionClient, carreraId: string) {
    return tx.carrera.findUnique({ where: { id: carreraId } });
  }

  findMaterias(tx: Prisma.TransactionClient, materiaIds: string[]) {
    return tx.materia.findMany({ where: { id: { in: materiaIds } } });
  }

  findExistingMateriaIds(
    tx: Prisma.TransactionClient,
    carreraId: string,
    materiaIds: string[],
  ) {
    return tx.carreraMateria.findMany({
      where: { carreraId, materiaId: { in: materiaIds } },
      select: { materiaId: true, materia: { select: { nombre: true } } },
    });
  }

  async createAssignments(
    tx: Prisma.TransactionClient,
    carreraId: string,
    materiaIds: string[],
  ): Promise<void> {
    await tx.carreraMateria.createMany({
      data: materiaIds.map((materiaId) => ({ carreraId, materiaId })),
    });
  }

  findCarreraWithMaterias(carreraId: string) {
    return this.prisma.carrera.findUnique({
      where: { id: carreraId },
      select: {
        nombre: true,
        materias: {
          orderBy: { materia: { nombre: 'asc' } },
          select: { materia: { select: { nombre: true } } },
        },
      },
    });
  }
}
