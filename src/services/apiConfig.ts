/**
 * Конфигурация API запросов
 * 
 * Пример использования в компонентах:
 * 
 * ```typescript
 * // Импорт
 * import api from '../services/apiConfig';
 * 
 * // Получение данных
 * const data = await api.integration.getById(id);
 * 
 * // Обновление данных
 * await api.integration.update(id, updatedData);
 * 
 * // Получение воронок и статусов
 * const pipelinesData = await api.integration.getPipelinesAndStatuses(id);
 * 
 * // Получение пользователей
 * const usersData = await api.integration.getUsers(id);
 * 
 * // Получение полей
 * const fields = await api.integration.getFields(id, exportType);
 * ```
 */
import { get, post, put, del } from './demo/apiClient';
// import { apiUrls } from '../config/env'; // Не используется в демо-режиме

// Базовый URL для API запросов (в демо-режиме не используется)
export const API_BASE_URL = 'https://demo.example.com';

// Эндпоинты для работы с интеграциями
export const API_ENDPOINTS = {
  // Интеграции
  integrations: {
    // Получение списка интеграций
    list: () => `${API_BASE_URL}/integrations`,
    
    // Операции с конкретной интеграцией
    details: (id: string | number) => `${API_BASE_URL}/integrations/${id}`,
    update: (id: string | number) => `${API_BASE_URL}/integrations/${id}`,
    delete: (id: string | number) => `${API_BASE_URL}/integrations/${id}`,
    create: () => `${API_BASE_URL}/integrations`,
    
    // Специфичные для интеграций данные
    pipelinesAndStatuses: (id: string | number) => `${API_BASE_URL}/integrations/${id}/pipelines_and_statuses`,
    users: (id: string | number) => `${API_BASE_URL}/integrations/${id}/users`,
    fields: (id: string | number, type: string) => `${API_BASE_URL}/integrations/${id}/fields/${type}/`,
  },
  
  // Пользователи
  users: {
    // Получение списка пользователей
    list: () => `${API_BASE_URL}/users`,
    // Получение текущего пользователя
    current: () => `${API_BASE_URL}/users/me`,
    // Операции с конкретным пользователем
    details: (id: string | number) => `${API_BASE_URL}/users/${id}`,
  },
  
  // Авторизация
  auth: {
    // Вход в систему
    login: () => `${API_BASE_URL}/auth/login`,
    // Выход из системы
    logout: () => `${API_BASE_URL}/auth/logout`,
    // Обновление токена
    refresh: () => `${API_BASE_URL}/auth/refresh`,
  },
};

// API Клиент
const api = {
  integration: {
    // Получение списка интеграций
    getAll: async () => {
      return await get(API_ENDPOINTS.integrations.list());
    },
    
    // Получение конкретной интеграции
    getById: async (id: string | number) => {
      return await get(API_ENDPOINTS.integrations.details(id));
    },
    
    // Создание новой интеграции
    create: async (data: any) => {
      return await post(API_ENDPOINTS.integrations.create(), data);
    },
    
    // Обновление существующей интеграции
    update: async (id: string | number, data: any) => {
      return await put(API_ENDPOINTS.integrations.update(id), data);
    },
    
    // Удаление интеграции
    delete: async (id: string | number) => {
      return await del(API_ENDPOINTS.integrations.delete(id));
    },
    
    // Получение воронок и статусов для интеграции
    getPipelinesAndStatuses: async (id: string | number) => {
      return await get(API_ENDPOINTS.integrations.pipelinesAndStatuses(id));
    },
    
    // Получение пользователей для интеграции
    getUsers: async (id: string | number) => {
      return await get(API_ENDPOINTS.integrations.users(id));
    },
    
    // Получение полей для интеграции
    getFields: async (id: string | number, exportType: string) => {
      return await get(API_ENDPOINTS.integrations.fields(id, exportType));
    }
  },
  
  // Пользователи
  user: {
    // Получение списка пользователей
    getAll: async () => {
      return await get(API_ENDPOINTS.users.list());
    },
    
    // Получение текущего пользователя
    getCurrentUser: async () => {
      return await get(API_ENDPOINTS.users.current());
    },
    
    // Получение конкретного пользователя
    getById: async (id: string | number) => {
      return await get(API_ENDPOINTS.users.details(id));
    },
  },
  
  // Авторизация
  auth: {
    // Авторизация
    login: async (credentials: { username: string; password: string }) => {
      return await post(API_ENDPOINTS.auth.login(), credentials);
    },
    
    // Выход из системы
    logout: async () => {
      return await post(API_ENDPOINTS.auth.logout(), {});
    },
    
    // Обновление токена
    refresh: async () => {
      return await post(API_ENDPOINTS.auth.refresh(), {});
    },
  },
};

export default api; 