import { strict as assert } from 'node:assert';
import {
  EstadoMatricula,
  PrismaClient,
} from '@prisma/client';
import { seedDemoData } from '../prisma/seed';

const prisma = new PrismaClient();
const baseUrl = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:3000/api';

interface HttpResult {
  status: number;
  body: unknown;
}

const ids = {
  carrera: 'carrera-desarrollo-software',
  materia1: 'materia-programacion-1',
  materia2: 'materia-programacion-2',
  materia3: 'materia-base-datos',
  materiaExtra: 'materia-redes',
  ciclo: 'ciclo-2026-2027',
  cicloInactivo: 'ciclo-inactivo',
  estudiante: 'estudiante-demo',
  estudiante2: 'estudiante-sin-matricula',
  laboratorio: 'laboratorio-1',
};

async function request(path: string, payload: unknown): Promise<HttpResult> {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });

  return { status: response.status, body: await response.json() };
}

async function getRequest(path: string): Promise<HttpResult> {
  const response = await fetch(`${baseUrl}${path}`);
  return { status: response.status, body: await response.json() };
}

function verifyStatus(name: string, result: HttpResult, expected: number): void {
  assert.equal(
    result.status,
    expected,
    `${name}: se esperaba HTTP ${expected}, se obtuvo ${result.status}: ${JSON.stringify(result.body)}`,
  );
  console.log(`[OK] ${name} -> HTTP ${result.status}`);
}

async function clearDatabase(): Promise<void> {
  await prisma.$transaction([
    prisma.asignacionLaboratorio.deleteMany(),
    prisma.matricula.deleteMany(),
    prisma.carreraMateria.deleteMany(),
    prisma.laboratorio.deleteMany(),
    prisma.materia.deleteMany(),
    prisma.ciclo.deleteMany(),
    prisma.estudiante.deleteMany(),
    prisma.carrera.deleteMany(),
  ]);
}

async function resetFixtures(includeValidationFixtures: boolean): Promise<void> {
  await clearDatabase();
  await prisma.carrera.create({
    data: { id: ids.carrera, nombre: 'Desarrollo de Software' },
  });
  await prisma.materia.createMany({
    data: [
      { id: ids.materia1, nombre: 'Programación 1' },
      { id: ids.materia2, nombre: 'Programación 2' },
      { id: ids.materia3, nombre: 'Base de Datos' },
      ...(includeValidationFixtures
        ? [{ id: ids.materiaExtra, nombre: 'Redes' }]
        : []),
    ],
  });
  await prisma.ciclo.createMany({
    data: [
      { id: ids.ciclo, nombre: '2026-2027', activo: true },
      ...(includeValidationFixtures
        ? [{ id: ids.cicloInactivo, nombre: '2025-2026', activo: false }]
        : []),
    ],
  });
  await prisma.estudiante.createMany({
    data: [
      { id: ids.estudiante, nombre: 'Estudiante Demo' },
      ...(includeValidationFixtures
        ? [
            {
              id: ids.estudiante2,
              nombre: 'Estudiante Sin Matrícula',
            },
          ]
        : []),
    ],
  });
  await prisma.laboratorio.create({
    data: { id: ids.laboratorio, nombre: 'Laboratorio 1', capacidad: 30 },
  });
}

async function testCarreraMaterias(): Promise<void> {
  console.log('\nCaso 1: Asignar materias a una carrera');

  verifyStatus(
    'carrera inexistente',
    await request('/carreras/materias/asignaciones', {
      carreraId: 'carrera-inexistente',
      materiaIds: [ids.materia1],
    }),
    404,
  );

  verifyStatus(
    'materia inexistente y rollback',
    await request('/carreras/materias/asignaciones', {
      carreraId: ids.carrera,
      materiaIds: [ids.materia1, 'materia-inexistente'],
    }),
    404,
  );
  assert.equal(await prisma.carreraMateria.count(), 0);

  verifyStatus(
    'IDs repetidos en el DTO',
    await request('/carreras/materias/asignaciones', {
      carreraId: ids.carrera,
      materiaIds: [ids.materia1, ids.materia1],
    }),
    400,
  );

  const success = await request('/carreras/materias/asignaciones', {
    carreraId: ids.carrera,
    materiaIds: [ids.materia1, ids.materia2, ids.materia3],
  });
  verifyStatus('asignación correcta de tres materias', success, 201);
  assert.deepEqual(success.body, {
    carrera: 'Desarrollo de Software',
    materias: ['Programación 1', 'Programación 2', 'Base de Datos'],
  });
  console.log(`     Respuesta: ${JSON.stringify(success.body)}`);

  verifyStatus(
    'materia ya asignada a la carrera',
    await request('/carreras/materias/asignaciones', {
      carreraId: ids.carrera,
      materiaIds: [ids.materia1],
    }),
    400,
  );
  assert.equal(await prisma.carreraMateria.count(), 3);
}

async function testMatricula(): Promise<void> {
  console.log('\nCaso 2: Registrar matrícula');
  const base = {
    estudianteId: ids.estudiante,
    carreraId: ids.carrera,
    cicloId: ids.ciclo,
  };

  verifyStatus(
    'ciclo inexistente',
    await request('/matriculas', { ...base, cicloId: 'ciclo-inexistente' }),
    404,
  );
  verifyStatus(
    'ciclo inactivo',
    await request('/matriculas', { ...base, cicloId: ids.cicloInactivo }),
    400,
  );
  verifyStatus(
    'carrera inexistente',
    await request('/matriculas', { ...base, carreraId: 'carrera-inexistente' }),
    404,
  );
  verifyStatus(
    'estudiante inexistente',
    await request('/matriculas', { ...base, estudianteId: 'estudiante-inexistente' }),
    404,
  );

  const success = await request('/matriculas', base);
  verifyStatus('matrícula activa correcta', success, 201);
  assert.deepEqual(success.body, {
    estudiante: 'Estudiante Demo',
    carrera: 'Desarrollo de Software',
    ciclo: '2026-2027',
    estado: 'ACTIVA',
  });
  console.log(`     Respuesta: ${JSON.stringify(success.body)}`);

  verifyStatus(
    'matrícula activa duplicada en el mismo ciclo',
    await request('/matriculas', base),
    400,
  );
  assert.equal(await prisma.matricula.count(), 1);
}

async function testAsignacionLaboratorio(): Promise<void> {
  console.log('\nCaso 3: Asignar laboratorio');
  const base = {
    cicloId: ids.ciclo,
    estudianteId: ids.estudiante,
    materiaId: ids.materia1,
    laboratorioId: ids.laboratorio,
  };

  verifyStatus(
    'ciclo inexistente',
    await request('/laboratorios/asignaciones', {
      ...base,
      cicloId: 'ciclo-inexistente',
    }),
    404,
  );
  verifyStatus(
    'ciclo inactivo',
    await request('/laboratorios/asignaciones', {
      ...base,
      cicloId: ids.cicloInactivo,
    }),
    400,
  );
  verifyStatus(
    'matrícula activa inexistente',
    await request('/laboratorios/asignaciones', {
      ...base,
      estudianteId: ids.estudiante2,
    }),
    404,
  );
  verifyStatus(
    'materia inexistente',
    await request('/laboratorios/asignaciones', {
      ...base,
      materiaId: 'materia-inexistente',
    }),
    404,
  );
  verifyStatus(
    'laboratorio inexistente',
    await request('/laboratorios/asignaciones', {
      ...base,
      laboratorioId: 'laboratorio-inexistente',
    }),
    404,
  );
  verifyStatus(
    'materia ajena a la carrera',
    await request('/laboratorios/asignaciones', {
      ...base,
      materiaId: ids.materiaExtra,
    }),
    400,
  );

  const success = await request('/laboratorios/asignaciones', base);
  verifyStatus('asignación correcta de laboratorio', success, 201);
  assert.deepEqual(success.body, {
    laboratorio: 'Laboratorio 1',
    materia: 'Programación 1',
    estudiante: 'Estudiante Demo',
    ciclo: '2026-2027',
  });
  console.log(`     Respuesta: ${JSON.stringify(success.body)}`);

  verifyStatus(
    'asignación duplicada estudiante/materia',
    await request('/laboratorios/asignaciones', base),
    400,
  );

  const matricula2 = await prisma.matricula.create({
    data: {
      estudianteId: ids.estudiante2,
      carreraId: ids.carrera,
      cicloId: ids.ciclo,
      estado: EstadoMatricula.ACTIVA,
    },
  });
  await prisma.laboratorio.update({
    where: { id: ids.laboratorio },
    data: { capacidad: 1 },
  });
  verifyStatus(
    'laboratorio sin capacidad disponible',
    await request('/laboratorios/asignaciones', {
      ...base,
      estudianteId: ids.estudiante2,
      materiaId: ids.materia2,
    }),
    400,
  );

  assert.equal(
    await prisma.asignacionLaboratorio.count({
      where: { matriculaId: matricula2.id },
    }),
    0,
    'La asignación sin capacidad debe revertirse por completo',
  );
  assert.equal(await prisma.asignacionLaboratorio.count(), 1);

  await prisma.matricula.delete({ where: { id: matricula2.id } });
  await prisma.laboratorio.update({
    where: { id: ids.laboratorio },
    data: { capacidad: 30 },
  });
}

async function testConsultasDerivadas(): Promise<void> {
  console.log('\nConsultas GET derivadas');

  const materias = await getRequest(`/carreras/${ids.carrera}/materias`);
  verifyStatus('materias asignadas a una carrera', materias, 200);
  assert.deepEqual(materias.body, {
    carrera: 'Desarrollo de Software',
    materias: ['Base de Datos', 'Programación 1', 'Programación 2'],
  });
  verifyStatus(
    'consulta de carrera inexistente',
    await getRequest('/carreras/carrera-inexistente/materias'),
    404,
  );

  const matriculas = await getRequest(
    `/estudiantes/${ids.estudiante}/matriculas`,
  );
  verifyStatus('matrículas de un estudiante', matriculas, 200);
  assert.deepEqual(matriculas.body, {
    estudiante: 'Estudiante Demo',
    matriculas: [
      {
        carrera: 'Desarrollo de Software',
        ciclo: '2026-2027',
        estado: 'ACTIVA',
      },
    ],
  });
  verifyStatus(
    'consulta de estudiante inexistente',
    await getRequest('/estudiantes/estudiante-inexistente/matriculas'),
    404,
  );

  const capacidad = await getRequest(
    `/ciclos/${ids.ciclo}/laboratorios/${ids.laboratorio}/capacidad`,
  );
  verifyStatus('capacidad derivada de laboratorio', capacidad, 200);
  assert.deepEqual(capacidad.body, {
    laboratorio: 'Laboratorio 1',
    ciclo: '2026-2027',
    capacidadTotal: 30,
    cuposOcupados: 1,
    cuposDisponibles: 29,
  });
  verifyStatus(
    'capacidad con ciclo inexistente',
    await getRequest(
      `/ciclos/ciclo-inexistente/laboratorios/${ids.laboratorio}/capacidad`,
    ),
    404,
  );
  verifyStatus(
    'capacidad con laboratorio inexistente',
    await getRequest(
      `/ciclos/${ids.ciclo}/laboratorios/laboratorio-inexistente/capacidad`,
    ),
    404,
  );

  const asignaciones = await getRequest(
    `/laboratorios/${ids.laboratorio}/asignaciones`,
  );
  verifyStatus('asignaciones de un laboratorio', asignaciones, 200);
  assert.deepEqual(asignaciones.body, {
    laboratorio: 'Laboratorio 1',
    asignaciones: [
      {
        estudiante: 'Estudiante Demo',
        materia: 'Programación 1',
        ciclo: '2026-2027',
      },
    ],
  });
  verifyStatus(
    'asignaciones de laboratorio inexistente',
    await getRequest('/laboratorios/laboratorio-inexistente/asignaciones'),
    404,
  );

  const resumen = await getRequest('/dashboard/resumen');
  verifyStatus('resumen general del dashboard', resumen, 200);
  assert.deepEqual(resumen.body, {
    totalCarreras: 1,
    totalMaterias: 4,
    totalEstudiantes: 2,
    totalMatriculasActivas: 1,
    totalLaboratorios: 1,
    totalAsignacionesLaboratorio: 1,
  });

  const catalogos = await getRequest('/dashboard/catalogos');
  verifyStatus('catálogos para estado del dashboard', catalogos, 200);
  const catalogosBody = catalogos.body as {
    carreras: unknown[];
    materias: unknown[];
    estudiantes: unknown[];
    ciclos: unknown[];
    laboratorios: unknown[];
  };
  assert.equal(catalogosBody.carreras.length, 1);
  assert.equal(catalogosBody.materias.length, 4);
  assert.equal(catalogosBody.estudiantes.length, 2);
  assert.equal(catalogosBody.ciclos.length, 2);
  assert.equal(catalogosBody.laboratorios.length, 1);

  const estadoCompleto = await getRequest('/dashboard/estado-completo');
  verifyStatus('estado completo para automatización', estadoCompleto, 200);
  const estadoCompletoBody = estadoCompleto.body as {
    resumen: { totalMatriculasActivas: number };
    materiasPorCarrera: unknown[];
    matriculasPorEstudiante: unknown[];
    capacidades: unknown[];
    asignacionesPorLaboratorio: unknown[];
  };
  assert.equal(estadoCompletoBody.resumen.totalMatriculasActivas, 1);
  assert.equal(estadoCompletoBody.materiasPorCarrera.length, 1);
  assert.equal(estadoCompletoBody.matriculasPorEstudiante.length, 2);
  assert.equal(estadoCompletoBody.capacidades.length, 2);
  assert.equal(estadoCompletoBody.asignacionesPorLaboratorio.length, 1);
}

async function main(): Promise<void> {
  await resetFixtures(true);
  try {
    await testCarreraMaterias();
    await testMatricula();
    await testAsignacionLaboratorio();
    await testConsultasDerivadas();
    console.log('\nResultado: 32 comprobaciones funcionales superadas.');
  } finally {
    await clearDatabase();
    await seedDemoData(prisma);
    console.log('Base restaurada con la semilla limpia, sin matrículas ni asignaciones.');
  }
}

main()
  .catch((error: unknown) => {
    console.error('\nFALLO FUNCIONAL');
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
