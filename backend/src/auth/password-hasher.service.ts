import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { Environment } from '../config/environment';

/** Thin wrapper around bcrypt so the cost factor is configurable (fast in tests, strong in prod). */
@Injectable()
export class PasswordHasher {
  private readonly rounds: number;

  constructor(config: ConfigService<Environment, true>) {
    this.rounds = config.get('BCRYPT_ROUNDS', { infer: true });
  }

  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.rounds);
  }

  matches(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}
