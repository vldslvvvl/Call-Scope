// Типы данных для авторизации

import { apiUrls } from '../config/env';
import { logger } from '../utils/logger';

interface LoginResponse {
  access_token: string;
  token_type: string;
}

interface LoginCredentials {
  username: string;
  password: string;
}

export interface TelegramAuthData {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
}

// API URL для запросов авторизации (используется только для логина, так как он работает без токена)
const AUTH_API_URL = `${apiUrls.getBaseUrl()}/v2/lk/token`;
const TELEGRAM_AUTH_API_URL = `${apiUrls.getBaseUrl()}/v2/lk/tg_token/`;

/**
 * Время жизни токена в секундах (обычно 1 час = 3600 секунд)
 * Должно соответствовать настройкам на бэкенде
 */
const TOKEN_LIFETIME_SECONDS = 43200;

/**
 * Устанавливает время истечения токена в localStorage
 */
export const setTokenExpiryTime = (): void => {
  const expiryTime = Date.now() + TOKEN_LIFETIME_SECONDS * 1000;
  localStorage.setItem('tokenExpiryTime', expiryTime.toString());
};

/**
 * Получает время истечения токена из localStorage
 * @returns {number|null} Время истечения токена в миллисекундах или null, если не установлено
 */
export const getTokenExpiryTime = (): number | null => {
  const expiryTime = localStorage.getItem('tokenExpiryTime');
  return expiryTime ? parseInt(expiryTime, 10) : null;
};

/**
 * Получает оставшееся время жизни токена в секундах
 * @returns {number} Время в секундах или 0, если токен истек или не найден
 */
export const getTokenRemainingTime = (): number => {
  const expiryTime = getTokenExpiryTime();
  if (!expiryTime) return 0;
  
  const remainingMs = expiryTime - Date.now();
  return Math.max(0, Math.floor(remainingMs / 1000));
};

/**
 * Проверяет, истек ли токен
 * @returns {boolean} true, если токен истек или отсутствует
 */
export const isTokenExpired = (): boolean => {
  const expiryTime = getTokenExpiryTime();
  if (!expiryTime) return true;
  
  return Date.now() > expiryTime;
};

/**
 * Форматирует оставшееся время в формат MM:SS
 * @param {number} seconds - Количество секунд
 * @returns {string} Отформатированное время
 */
export const formatRemainingTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};

// Функция для авторизации пользователя
export const login = async (credentials: LoginCredentials): Promise<LoginResponse> => {
  try {
    // Формируем FormData для отправки данных в формате x-www-form-urlencoded
    const formData = new URLSearchParams();
    formData.append('username', credentials.username);
    formData.append('password', credentials.password);

    const response = await fetch(AUTH_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Ошибка авторизации: ${response.status} ${response.statusText}`);
    }

    const data: LoginResponse = await response.json();

    // Сохраняем токен в localStorage для дальнейшего использования
    localStorage.setItem('accessToken', data.access_token);
    localStorage.setItem('tokenType', data.token_type);
    
    // Сохраняем время истечения токена
    setTokenExpiryTime();

    return data;
  } catch (error) {
    logger.error('Ошибка при авторизации:', error);
    throw error;
  }
};

// Функция для проверки, авторизован ли пользователь
export const isAuthenticated = (): boolean => {
  const hasToken = !!localStorage.getItem('accessToken');
  return hasToken;
};

// Функция для получения токена авторизации
export const getAccessToken = (): string | null => {
  return localStorage.getItem('accessToken');
};

// Функция для получения полного токена с типом (для Authorization header)
export const getAuthHeader = (): string => {
  const tokenType = localStorage.getItem('tokenType') || 'bearer';
  const accessToken = localStorage.getItem('accessToken');

  if (!accessToken) {
    return '';
  }

  return `${tokenType.charAt(0).toUpperCase() + tokenType.slice(1)} ${accessToken}`;
};

// Функция для авторизации через Telegram
export const loginWithTelegram = async (telegramData: TelegramAuthData): Promise<LoginResponse> => {
  try {
    // Формируем URL с query параметрами (как ожидает бэкенд)
    const params = new URLSearchParams();
    params.append('id', telegramData.id.toString());
    params.append('first_name', telegramData.first_name);
    if (telegramData.last_name) {
      params.append('last_name', telegramData.last_name);
    }
    if (telegramData.username) {
      params.append('username', telegramData.username);
    }
    if (telegramData.photo_url) {
      params.append('photo_url', telegramData.photo_url);
    }
    params.append('auth_date', telegramData.auth_date.toString());
    params.append('hash', telegramData.hash);

    const urlWithParams = `${TELEGRAM_AUTH_API_URL}?${params.toString()}`;

    const response = await fetch(urlWithParams, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('Ошибка от бэкенда:', errorText);
      throw new Error(`Ошибка авторизации через Telegram: ${response.status} ${response.statusText}`);
    }

    const data: LoginResponse = await response.json();

    // Сохраняем токен в localStorage для дальнейшего использования
    localStorage.setItem('accessToken', data.access_token);
    localStorage.setItem('tokenType', data.token_type);
    
    // Сохраняем время истечения токена
    setTokenExpiryTime();

    return data;
  } catch (error) {
    logger.error('Ошибка при авторизации через Telegram:', error);
    throw error;
  }
};

// Функция для выхода из системы
export const logout = (): void => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('tokenType');
  localStorage.removeItem('tokenExpiryTime');
}; 