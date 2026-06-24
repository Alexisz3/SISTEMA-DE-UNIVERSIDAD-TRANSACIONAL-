import { Injectable } from '@nestjs/common';
import { DashboardRepository } from './dashboard.repository';

export interface DashboardResumenResponse {
  totalCarreras: number;
  totalMaterias: number;
  totalEstudiantes: number;
  totalMatriculasActivas: number;
  totalLaboratorios: number;
  totalAsignacionesLaboratorio: number;
}

export interface DashboardCatalogosResponse {
  carreras: Array<{ id: string; nombre: string }>;
  materias: Array<{ id: string; nombre: string }>;
  estudiantes: Array<{ id: string; nombre: string }>;
  ciclos: Array<{ id: string; nombre: string; activo: boolean }>;
  laboratorios: Array<{ id: string; nombre: string; capacidad: number }>;
}

@Injectable()
export class DashboardService {
  constructor(private readonly repository: DashboardRepository) {}

  consultarResumen(): Promise<DashboardResumenResponse> {
    return this.repository.getTotals();
  }

  consultarCatalogos(): Promise<DashboardCatalogosResponse> {
    return this.repository.getCatalogos();
  }

  async consultarEstadoCompleto() {
    const data = await this.repository.getFullStateData();
    const totalMatriculasActivas = data.estudiantes.reduce(
      (total, estudiante) =>
        total +
        estudiante.matriculas.filter(({ estado }) => estado === 'ACTIVA').length,
      0,
    );
    const totalAsignacionesLaboratorio = data.laboratorios.reduce(
      (total, laboratorio) => total + laboratorio.asignaciones.length,
      0,
    );

    const resumen: DashboardResumenResponse = {
      totalCarreras: data.carreras.length,
      totalMaterias: data.materias.length,
      totalEstudiantes: data.estudiantes.length,
      totalMatriculasActivas,
      totalLaboratorios: data.laboratorios.length,
      totalAsignacionesLaboratorio,
    };

    const catalogos: DashboardCatalogosResponse = {
      carreras: data.carreras.map(({ id, nombre }) => ({ id, nombre })),
      materias: data.materias,
      estudiantes: data.estudiantes.map(({ id, nombre }) => ({ id, nombre })),
      ciclos: data.ciclos,
      laboratorios: data.laboratorios.map(({ id, nombre, capacidad }) => ({
        id,
        nombre,
        capacidad,
      })),
    };

    const materiasPorCarrera = data.carreras.map(
      ({ id, nombre, materias }) => ({
        carreraId: id,
        carrera: nombre,
        materias: materias.map(({ materia }) => materia),
      }),
    );

    const matriculasPorEstudiante = data.estudiantes.map(
      ({ id, nombre, matriculas }) => ({
        estudianteId: id,
        estudiante: nombre,
        matriculas: matriculas.map(({ id: matriculaId, estado, carrera, ciclo }) => ({
          matriculaId,
          carreraId: carrera.id,
          carrera: carrera.nombre,
          cicloId: ciclo.id,
          ciclo: ciclo.nombre,
          cicloActivo: ciclo.activo,
          estado,
        })),
      }),
    );

    const capacidades = data.ciclos.flatMap((ciclo) =>
      data.laboratorios.map((laboratorio) => {
        const cuposOcupados = laboratorio.asignaciones.filter(
          ({ matricula }) => matricula.ciclo.id === ciclo.id,
        ).length;
        return {
          cicloId: ciclo.id,
          ciclo: ciclo.nombre,
          cicloActivo: ciclo.activo,
          laboratorioId: laboratorio.id,
          laboratorio: laboratorio.nombre,
          capacidadTotal: laboratorio.capacidad,
          cuposOcupados,
          cuposDisponibles: Math.max(
            laboratorio.capacidad - cuposOcupados,
            0,
          ),
        };
      }),
    );

    const asignacionesPorLaboratorio = data.laboratorios.map(
      ({ id, nombre, asignaciones }) => ({
        laboratorioId: id,
        laboratorio: nombre,
        asignaciones: asignaciones.map(({ id: asignacionId, materia, matricula }) => ({
          asignacionId,
          matriculaId: matricula.id,
          estudianteId: matricula.estudiante.id,
          estudiante: matricula.estudiante.nombre,
          materiaId: materia.id,
          materia: materia.nombre,
          cicloId: matricula.ciclo.id,
          ciclo: matricula.ciclo.nombre,
        })),
      }),
    );

    return {
      resumen,
      catalogos,
      materiasPorCarrera,
      matriculasPorEstudiante,
      capacidades,
      asignacionesPorLaboratorio,
    };
  }
}
