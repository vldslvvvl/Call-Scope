/**
 * Демо-версия сервиса авторизации
 * Всегда успешная авторизация с любыми данными
 */

import { initDemoData } from './storageUtils';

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

/**
 * Время жизни токена в секундах (12 часов)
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
 */
export const getTokenExpiryTime = (): number | null => {
  const expiryTime = localStorage.getItem('tokenExpiryTime');
  return expiryTime ? parseInt(expiryTime, 10) : null;
};

/**
 * Получает оставшееся время жизни токена в секундах
 */
export const getTokenRemainingTime = (): number => {
  const expiryTime = getTokenExpiryTime();
  if (!expiryTime) return 0;
  
  const remainingMs = expiryTime - Date.now();
  return Math.max(0, Math.floor(remainingMs / 1000));
};

/**
 * Проверяет, истек ли токен
 */
export const isTokenExpired = (): boolean => {
  const expiryTime = getTokenExpiryTime();
  if (!expiryTime) return true;
  
  return Date.now() > expiryTime;
};

/**
 * Форматирует оставшееся время в формат MM:SS
 */
export const formatRemainingTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};

/**
 * Авторизация пользователя (всегда успешная с любыми данными)
 */
export const login = async (_credentials: LoginCredentials): Promise<LoginResponse> => {
  // Инициализируем демо-данные при первой авторизации
  initDemoData();

  // Генерируем демо-токен
  const demoToken = `demo_token_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Сохраняем токен в localStorage
  localStorage.setItem('accessToken', demoToken);
  localStorage.setItem('tokenType', 'bearer');
  
  // Сохраняем время истечения токена
  setTokenExpiryTime();

  return {
    access_token: demoToken,
    token_type: 'bearer',
  };
};

/**
 * Проверка, авторизован ли пользователь
 */
export const isAuthenticated = (): boolean => {
  const hasToken = !!localStorage.getItem('accessToken');
  if (!hasToken) return false;
  
  // Проверяем, не истек ли токен
  return !isTokenExpired();
};

/**
 * Получение токена авторизации
 */
export const getAccessToken = (): string | null => {
  return localStorage.getItem('accessToken');
};

/**
 * Получение полного токена с типом (для Authorization header)
 */
export const getAuthHeader = (): string => {
  const tokenType = localStorage.getItem('tokenType') || 'bearer';
  const accessToken = localStorage.getItem('accessToken');

  if (!accessToken) {
    return '';
  }

  return `${tokenType.charAt(0).toUpperCase() + tokenType.slice(1)} ${accessToken}`;
};

/**
 * Авторизация через Telegram (всегда успешная)
 */
export const loginWithTelegram = async (_telegramData: TelegramAuthData): Promise<LoginResponse> => {
  // Инициализируем демо-данные при первой авторизации
  initDemoData();

  // Генерируем демо-токен
  const demoToken = `demo_token_tg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Сохраняем токен в localStorage
  localStorage.setItem('accessToken', demoToken);
  localStorage.setItem('tokenType', 'bearer');
  
  // Сохраняем время истечения токена
  setTokenExpiryTime();

  return {
    access_token: demoToken,
    token_type: 'bearer',
  };
};

/**
 * Выход из системы
 */
export const logout = (): void => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('tokenType');
  localStorage.removeItem('tokenExpiryTime');
};
