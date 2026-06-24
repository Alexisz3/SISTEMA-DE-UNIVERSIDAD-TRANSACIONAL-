import { IsString } from 'class-validator';

export class AsignarLaboratorioDto {
  @IsString()
  cicloId!: string;

  @IsString()
  estudianteId!: string;

  @IsString()
  materiaId!: string;

  @IsString()
  laboratorioId!: string;
}
