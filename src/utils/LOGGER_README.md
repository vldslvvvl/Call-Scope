# Централизованная система логирования

## 📝 Описание

Модуль `logger.ts` предоставляет централизованную систему логирования с автоматическим определением окружения по домену. Логи автоматически включаются в разработке и выключаются в продакшене.

## 🎯 Основные возможности

- ✅ **Автоматическое определение окружения** по домену
- ✅ **Полное отключение логов** в продакшене (app.rechka.ai)
- ✅ **Частичное логирование** в тестовом окружении (test.rechka.ai)
- ✅ **Полное логирование** в разработке (localhost)
- ✅ **Красивое форматирование** с эмодзи и временными метками
- ✅ **Типобезопасность** TypeScript
- ✅ **Drop-in replacement** для `console.*`

## 🚀 Быстрый старт

### Импорт

```typescript
import { logger } from '@/utils/logger';
```

### Базовое использование

```typescript
// Вместо console.log()
logger.log('Сообщение', data);

// Вместо console.error()
logger.error('Ошибка:', error);

// Вместо console.warn()
logger.warn('Предупреждение');

// Вместо console.debug()
logger.debug('Отладка:', debugInfo);

// Вместо console.info()
logger.info('Информация:', info);
```

## 🔧 Конфигурация окружений

### localhost (127.0.0.1)
- **Окружение**: `development`
- **Логирование**: ✅ Включено
- **Уровни**: `log`, `error`, `warn`, `debug`, `info`

### test.rechka.ai
- **Окружение**: `test`
- **Логирование**: ✅ Включено
- **Уровни**: `log`, `error`, `warn`, `info` (без `debug`)

### app.rechka.ai
- **Окружение**: `production`
- **Логирование**: ❌ Выключено
- **Уровни**: только `error` (критические ошибки)

### Другие домены *.rechka.ai
- **Окружение**: `production`
- **Логирование**: ❌ Выключено
- **Уровни**: только `error`

## 📚 API

### Основные методы

#### `logger.log(...args: any[])`
Обычное логирование. Аналог `console.log()`.

```typescript
logger.log('Пользователь вошел в систему');
logger.log('Данные загружены:', data);
```

#### `logger.error(...args: any[])`
Логирование ошибок. Аналог `console.error()`.

```typescript
logger.error('Ошибка загрузки данных:', error);
```

#### `logger.warn(...args: any[])`
Предупреждения. Аналог `console.warn()`.

```typescript
logger.warn('API вернул устаревшую структуру данных');
```

#### `logger.debug(...args: any[])`
Отладочная информация. Аналог `console.debug()`.

```typescript
logger.debug('Request payload:', payload);
logger.debug('Response headers:', headers);
```

#### `logger.info(...args: any[])`
Информационные сообщения. Аналог `console.info()`.

```typescript
logger.info('Приложение запущено');
logger.info('Версия API:', apiVersion);
```

### Дополнительные методы

#### `logger.group(label: string)` / `logger.groupEnd()`
Группировка логов.

```typescript
logger.group('Загрузка данных');
logger.log('Шаг 1: Запрос к API');
logger.log('Шаг 2: Обработка данных');
logger.groupEnd();
```

#### `logger.table(data: any)`
Вывод данных в виде таблицы.

```typescript
logger.table([
  { id: 1, name: 'Alice' },
  { id: 2, name: 'Bob' },
]);
```

#### `logger.time(label: string)` / `logger.timeEnd(label: string)`
Замер времени выполнения.

```typescript
logger.time('API Request');
await fetchData();
logger.timeEnd('API Request'); // Выведет время в мс
```

#### `logger.force(...args: any[])`
Принудительное логирование (игнорирует конфигурацию окружения).  
⚠️ Используйте только для критически важных сообщений!

```typescript
logger.force('КРИТИЧЕСКАЯ ОШИБКА: База данных недоступна');
```

### Утилиты

#### `logger.getConfig()`
Получить текущую конфигурацию логгера.

```typescript
const config = logger.getConfig();
console.log(config);
// {
//   enabled: true,
//   environment: 'development',
//   domain: 'localhost',
//   enabledLevels: ['log', 'error', 'warn', 'debug', 'info']
// }
```

#### `logger.isEnabled()`
Проверить, включено ли логирование.

```typescript
if (logger.isEnabled()) {
  // Выполнить дорогостоящую операцию для логирования
  const debugData = computeExpensiveDebugData();
  logger.debug('Debug data:', debugData);
}
```

## 🎨 Форматирование

Каждый лог автоматически форматируется с:

- **Временной меткой** (HH:MM:SS)
- **Эмодзи-индикатором** уровня:
  - 📝 `log`
  - ❌ `error`
  - ⚠️ `warn`
  - 🔍 `debug`
  - ℹ️ `info`

Пример вывода:

```
[14:32:15] 📝 Пользователь вошел в систему
[14:32:16] ℹ️ API версия: v2
[14:32:17] ❌ Ошибка загрузки данных: Network error
```

## 🔄 Миграция с console.*

### Автоматическая замена (рекомендуется)

Используйте Find & Replace в IDE:

1. **console.log** → **logger.log**
2. **console.error** → **logger.error**
3. **console.warn** → **logger.warn**
4. **console.debug** → **logger.debug**
5. **console.info** → **logger.info**

Не забудьте добавить импорт:

```typescript
import { logger } from '@/utils/logger';
```

### Массовая замена через regex

Для VSCode/Cursor:

**Найти:**
```regex
console\.(log|error|warn|debug|info)
```

**Заменить на:**
```
logger.$1
```

Затем добавить импорт в начало файлов.

## 💡 Best Practices

### ✅ Хорошо

```typescript
// Информативные сообщения
logger.log('[FilterPanel] Загрузка фильтров завершена');

// Структурированные данные
logger.debug('User data:', { id, name, email });

// Группировка связанных логов
logger.group('Export Process');
logger.log('Step 1: Fetch tasks');
logger.log('Step 2: Generate CSV');
logger.groupEnd();

// Проверка перед дорогими операциями
if (logger.isEnabled()) {
  const expensiveData = computeData();
  logger.debug('Expensive data:', expensiveData);
}
```

### ❌ Плохо

```typescript
// Бесполезные логи
logger.log('test');
logger.log('123');

// Логирование в продакшене через console напрямую
console.log('Это всегда будет в консоли'); // Плохо!

// Чрезмерное использование force
logger.force('Обычное сообщение'); // Плохо!
```

## 🧪 Тестирование

Для тестирования поведения в разных окружениях:

```typescript
// Получить текущую конфигурацию
const config = logger.getConfig();
console.log('Current environment:', config.environment);

// Проверить статус
console.log('Logging enabled:', logger.isEnabled());
```

## 🔐 Безопасность

- ❌ **НЕ логируйте** токены, пароли, API ключи
- ❌ **НЕ логируйте** персональные данные пользователей
- ✅ **Используйте** logger.error для критических ошибок
- ✅ **Маскируйте** чувствительные данные при необходимости

```typescript
// ❌ Плохо
logger.log('Token:', authToken);

// ✅ Хорошо
logger.log('Token received:', authToken ? '***' : 'none');
```

## 🚀 Производительность

Логгер оптимизирован и не влияет на производительность в продакшене:

- В production (app.rechka.ai) все логи **полностью отключены**
- Проверка `isLevelEnabled()` выполняется до форматирования
- Нет overhead'а от форматирования в production

## 📦 Exports

```typescript
export { logger }; // Основной экземпляр (рекомендуется)
export default logger; // Default export
```

## 🔗 Связанные файлы

- `/src/utils/logger.ts` - основной файл
- `/src/config/env.ts` - конфигурация окружений

## 📝 Changelog

### v1.0.0 (2026-01-16)
- ✨ Первая версия
- ✅ Автоматическое определение окружения по домену
- ✅ Поддержка всех уровней логирования
- ✅ Форматирование с эмодзи и временными метками
