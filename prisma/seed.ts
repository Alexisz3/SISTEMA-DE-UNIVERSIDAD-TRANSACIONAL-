import { PrismaClient } from '@prisma/client';

export async function seedDemoData(prisma: PrismaClient): Promise<void> {
  // La semilla representa un punto de partida limpio para las pruebas manuales.
  await prisma.$transaction([
    prisma.asignacionLaboratorio.deleteMany(),
    prisma.matricula.deleteMany(),
    prisma.carreraMateria.deleteMany(),
  ]);

  const carreras = [
    ['carrera-desarrollo-software', 'Desarrollo de Software'],
    ['carrera-redes-telecomunicaciones', 'Redes y Telecomunicaciones'],
    ['carrera-diseno-digital', 'Diseño Digital'],
  ] as const;

  const materias = [
    ['materia-programacion-1', 'Programación 1'],
    ['materia-programacion-2', 'Programación 2'],
    ['materia-base-datos', 'Base de Datos'],
    ['materia-desarrollo-web', 'Desarrollo Web'],
    ['materia-pruebas-software', 'Pruebas de Software'],
    ['materia-redes-1', 'Redes 1'],
    ['materia-sistemas-operativos', 'Sistemas Operativos'],
    ['materia-seguridad-informatica', 'Seguridad Informática'],
    ['materia-experiencia-usuario', 'Experiencia de Usuario'],
    ['materia-diseno-interfaces', 'Diseño de Interfaces'],
  ] as const;

  const estudiantes = [
    ['estudiante-demo', 'Estudiante Demo'],
    ['estudiante-ana-torres', 'Ana Torres'],
    ['estudiante-bruno-lopez', 'Bruno López'],
    ['estudiante-carla-mendez', 'Carla Méndez'],
    ['estudiante-diego-ortiz', 'Diego Ortiz'],
    ['estudiante-elena-ruiz', 'Elena Ruiz'],
    ['estudiante-felipe-soto', 'Felipe Soto'],
    ['estudiante-gabriela-paz', 'Gabriela Paz'],
    ['estudiante-hugo-leon', 'Hugo León'],
    ['estudiante-ines-vega', 'Inés Vega'],
  ] as const;

  const ciclos = [
    ['ciclo-2026-2027', '2026-2027', true],
    ['ciclo-2025-2026', '2025-2026', false],
  ] as const;

  const laboratorios = [
    ['laboratorio-1', 'Laboratorio 1', 30],
    ['laboratorio-2', 'Laboratorio 2', 24],
    ['laboratorio-3', 'Laboratorio 3', 20],
    ['laboratorio-4', 'Laboratorio 4', 16],
  ] as const;

  for (const [id, nombre] of carreras) {
    await prisma.carrera.upsert({
      where: { id },
      update: { nombre },
      create: { id, nombre },
    });
  }

  for (const [id, nombre] of materias) {
    await prisma.materia.upsert({
      where: { id },
      update: { nombre },
      create: { id, nombre },
    });
  }

  for (const [id, nombre] of estudiantes) {
    await prisma.estudiante.upsert({
      where: { id },
      update: { nombre },
      create: { id, nombre },
    });
  }

  for (const [id, nombre, activo] of ciclos) {
    await prisma.ciclo.upsert({
      where: { id },
      update: { nombre, activo },
      create: { id, nombre, activo },
    });
  }

  for (const [id, nombre, capacidad] of laboratorios) {
    await prisma.laboratorio.upsert({
      where: { id },
      update: { nombre, capacidad },
      create: { id, nombre, capacidad },
    });
  }

  const carreraMaterias = [
    ['cm-software-programacion-1', 'carrera-desarrollo-software', 'materia-programacion-1'],
    ['cm-software-programacion-2', 'carrera-desarrollo-software', 'materia-programacion-2'],
    ['cm-software-base-datos', 'carrera-desarrollo-software', 'materia-base-datos'],
    ['cm-software-desarrollo-web', 'carrera-desarrollo-software', 'materia-desarrollo-web'],
    ['cm-redes-redes-1', 'carrera-redes-telecomunicaciones', 'materia-redes-1'],
    ['cm-redes-sistemas-operativos', 'carrera-redes-telecomunicaciones', 'materia-sistemas-operativos'],
    ['cm-redes-seguridad', 'carrera-redes-telecomunicaciones', 'materia-seguridad-informatica'],
    ['cm-diseno-experiencia-usuario', 'carrera-diseno-digital', 'materia-experiencia-usuario'],
  ] as const;

  for (const [id, carreraId, materiaId] of carreraMaterias) {
    await prisma.carreraMateria.upsert({
      where: { carreraId_materiaId: { carreraId, materiaId } },
      update: {},
      create: { id, carreraId, materiaId },
    });
  }

}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedDemoData(prisma)
    .catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
