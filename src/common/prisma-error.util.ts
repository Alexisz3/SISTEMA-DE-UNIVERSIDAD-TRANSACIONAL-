import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export function rethrowKnownPrismaError(
  error: unknown,
  duplicateMessage: string,
): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    throw new BadRequestException(duplicateMessage);
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2034'
  ) {
    throw new BadRequestException(
      'La operación entró en conflicto con otra solicitud; inténtalo nuevamente',
    );
  }

  throw error;
}
