import { Injectable } from '@nestjs/common';
import { EstadoMatricula } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getTotals() {
    const [
      totalCarreras,
      totalMaterias,
      totalEstudiantes,
      totalMatriculasActivas,
      totalLaboratorios,
      totalAsignacionesLaboratorio,
    ] = await this.prisma.$transaction([
      this.prisma.carrera.count(),
      this.prisma.materia.count(),
      this.prisma.estudiante.count(),
      this.prisma.matricula.count({
        where: { estado: EstadoMatricula.ACTIVA },
      }),
      this.prisma.laboratorio.count(),
      this.prisma.asignacionLaboratorio.count(),
    ]);

    return {
      totalCarreras,
      totalMaterias,
      totalEstudiantes,
      totalMatriculasActivas,
      totalLaboratorios,
      totalAsignacionesLaboratorio,
    };
  }

  async getCatalogos() {
    const [carreras, materias, estudiantes, ciclos, laboratorios] =
      await this.prisma.$transaction([
        this.prisma.carrera.findMany({
          orderBy: { nombre: 'asc' },
          select: { id: true, nombre: true },
        }),
        this.prisma.materia.findMany({
          orderBy: { nombre: 'asc' },
          select: { id: true, nombre: true },
        }),
        this.prisma.estudiante.findMany({
          orderBy: { nombre: 'asc' },
          select: { id: true, nombre: true },
        }),
        this.prisma.ciclo.findMany({
          orderBy: { nombre: 'desc' },
          select: { id: true, nombre: true, activo: true },
        }),
        this.prisma.laboratorio.findMany({
          orderBy: { nombre: 'asc' },
          select: { id: true, nombre: true, capacidad: true },
        }),
      ]);

    return { carreras, materias, estudiantes, ciclos, laboratorios };
  }

  getFullStateData() {
    return this.prisma.$transaction(async (tx) => {
      const [carreras, materias, estudiantes, ciclos, laboratorios] =
        await Promise.all([
          tx.carrera.findMany({
            orderBy: { nombre: 'asc' },
            select: {
              id: true,
              nombre: true,
              materias: {
                orderBy: { materia: { nombre: 'asc' } },
                select: { materia: { select: { id: true, nombre: true } } },
              },
            },
          }),
          tx.materia.findMany({
            orderBy: { nombre: 'asc' },
            select: { id: true, nombre: true },
          }),
          tx.estudiante.findMany({
            orderBy: { nombre: 'asc' },
            select: {
              id: true,
              nombre: true,
              matriculas: {
                orderBy: { createdAt: 'desc' },
                select: {
                  id: true,
                  estado: true,
                  carrera: { select: { id: true, nombre: true } },
                  ciclo: {
                    select: { id: true, nombre: true, activo: true },
                  },
                },
              },
            },
          }),
          tx.ciclo.findMany({
            orderBy: { nombre: 'desc' },
            select: { id: true, nombre: true, activo: true },
          }),
          tx.laboratorio.findMany({
            orderBy: { nombre: 'asc' },
            select: {
              id: true,
              nombre: true,
              capacidad: true,
              asignaciones: {
                orderBy: { createdAt: 'asc' },
                select: {
                  id: true,
                  materia: { select: { id: true, nombre: true } },
                  matricula: {
                    select: {
                      id: true,
                      estudiante: { select: { id: true, nombre: true } },
                      ciclo: { select: { id: true, nombre: true } },
                    },
                  },
                },
              },
            },
          }),
        ]);

      return { carreras, materias, estudiantes, ciclos, laboratorios };
    });
  }
}
