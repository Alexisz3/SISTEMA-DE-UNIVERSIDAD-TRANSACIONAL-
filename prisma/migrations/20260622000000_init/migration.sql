CREATE TYPE "EstadoMatricula" AS ENUM ('ACTIVA', 'INACTIVA');

CREATE TABLE "Carrera" (
  "id" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Carrera_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Materia" (
  "id" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Materia_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CarreraMateria" (
  "id" TEXT NOT NULL,
  "carreraId" TEXT NOT NULL,
  "materiaId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CarreraMateria_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Estudiante" (
  "id" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Estudiante_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Ciclo" (
  "id" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  "activo" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Ciclo_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Matricula" (
  "id" TEXT NOT NULL,
  "estudianteId" TEXT NOT NULL,
  "carreraId" TEXT NOT NULL,
  "cicloId" TEXT NOT NULL,
  "estado" "EstadoMatricula" NOT NULL DEFAULT 'ACTIVA',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Matricula_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Laboratorio" (
  "id" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  "capacidad" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Laboratorio_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Laboratorio_capacidad_check" CHECK ("capacidad" > 0)
);

CREATE TABLE "AsignacionLaboratorio" (
  "id" TEXT NOT NULL,
  "matriculaId" TEXT NOT NULL,
  "materiaId" TEXT NOT NULL,
  "laboratorioId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AsignacionLaboratorio_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Carrera_nombre_key" ON "Carrera"("nombre");
CREATE UNIQUE INDEX "Materia_nombre_key" ON "Materia"("nombre");
CREATE INDEX "CarreraMateria_materiaId_idx" ON "CarreraMateria"("materiaId");
CREATE UNIQUE INDEX "CarreraMateria_carreraId_materiaId_key" ON "CarreraMateria"("carreraId", "materiaId");
CREATE UNIQUE INDEX "Ciclo_nombre_key" ON "Ciclo"("nombre");
CREATE INDEX "Matricula_carreraId_idx" ON "Matricula"("carreraId");
CREATE INDEX "Matricula_cicloId_estado_idx" ON "Matricula"("cicloId", "estado");
CREATE UNIQUE INDEX "Matricula_estudiante_ciclo_activa_key"
  ON "Matricula"("estudianteId", "cicloId")
  WHERE "estado" = 'ACTIVA';
CREATE UNIQUE INDEX "Laboratorio_nombre_key" ON "Laboratorio"("nombre");
CREATE INDEX "AsignacionLaboratorio_laboratorioId_idx" ON "AsignacionLaboratorio"("laboratorioId");
CREATE INDEX "AsignacionLaboratorio_materiaId_idx" ON "AsignacionLaboratorio"("materiaId");
CREATE UNIQUE INDEX "AsignacionLaboratorio_matriculaId_materiaId_key" ON "AsignacionLaboratorio"("matriculaId", "materiaId");

ALTER TABLE "CarreraMateria" ADD CONSTRAINT "CarreraMateria_carreraId_fkey"
  FOREIGN KEY ("carreraId") REFERENCES "Carrera"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CarreraMateria" ADD CONSTRAINT "CarreraMateria_materiaId_fkey"
  FOREIGN KEY ("materiaId") REFERENCES "Materia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Matricula" ADD CONSTRAINT "Matricula_estudianteId_fkey"
  FOREIGN KEY ("estudianteId") REFERENCES "Estudiante"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Matricula" ADD CONSTRAINT "Matricula_carreraId_fkey"
  FOREIGN KEY ("carreraId") REFERENCES "Carrera"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Matricula" ADD CONSTRAINT "Matricula_cicloId_fkey"
  FOREIGN KEY ("cicloId") REFERENCES "Ciclo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AsignacionLaboratorio" ADD CONSTRAINT "AsignacionLaboratorio_matriculaId_fkey"
  FOREIGN KEY ("matriculaId") REFERENCES "Matricula"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AsignacionLaboratorio" ADD CONSTRAINT "AsignacionLaboratorio_materiaId_fkey"
  FOREIGN KEY ("materiaId") REFERENCES "Materia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AsignacionLaboratorio" ADD CONSTRAINT "AsignacionLaboratorio_laboratorioId_fkey"
  FOREIGN KEY ("laboratorioId") REFERENCES "Laboratorio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
