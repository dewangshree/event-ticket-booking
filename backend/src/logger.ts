import { ConsoleLogger, LogLevel } from '@nestjs/common';
import { LOG_LEVELS } from './config/environment';

/** Enables every level up to and including the configured one (e.g. "log" -> error, warn, log). */
function enabledLogLevels(configured = process.env.LOG_LEVEL ?? 'log'): LogLevel[] {
  const index = LOG_LEVELS.indexOf(configured as (typeof LOG_LEVELS)[number]);
  return LOG_LEVELS.slice(0, index === -1 ? 3 : index + 1);
}

/** Machine-readable JSON lines in production, colourful text locally. */
export function createLogger(): ConsoleLogger {
  return new ConsoleLogger({
    json: process.env.NODE_ENV === 'production',
    logLevels: enabledLogLevels(),
  });
}
