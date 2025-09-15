/**
 * Centralized logging utility for the memorial website
 * Provides configurable log levels and structured logging
 *
 * Environment Variables:
 * export const logImage = {
  processing: (action: string, details?: Record<string, unknown>) =>
    logger.debug(`Image ${action}`, details),

  success: (action: string, metrics?: Record<string, unknown>) =>
    logger.info(`Image ${action} completed`, metrics),

  error: (action: string, error: Error | unknown) =>
    logger.error(`Image ${action} failed`, error),
};L: Override default log level ('debug' | 'info' | 'warn' | 'error')
 * - NODE_ENV: Automatically sets production defaults when 'production'
 * - VERCEL: Automatically detected for Vercel deployment optimization
 *
 * Production Defaults:
 * - Log Level: 'error' (only errors and critical issues)
 * - Timestamps: Disabled (Vercel handles this)
 * - Context: Minimal (performance optimized)
 *
 * Development Defaults:
 * - Log Level: 'info' (info, warnings, and errors)
 * - Timestamps: Enabled
 * - Context: Full (for debugging)
 *
 * Override Examples:
 * - LOG_LEVEL=debug npm run dev (maximum verbosity for debugging)
 * - LOG_LEVEL=warn npm run build (warnings and errors only)
 * - LOG_LEVEL=error (production default - minimal logging)
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogConfig {
  level: LogLevel;
  enableTimestamp: boolean;
  enableContext: boolean;
}

class Logger {
  private config: LogConfig;

  constructor(config: Partial<LogConfig> = {}) {
    // Production defaults: minimal logging, no timestamps, no context
    const isProduction = process.env.NODE_ENV === 'production';
    const isVercel = !!process.env.VERCEL;

    this.config = {
      // Production: error-only by default, can be overridden with LOG_LEVEL env var
      level: (process.env.LOG_LEVEL as LogLevel) ||
             (isProduction ? 'error' : 'info'),
      // Production: no timestamps (Vercel handles this), development: with timestamps
      enableTimestamp: !isProduction && !isVercel,
      // Production: minimal context, development: full context
      enableContext: !isProduction,
      ...config
    };
  }

  private shouldLog(level: LogLevel): boolean {
    const levels = ['debug', 'info', 'warn', 'error'];
    return levels.indexOf(level) >= levels.indexOf(this.config.level);
  }

  private formatMessage(level: LogLevel, message: string, context?: Record<string, unknown>): string {
    let formatted = `[${level.toUpperCase()}]`;

    if (this.config.enableTimestamp) {
      formatted += ` ${new Date().toISOString()}`;
    }

    formatted += ` ${message}`;

    if (context && this.config.enableContext) {
      formatted += ` ${JSON.stringify(context)}`;
    }

    return formatted;
  }

  debug(message: string, context?: Record<string, unknown>): void {
    if (this.shouldLog('debug')) {
      console.debug(this.formatMessage('debug', message, context));
    }
  }

  info(message: string, context?: Record<string, unknown>): void {
    if (this.shouldLog('info')) {
      console.info(this.formatMessage('info', message, context));
    }
  }

  warn(message: string, context?: Record<string, unknown>): void {
    if (this.shouldLog('warn')) {
      console.warn(this.formatMessage('warn', message, context));
    }
  }

  error(message: string, error?: Error | unknown, context?: Record<string, unknown>): void {
    if (this.shouldLog('error')) {
      const errorContext = error instanceof Error
        ? { message: error.message, stack: error.stack, ...context }
        : { error, ...context };

      console.error(this.formatMessage('error', message, errorContext));
    }
  }

  // Utility methods for configuration and debugging
  getConfig(): LogConfig {
    return { ...this.config };
  }

  isProduction(): boolean {
    return process.env.NODE_ENV === 'production' || !!process.env.VERCEL;
  }

  isDebugEnabled(): boolean {
    return this.config.level === 'debug';
  }

  // Force enable debug logging (useful for temporary debugging)
  enableDebug(): void {
    this.config.level = 'debug';
    this.config.enableTimestamp = true;
    this.config.enableContext = true;
  }

  // Reset to environment defaults
  resetToDefaults(): void {
    const isProduction = this.isProduction();
    const isVercel = !!process.env.VERCEL;

    this.config = {
      level: (process.env.LOG_LEVEL as LogLevel) ||
             (isProduction ? 'error' : 'info'),
      enableTimestamp: !isProduction && !isVercel,
      enableContext: !isProduction,
    };
  }
}

// Create singleton logger instance
export const logger = new Logger();

// Convenience functions for common use cases
export const logApi = {
  request: (endpoint: string, params?: Record<string, unknown>) =>
    logger.debug(`API Request: ${endpoint}`, params),

  success: (endpoint: string, data?: Record<string, unknown>) =>
    logger.info(`API Success: ${endpoint}`, data),

  error: (endpoint: string, error: Error | unknown, context?: Record<string, unknown>) =>
    logger.error(`API Error: ${endpoint}`, error, context),
};

export const logImage = {
  processing: (action: string, details?: Record<string, unknown>) =>
    logger.debug(`Image ${action}`, details),

  success: (action: string, metrics?: Record<string, unknown>) =>
    logger.info(`Image ${action} completed`, metrics),

  error: (action: string, error: Error | unknown) =>
    logger.error(`Image ${action} failed`, error),
};

export const logDatabase = {
  operation: (operation: string, table?: string) =>
    logger.debug(`DB ${operation}`, table ? { table } : undefined),

  error: (operation: string, error: Error | unknown, attempt?: number) =>
    logger.warn(`DB ${operation} failed`, attempt ? { error, attempt } : { error }),

  retry: (operation: string, delay: number) =>
    logger.info(`DB ${operation} retrying in ${delay}ms`),
};