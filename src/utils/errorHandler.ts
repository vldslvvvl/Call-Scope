/**
 * Централизованная обработка ошибок API
 *
 * Извлекает детальные сообщения об ошибках из разных форматов ответов бэкенда:
 * - { detail: { error_code: "CODE", error_message: "message" } } — структурированный формат
 * - { detail: "string" } — простой формат
 * - { message: "string" } — альтернативный формат
 * - { detail: [ValidationError[]] } — FastAPI валидация (422)
 * - Fallback к response.statusText
 */

/**
 * Тип для ошибки валидации FastAPI
 */
interface ValidationError {
  loc: (string | number)[];
  msg: string;
  type: string;
}

/**
 * Тип для структурированной ошибки с error_code
 */
interface StructuredErrorDetail {
  error_code: string;
  error_message: string;
}

/**
 * Возможные форматы ответа с ошибкой
 */
interface ErrorResponse {
  detail?: string | StructuredErrorDetail | ValidationError[];
  message?: string;
  error?: string;
}

/**
 * Извлекает детальное сообщение об ошибке из ответа API
 *
 * @param errorData - Распарсенный JSON ответ с ошибкой (или null)
 * @param statusCode - HTTP статус код
 * @param statusText - HTTP статус текст (fallback)
 * @returns Детальное сообщение об ошибке
 *
 * @example
 * // Структурированная ошибка
 * extractErrorMessage({ detail: { error_code: "DUPLICATE_SHORT_NAME", error_message: "Колонка уже существует" } }, 400, "Bad Request")
 * // => "Колонка уже существует"
 *
 * // Простая ошибка
 * extractErrorMessage({ detail: "Invalid input" }, 400, "Bad Request")
 * // => "Invalid input"
 *
 * // Ошибка валидации
 * extractErrorMessage({ detail: [{ loc: ["body", "name"], msg: "field required", type: "value_error.missing" }] }, 422, "Unprocessable Entity")
 * // => "body.name: field required"
 */
export function extractErrorMessage(
  errorData: ErrorResponse | null,
  statusCode: number,
  statusText: string
): string {
  // Если данных об ошибке нет, возвращаем statusText
  if (!errorData) {
    return statusText;
  }

  // 1. Проверяем структурированный формат: { detail: { error_code, error_message } }
  if (
    errorData.detail &&
    typeof errorData.detail === 'object' &&
    !Array.isArray(errorData.detail) &&
    'error_message' in errorData.detail
  ) {
    return (errorData.detail as StructuredErrorDetail).error_message;
  }

  // 2. Проверяем простой формат: { detail: "string" }
  if (typeof errorData.detail === 'string') {
    return errorData.detail;
  }

  // 3. Проверяем FastAPI валидацию (422): { detail: [ValidationError[]] }
  if (statusCode === 422 && Array.isArray(errorData.detail)) {
    const validationErrors = errorData.detail as ValidationError[];
    if (validationErrors.length > 0) {
      return validationErrors
        .map((err) => `${err.loc?.join('.')}: ${err.msg}`)
        .join('; ');
    }
  }

  // 4. Проверяем альтернативный формат: { message: "string" }
  if (errorData.message) {
    return errorData.message;
  }

  // 5. Проверяем еще один альтернативный формат: { error: "string" }
  if (errorData.error) {
    return errorData.error;
  }

  // 6. Fallback к statusText
  return statusText;
}

/**
 * Создает объект Error с детальным сообщением и дополнительными полями
 *
 * @param errorData - Распарсенный JSON ответ с ошибкой (или null)
 * @param statusCode - HTTP статус код
 * @param statusText - HTTP статус текст
 * @param context - Контекст операции (например, "создании вопроса")
 * @returns Error объект с детальным сообщением и полями status, originalMessage
 *
 * @example
 * throw createDetailedError(errorData, 400, "Bad Request", "создании колонки")
 * // => Error: "Ошибка при создании колонки: Колонка с названием 'Тест' уже существует в отчёте."
 * //    { status: 400, originalMessage: "Колонка с названием 'Тест' уже существует в отчёте." }
 */
export function createDetailedError(
  errorData: ErrorResponse | null,
  statusCode: number,
  statusText: string,
  context?: string
): Error & { status?: number; originalMessage?: string } {
  const errorMessage = extractErrorMessage(errorData, statusCode, statusText);

  const fullMessage = context
    ? `Ошибка при ${context}: ${errorMessage}`
    : `Ошибка ${statusCode}: ${errorMessage}`;

  const error = new Error(fullMessage) as Error & {
    status?: number;
    originalMessage?: string;
  };

  error.status = statusCode;
  error.originalMessage = errorMessage;

  return error;
}

/**
 * Обрабатывает Response с ошибкой и выбрасывает детальное исключение
 *
 * @param response - Response объект с ошибкой (!response.ok)
 * @param context - Контекст операции (например, "загрузке отчета")
 * @returns Promise<never> - всегда выбрасывает исключение
 *
 * @example
 * if (!response.ok) {
 *   await handleResponseError(response, "создании вопроса");
 * }
 */
export async function handleResponseError(
  response: Response,
  context?: string
): Promise<never> {
  let errorData: ErrorResponse | null = null;

  try {
    errorData = await response.json();
  } catch {
    // Если не удалось распарсить JSON, errorData останется null
  }

  throw createDetailedError(errorData, response.status, response.statusText, context);
}
