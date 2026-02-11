# Конфигурация окружения приложения

## 📁 Структура

```
src/config/
└── env.ts          # Централизованная конфигурация окружения
```

## 🎯 Назначение

Этот модуль предоставляет централизованный доступ к переменным окружения приложения.

## 📖 Использование

### Базовое использование

```typescript
import { env } from '@/config/env';

// Получить базовый URL API
const apiUrl = env.apiBaseUrl; // https://api.rechka.ai:444

// Получить полный URL с версией
const fullUrl = env.apiFullUrl; // https://api.rechka.ai:444/v2

// Проверить окружение
if (env.isDevelopment) {
  console.log('Development mode');
}
```

### Использование вспомогательных функций

```typescript
import { apiUrls } from '@/config/env';

// URL для личного кабинета
const lkUrl = apiUrls.getLkUrl();
// Результат: https://api.rechka.ai:444/v2/lk

// URL для конкретного эндпоинта
const usersUrl = apiUrls.getUrl('/users');
// Результат: https://api.rechka.ai:444/v2/users
```

## 🔧 Доступные параметры

### `env` объект

| Свойство | Тип | Описание |
|----------|-----|----------|
| `apiBaseUrl` | `string` | Базовый URL API сервера |
| `apiVersion` | `string` | Версия API |
| `apiFullUrl` | `string` | Полный URL (базовый + версия) |
| `appEnv` | `'development' \| 'staging' \| 'production'` | Окружение приложения |
| `isDevelopment` | `boolean` | Флаг режима разработки |
| `isProduction` | `boolean` | Флаг продакшен режима |
| `debug` | `boolean` | Режим отладки |

### `apiUrls` функции

| Функция | Возвращает | Описание |
|---------|------------|----------|
| `getLkUrl()` | `string` | URL для личного кабинета |
| `getBaseUrl()` | `string` | Базовый URL API |
| `getUrl(endpoint)` | `string` | URL для конкретного эндпоинта |

## 🔒 Безопасность

- Все переменные окружения должны начинаться с префикса `VITE_`
- Чувствительные данные не должны храниться в переменных окружения
- `.env` файлы не должны коммититься в репозиторий

## 📚 Дополнительная информация

- [Полная документация](../../ENV_CONFIGURATION.md)
- [Быстрый старт](../../QUICK_START_ENV.md)

