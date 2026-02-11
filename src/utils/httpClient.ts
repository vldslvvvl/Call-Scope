import { getAuthHeader } from '../services/authService';
import { env } from '../config/env';
import { logger } from './logger';

interface RequestOptions extends RequestInit {
  isAuthRequired?: boolean;
}

// Базовый URL API (используется из конфигурации окружения)
const API_BASE_URL = env.apiFullUrl;

/**
 * Базовая функция для выполнения HTTP-запросов с автоматическим добавлением токена авторизации
 */
export const httpRequest = async <T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> => {
  const { isAuthRequired = true, headers = {}, ...restOptions } = options;

  // Формируем заголовки
  const requestHeaders = new Headers(headers);
  requestHeaders.set('Content-Type', 'application/json');
  requestHeaders.set('Accept', 'application/json');

  // Если требуется авторизация, добавляем заголовок с токеном
  if (isAuthRequired) {
    const authHeader = getAuthHeader();
    if (authHeader) {
      requestHeaders.set('Authorization', authHeader);
    }
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...restOptions,
      headers: requestHeaders,
    });

    // Проверяем статус ответа
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status} ${response.statusText}`);
    }

    // Если контента нет (например, для 204 No Content), возвращаем пустой объект
    if (response.status === 204) {
      return {} as T;
    }

    // Парсим JSON
    const data = await response.json();
    return data as T;
  } catch (error) {
    logger.error('HTTP request error:', error);
    throw error;
  }
};

/**
 * GET запрос
 */
export const get = <T>(endpoint: string, options: RequestOptions = {}): Promise<T> => {
  return httpRequest<T>(endpoint, {
    method: 'GET',
    ...options,
  });
};

/**
 * POST запрос
 */
export const post = <T>(endpoint: string, data: any, options: RequestOptions = {}): Promise<T> => {
  return httpRequest<T>(endpoint, {
    method: 'POST',
    body: JSON.stringify(data),
    ...options,
  });
};

/**
 * PUT запрос
 */
export const put = <T>(endpoint: string, data: any, options: RequestOptions = {}): Promise<T> => {
  return httpRequest<T>(endpoint, {
    method: 'PUT',
    body: JSON.stringify(data),
    ...options,
  });
};

/**
 * DELETE запрос
 */
export const del = <T>(endpoint: string, options: RequestOptions = {}): Promise<T> => {
  return httpRequest<T>(endpoint, {
    method: 'DELETE',
    ...options,
  });
}; 