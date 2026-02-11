/**
 * Демо-версия сервиса работы с пользователями
 */

import { getDemoData, setDemoData, initDemoData } from './storageUtils';
import type { CompanyUser, UserCompany, CreateUserData, UpdateUserData } from '../userService';

// Экспортируем UserData для использования в других модулях
export interface UserData {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  patronymic?: string;
  phone?: string;
  company_name?: string;
  position?: string;
  disabled?: boolean;
  is_active?: boolean;
  created_at?: string;
  tg_id?: number;
  user_id?: string;
  seconds_balance?: number;
  created?: string;
  company_role?: "admin" | "user";
  company_id?: number;
  is_admin?: boolean;
  user?: {
    tg_id: number | string;
  };
}

/**
 * Получает данные текущего пользователя
 */
export const fetchUserData = async (): Promise<UserData> => {
  initDemoData();
  
  const user = getDemoData<UserData>('demo_user');
  if (!user) {
    throw new Error('Пользователь не найден');
  }
  
  return user;
};

/**
 * Обновляет данные текущего пользователя
 */
export const updateUserData = async (userData: {
  full_name: string;
  email: string;
}): Promise<UserData> => {
  initDemoData();
  
  const currentUser = getDemoData<UserData>('demo_user');
  if (!currentUser) {
    throw new Error('Пользователь не найден');
  }
  
  const updatedUser: UserData = {
    ...currentUser,
    full_name: userData.full_name,
    email: userData.email,
  };
  
  setDemoData('demo_user', updatedUser);
  return updatedUser;
};

/**
 * Проверка пароля пользователя (всегда успешная в демо-режиме)
 */
export const checkPassword = async (_password: string): Promise<{ user_id: { id: number; created: string; tg_id: number; seconds_balance: number; full_name: string | null; email: string | null; role: string; hashed_password: string }; correct: boolean }> => {
  initDemoData();
  
  const user = await fetchUserData();
  
  return {
    user_id: {
      id: parseInt(user.id),
      created: user.created_at || new Date().toISOString(),
      tg_id: user.tg_id || 0,
      seconds_balance: user.seconds_balance || 0,
      full_name: user.full_name || null,
      email: user.email || null,
      role: user.company_role || 'user',
      hashed_password: 'demo_hash',
    },
    correct: true, // Всегда true в демо-режиме
  };
};

/**
 * Меняет пароль пользователя (всегда успешная в демо-режиме)
 */
export const changePassword = async (_oldPassword: string, _newPassword: string): Promise<void> => {
  initDemoData();
  // В демо-режиме просто ничего не делаем
  return Promise.resolve();
};

/**
 * Получает список пользователей компании
 */
export const fetchCompanyUsers = async (_companyId: number, limit: number = 100, offset: number = 0): Promise<{ users: CompanyUser[]; total: number; limit: number; offset: number }> => {
  initDemoData();

  const allUsers = getDemoData<CompanyUser[]>('demo_company_users') || [];
  const paginatedUsers = allUsers.slice(offset, offset + limit);

  return {
    users: paginatedUsers,
    total: allUsers.length,
    limit,
    offset,
  };
};

/**
 * Обновляет роль пользователя в компании
 */
export const updateUserRole = async (userId: number, companyRole: "admin" | "user"): Promise<CompanyUser> => {
  initDemoData();

  const users = getDemoData<CompanyUser[]>('demo_company_users') || [];
  const index = users.findIndex((u) => u.id === userId);
  if (index === -1) {
    throw new Error('Пользователь не найден');
  }

  const updatedUser: CompanyUser = { ...users[index], company_role: companyRole };
  const newUsers = [...users];
  newUsers[index] = updatedUser;
  setDemoData('demo_company_users', newUsers);

  return updatedUser;
};

/**
 * Создает нового пользователя
 */
export const createUser = async (userData: CreateUserData): Promise<CompanyUser> => {
  initDemoData();

  const users = getDemoData<CompanyUser[]>('demo_company_users') || [];
  const nextId = users.length > 0 ? Math.max(...users.map((u) => u.id)) + 1 : 1;
  const newUser: CompanyUser = {
    id: nextId,
    created: new Date().toISOString(),
    tg_id: 0,
    seconds_balance: 0,
    full_name: userData.full_name,
    email: userData.email,
    company_id: userData.company_id,
    company_role: userData.company_role,
  };

  const newUsers = [...users, newUser];
  setDemoData('demo_company_users', newUsers);
  return newUser;
};

/**
 * Обновляет данные пользователя
 */
export const updateUser = async (userId: number, userData: UpdateUserData): Promise<CompanyUser> => {
  initDemoData();

  const users = getDemoData<CompanyUser[]>('demo_company_users') || [];
  const index = users.findIndex((u) => u.id === userId);
  if (index === -1) {
    throw new Error('Пользователь не найден');
  }

  const updatedUser: CompanyUser = {
    ...users[index],
    ...(userData.full_name != null && { full_name: userData.full_name }),
    ...(userData.email != null && { email: userData.email }),
    ...(userData.company_role != null && { company_role: userData.company_role }),
  };
  const newUsers = [...users];
  newUsers[index] = updatedUser;
  setDemoData('demo_company_users', newUsers);

  return updatedUser;
};

/**
 * Получает список компаний пользователя
 */
export const fetchUserCompanies = async (): Promise<UserCompany[]> => {
  initDemoData();
  
  const companies = getDemoData<UserCompany[]>('demo_companies');
  return companies || [];
};

/**
 * Получает список всех компаний для админ панели
 */
export const fetchAdminCompanies = async (limit: number = 20, offset: number = 0): Promise<{ total_count: number; count: number; items?: Record<string, any>[]; companies: Record<string, any>[] }> => {
  initDemoData();
  
  const companies = getDemoData<UserCompany[]>('demo_companies') || [];
  const paginatedCompanies = companies.slice(offset, offset + limit);
  
  return {
    total_count: companies.length,
    count: paginatedCompanies.length,
    companies: paginatedCompanies as Record<string, any>[],
    items: paginatedCompanies as Record<string, any>[],
  };
};

/**
 * Получает информацию о компании по ID
 */
export const fetchCompanyById = async (companyId: number): Promise<UserCompany> => {
  initDemoData();
  
  const companies = getDemoData<UserCompany[]>('demo_companies') || [];
  const company = companies.find(c => c.id === companyId);
  
  if (!company) {
    throw new Error(`Компания с ID ${companyId} не найдена`);
  }
  
  return company;
};

/**
 * Получает список транзакций компании
 */
export const fetchCompanyTransactions = async (_companyId: number, _limit: number = 10, _offset: number = 0): Promise<{ total_count: number; count: number; items?: any[]; tasks: any[] }> => {
  initDemoData();
  
  // В демо-режиме возвращаем пустой список транзакций
  return {
    total_count: 0,
    count: 0,
    items: [],
    tasks: [],
  };
};

/**
 * Обновляет данные компании
 */
export const updateCompany = async (companyId: number, data: { name?: string; firm_name?: string; auto_billing?: boolean }): Promise<UserCompany> => {
  initDemoData();
  
  const companies = getDemoData<UserCompany[]>('demo_companies') || [];
  const companyIndex = companies.findIndex(c => c.id === companyId);
  
  if (companyIndex === -1) {
    throw new Error(`Компания с ID ${companyId} не найдена`);
  }
  
  const updatedCompany: UserCompany = {
    ...companies[companyIndex],
    ...(data.name && { name: data.name }),
    ...(data.firm_name !== undefined && { firm_name: data.firm_name }),
  };
  
  companies[companyIndex] = updatedCompany;
  setDemoData('demo_companies', companies);
  
  return updatedCompany;
};
