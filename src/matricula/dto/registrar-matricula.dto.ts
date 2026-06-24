import { IsString } from 'class-validator';

export class RegistrarMatriculaDto {
  @IsString()
  estudianteId!: string;

  @IsString()
  carreraId!: string;

  @IsString()
  cicloId!: string;
}
