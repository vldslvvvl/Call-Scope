/**
 * Централизованная система логирования
 * 
 * Автоматически определяет окружение по домену и включает/выключает логи.
 * 
 * Использование:
 * import { logger } from '@/utils/logger';
 * 
 * logger.log('Обычное сообщение');
 * logger.error('Ошибка', error);
 * logger.warn('Предупреждение');
 * logger.debug('Отладочная информация');
 * logger.info('Информационное сообщение');
 */

type LogLevel = 'log' | 'error' | 'warn' | 'debug' | 'info';

interface LoggerConfig {
  enabled: boolean;
  environment: 'development' | 'test' | 'production';
  domain: string;
  enabledLevels: LogLevel[];
}

/**
 * Определяет окружение по текущему домену
 */
const detectEnvironment = (): LoggerConfig => {
  // Проверяем, работаем ли в браузере
  if (typeof window === 'undefined') {
    return {
      enabled: true,
      environment: 'development',
      domain: 'localhost',
      enabledLevels: ['log', 'error', 'warn', 'debug', 'info'],
    };
  }

  const hostname = window.location.hostname;
  
  // localhost - режим разработки (все логи включены)
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return {
      enabled: true,
      environment: 'development',
      domain: hostname,
      enabledLevels: ['log', 'error', 'warn', 'debug', 'info'],
    };
  }
  
  // test.rechka.ai - тестовое окружение (dev, с логами)
  if (hostname === 'test.rechka.ai') {
    return {
      enabled: true,
      environment: 'test',
      domain: hostname,
      enabledLevels: ['log', 'error', 'warn', 'info'], // debug выключен для производительности
    };
  }
  
  // app.rechka.ai - продакшен (логи выключены)
  if (hostname === 'app.rechka.ai') {
    return {
      enabled: false, // Логи полностью выключены
      environment: 'production',
      domain: hostname,
      enabledLevels: ['error'], // Только критические ошибки (если enabled будет true)
    };
  }
  
  // Любые другие домены rechka.ai - считаем продакшеном
  if (hostname.includes('rechka.ai')) {
    return {
      enabled: false,
      environment: 'production',
      domain: hostname,
      enabledLevels: ['error'],
    };
  }
  
  // Fallback - разработка
  return {
    enabled: true,
    environment: 'development',
    domain: hostname,
    enabledLevels: ['log', 'error', 'warn', 'debug', 'info'],
  };
};

// Конфигурация логгера
const config = detectEnvironment();

/**
 * Форматирует префикс для лога
 */
const formatPrefix = (level: LogLevel): string => {
  const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
  const emoji = {
    log: '📝',
    error: '❌',
    warn: '⚠️',
    debug: '🔍',
    info: 'ℹ️',
  }[level];
  
  return `[${timestamp}] ${emoji}`;
};

/**
 * Проверяет, разрешен ли данный уровень логирования
 */
const isLevelEnabled = (level: LogLevel): boolean => {
  if (!config.enabled) {
    // В продакшене разрешаем только error
    return level === 'error';
  }
  
  return config.enabledLevels.includes(level);
};

/**
 * Класс логгера с поддержкой различных уровней
 */
class Logger {
  /**
   * Обычное логирование
   */
  log(...args: any[]): void {
    if (!isLevelEnabled('log')) return;
    console.log(formatPrefix('log'), ...args);
  }

  /**
   * Логирование ошибок
   */
  error(...args: any[]): void {
    if (!isLevelEnabled('error')) return;
    console.error(formatPrefix('error'), ...args);
  }

  /**
   * Предупреждения
   */
  warn(...args: any[]): void {
    if (!isLevelEnabled('warn')) return;
    console.warn(formatPrefix('warn'), ...args);
  }

  /**
   * Отладочная информация
   */
  debug(...args: any[]): void {
    if (!isLevelEnabled('debug')) return;
    console.debug(formatPrefix('debug'), ...args);
  }

  /**
   * Информационные сообщения
   */
  info(...args: any[]): void {
    if (!isLevelEnabled('info')) return;
    console.info(formatPrefix('info'), ...args);
  }

  /**
   * Группировка логов
   */
  group(label: string): void {
    if (!config.enabled) return;
    console.group(formatPrefix('log'), label);
  }

  /**
   * Закрытие группы логов
   */
  groupEnd(): void {
    if (!config.enabled) return;
    console.groupEnd();
  }

  /**
   * Таблица данных
   */
  table(data: any): void {
    if (!isLevelEnabled('log')) return;
    console.table(data);
  }

  /**
   * Замер времени выполнения
   */
  time(label: string): void {
    if (!isLevelEnabled('debug')) return;
    console.time(label);
  }

  /**
   * Окончание замера времени
   */
  timeEnd(label: string): void {
    if (!isLevelEnabled('debug')) return;
    console.timeEnd(label);
  }

  /**
   * Получить текущую конфигурацию
   */
  getConfig(): LoggerConfig {
    return { ...config };
  }

  /**
   * Проверить, включено ли логирование
   */
  isEnabled(): boolean {
    return config.enabled;
  }

  /**
   * Принудительно логировать (игнорируя конфигурацию)
   * Используйте только для критических сообщений
   */
  force(...args: any[]): void {
    console.log(formatPrefix('log'), '[FORCE]', ...args);
  }
}

// Экспортируем единственный экземпляр логгера
export const logger = new Logger();

// Логируем конфигурацию при инициализации (только в dev/test)
if (config.enabled) {
  logger.info('🚀 Logger initialized', {
    environment: config.environment,
    domain: config.domain,
    enabled: config.enabled,
    levels: config.enabledLevels,
  });
}
