import { Injectable } from '@nestjs/common';
import { Prisma, Role, User } from '@prisma/client';
import { ConflictError } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-code';
import { PrismaService } from '../database/prisma.service';

export interface NewCustomer {
  name: string;
  email: string;
  passwordHash: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  /**
   * Public sign-up only ever creates customers: the role is fixed here, not taken from input.
   * Uniqueness is enforced by the database index, which also covers concurrent sign-ups.
   */
  async createCustomer(customer: NewCustomer): Promise<User> {
    try {
      return await this.prisma.user.create({ data: { ...customer, role: Role.CUSTOMER } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictError(
          ErrorCode.EMAIL_ALREADY_REGISTERED,
          'An account with this email already exists',
        );
      }
      throw error;
    }
  }
}
