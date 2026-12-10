import { ValidationError as ClassValidatorError, ValidationPipe } from '@nestjs/common';
import { ValidationError } from '../errors/app.exception';

/**
 * Global validation: transforms payloads into DTO instances, strips nothing silently
 * (unknown properties are rejected) and reports every failed constraint.
 */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) =>
      new ValidationError('Request validation failed', flattenMessages(errors)),
  });
}

function flattenMessages(errors: ClassValidatorError[], parentPath = ''): string[] {
  return errors.flatMap((error) => {
    const path = parentPath ? `${parentPath}.${error.property}` : error.property;
    const own = Object.values(error.constraints ?? {});
    const nested = flattenMessages(error.children ?? [], path);
    return [...own, ...nested];
  });
}
