import { HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User } from '@prisma/client';
import { AppException } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-code';
import { UserResponseDto } from '../users/user-response.dto';
import { toUserResponse } from '../users/user.mapper';
import { UsersService } from '../users/users.service';
import { AuthResponseDto } from './dto/auth-response.dto';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './jwt-payload';
import { PasswordHasher } from './password-hasher.service';

/** A valid bcrypt hash of a random value, compared against when the email is unknown. */
const UNKNOWN_USER_HASH = '$2b$12$XZr3LzXw.br9AWa32l9xyevd00RagZaW7koEGtJ8wCRpY8KC5EbFa';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwordHasher: PasswordHasher,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const user = await this.users.createCustomer({
      name: dto.name,
      email: dto.email,
      passwordHash: await this.passwordHasher.hash(dto.password),
    });
    return this.issueSession(user);
  }

  /**
   * Verifies credentials. Unknown emails still pay the cost of a bcrypt comparison and
   * both failure modes share one generic error, so responses do not reveal which
   * accounts exist.
   */
  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.users.findByEmail(dto.email);
    const passwordMatches = await this.passwordHasher.matches(
      dto.password,
      user?.passwordHash ?? UNKNOWN_USER_HASH,
    );
    if (!user || !passwordMatches) {
      throw new AppException(
        HttpStatus.UNAUTHORIZED,
        ErrorCode.INVALID_CREDENTIALS,
        'Invalid email or password',
      );
    }
    return this.issueSession(user);
  }

  async profile(userId: string): Promise<UserResponseDto> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new AppException(HttpStatus.UNAUTHORIZED, ErrorCode.UNAUTHENTICATED, 'User not found');
    }
    return toUserResponse(user);
  }

  private async issueSession(user: User): Promise<AuthResponseDto> {
    const payload: JwtPayload = { sub: user.id, role: user.role };
    return { accessToken: await this.jwt.signAsync(payload), user: toUserResponse(user) };
  }
}
