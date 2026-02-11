/**
 * Централизованная конфигурация окружения
 *
 * Все переменные окружения доступны через этот модуль.
 * Использует переменные из .env файлов (VITE_* префикс)
 */

import { logger } from '../utils/logger';

interface EnvConfig {
  // API конфигурация
  apiBaseUrl: string;
  apiVersion: string;
  apiFullUrl: string;
  
  // Окружение приложения
  appEnv: 'development' | 'test' | 'production';
  isDevelopment: boolean;
  isProduction: boolean;
  
  // Режим отладки
  debug: boolean;
  
  // Telegram авторизация
  telegramBotName: string;
}

/**
 * Получает значение переменной окружения с валидацией
 */
const getEnvVar = (key: string, defaultValue?: string): string => {
  const value = import.meta.env[key] || defaultValue;

  if (!value && !defaultValue) {
    logger.warn(`Переменная окружения ${key} не установлена`);
  }

  return value || '';
};

/**
 * Конфигурация окружения приложения
 */
export const env: EnvConfig = {
  // API конфигурация
  apiBaseUrl: getEnvVar('VITE_API_BASE_URL', 'https://api.rechka.ai:444'),
  apiVersion: getEnvVar('VITE_API_VERSION', 'v2'),
  
  // Полный URL API (базовый URL + версия)
  get apiFullUrl() {
    return `${this.apiBaseUrl}/${this.apiVersion}`;
  },
  
  // Окружение приложения
  appEnv: getEnvVar('VITE_APP_ENV', 'development') as EnvConfig['appEnv'],
  
  // Флаги окружения
  get isDevelopment() {
    return this.appEnv === 'development';
  },
  
  get isProduction() {
    return this.appEnv === 'production';
  },
  
  // Режим отладки
  debug: getEnvVar('VITE_DEBUG', 'true') === 'true',
  
  // Telegram авторизация
  get telegramBotName(): string {
    // Если задано в env - используем его
    const envBotName = getEnvVar('VITE_TELEGRAM_BOT_NAME', '');
    if (envBotName) return envBotName;
    
    // Определяем по текущему домену (работает и на клиенте)
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname;
      if (hostname === 'rechka.ai' || hostname === 'www.rechka.ai') {
        return 'rechka_auth_bot'; // Продовый бот
      } else if (hostname === 'app.rechka.ai') {
        return 'rechka_robot'; // App бот
      } else if (hostname === 'test.rechka.ai') {
        return 'rechka_test_robot'; // Test бот
      } else if (hostname === 'dev.rechka.ai') {
        return 'okk_ai_dev_bot'; // Dev бот
      } else if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return 'rechka_test_robot'; // Для локальной разработки
      }
    }
    
    // Fallback: выбор бота по окружению из env
    if (this.appEnv === 'production') {
      return 'rechka_auth_bot';
    } else if (this.appEnv === 'development') {
      return 'okk_ai_dev_bot';
    } else if (this.appEnv === 'test') {
      return 'rechka_test_robot';
    }
    
    return 'rechka_test_robot'; // Дефолт
  },
};

/**
 * Вспомогательные функции для работы с API URL
 */
export const apiUrls = {
  /**
   * Получить полный URL для личного кабинета
   */
  getLkUrl: () => `${env.apiFullUrl}/lk`,
  
  /**
   * Получить базовый URL API
   */
  getBaseUrl: () => env.apiBaseUrl,
  
  /**
   * Получить URL для конкретного эндпоинта
   */
  getUrl: (endpoint: string) => {
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    return `${env.apiFullUrl}${cleanEndpoint}`;
  },
};

// Логирование конфигурации в режиме разработки не требуется