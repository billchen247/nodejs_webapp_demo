/** Minimal logger. Never pass tokens, passwords or request bodies to it. */
const silent = () => process.env.NODE_ENV === 'test' && !process.env.LOG_IN_TEST;

function write(level: string, message: string, meta?: Record<string, unknown>): void {
  if (silent()) return;
  const line = JSON.stringify({ level, time: new Date().toISOString(), message, ...meta });
  (level === 'error' ? console.error : console.log)(line);
}

export const logger = {
  info: (message: string, meta?: Record<string, unknown>) => write('info', message, meta),
  warn: (message: string, meta?: Record<string, unknown>) => write('warn', message, meta),
  error: (message: string, meta?: Record<string, unknown>) => write('error', message, meta),
};
