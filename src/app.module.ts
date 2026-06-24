import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AsignacionLaboratorioModule } from './asignacion-laboratorio/asignacion-laboratorio.module';
import { CarreraMateriaModule } from './carrera-materia/carrera-materia.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { MatriculaModule } from './matricula/matricula.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    CarreraMateriaModule,
    MatriculaModule,
    AsignacionLaboratorioModule,
    DashboardModule,
  ],
})
export class AppModule {}
