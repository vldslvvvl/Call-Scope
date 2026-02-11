import { getAuthHeader } from "./authService";
import { apiUrls } from '../config/env';
import { logger } from '../utils/logger';

// Интерфейс для данных пользователя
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
  // Добавьте дополнительные поля по мере необходимости
}

// URL API для получения данных пользователя
const USER_API_URL = `${apiUrls.getLkUrl()}/users/me/`;

/**
 * Получает данные текущего пользователя
 */
export const fetchUserData = async (): Promise<UserData> => {
  try {
    const authHeader = getAuthHeader();

    if (!authHeader) {
      throw new Error("Пользователь не авторизован");
    }

    const response = await fetch(USER_API_URL, {
      method: "GET",
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(
        `Ошибка получения данных пользователя: ${response.status} ${response.statusText}`
      );
    }

    const userData: UserData = await response.json();

    return userData;
  } catch (error) {
    logger.error("Ошибка при получении данных пользователя:", error);
    throw error;
  }
};

/**
 * Обновляет данные текущего пользователя
 */
export const updateUserData = async (userData: {
  full_name: string;
  email: string;
}): Promise<UserData> => {
  try {
    const authHeader = getAuthHeader();

    if (!authHeader) {
      throw new Error("Пользователь не авторизован");
    }

    const response = await fetch(USER_API_URL, {
      method: "PUT",
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      throw new Error(
        `Ошибка обновления данных пользователя: ${response.status} ${response.statusText}`
      );
    }

    const updatedUserData: UserData = await response.json();

    return updatedUserData;
  } catch (error) {
    logger.error("Ошибка при обновлении данных пользователя:", error);
    throw error;
  }
};

// Интерфейс для ответа проверки пароля
export interface PasswordCheckResponse {
  user_id: {
    id: number;
    created: string;
    tg_id: number;
    seconds_balance: number;
    full_name: string | null;
    email: string | null;
    role: string;
    hashed_password: string;
  };
  correct: boolean;
}

/**
 * Проверка пароля пользователя
 */
export const checkPassword = async (
  password: string
): Promise<PasswordCheckResponse> => {
  try {
    const authHeader = getAuthHeader();

    if (!authHeader) {
      throw new Error("Пользователь не авторизован");
    }

    // Сначала получаем данные пользователя для получения ID
    const userData = await fetchUserData();

    // Формируем данные для отправки
    const formData = new URLSearchParams();
    formData.append("grant_type", "password");
    formData.append("username", userData.id);
    formData.append("password", password);
    formData.append("scope", "");
    formData.append("client_id", "");
    formData.append("client_secret", "");

    const response = await fetch(
      `${apiUrls.getLkUrl()}/users/password`,
      {
        method: "POST",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      }
    );

    if (!response.ok) {
      throw new Error(
        `Ошибка проверки пароля: ${response.status} ${response.statusText}`
      );
    }

    const passwordCheckResponse: PasswordCheckResponse = await response.json();

    return passwordCheckResponse;
  } catch (error) {
    throw error;
  }
};

/**
 * Меняет пароль пользователя
 */
export const changePassword = async (oldPassword: string, newPassword: string): Promise<void> => {
  try {
    const authHeader = getAuthHeader();

    if (!authHeader) {
      throw new Error("Пользователь не авторизован");
    }

    const response = await fetch(
      `${apiUrls.getLkUrl()}/users/me/password`,
      {
        method: "PUT",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          old_password: oldPassword,
          new_password: newPassword,
        }),
      }
    );

    if (!response.ok) {
      throw new Error(
        `Ошибка смены пароля: ${response.status} ${response.statusText}`
      );
    }

  } catch (error) {
    logger.error("Ошибка при смене пароля:", error);
    throw error;
  }
};

// Интерфейс для пользователя компании
export interface CompanyUser {
  id: number;
  created: string;
  tg_id: number;
  tg_username?: string | null;
  seconds_balance: number;
  full_name: string | null;
  email: string | null;
  company_id: number;
  company_role: "admin" | "user";
}

// Интерфейс для ответа API со списком пользователей
export interface CompanyUsersResponse {
  users: CompanyUser[];
  total: number;
  limit: number;
  offset: number;
}

/**
 * Получает список пользователей компании
 */
export const fetchCompanyUsers = async (companyId: number, limit: number = 100, offset: number = 0): Promise<CompanyUsersResponse> => {
  try {
    const authHeader = getAuthHeader();

    if (!authHeader) {
      throw new Error("Пользователь не авторизован");
    }

    const response = await fetch(
      `${apiUrls.getLkUrl()}/users/?company_id=${companyId}&limit=${limit}&offset=${offset}`,
      {
        method: "GET",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(
        `Ошибка получения списка пользователей: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();
    
    // Если API возвращает массив напрямую, оборачиваем его в объект
    if (Array.isArray(data)) {
      return {
        users: data,
        total: data.length,
        limit,
        offset
      };
    }

    return data;
  } catch (error) {
    logger.error("Ошибка при получении списка пользователей компании:", error);
    throw error;
  }
};

/**
 * Обновляет роль пользователя в компании
 */
export const updateUserRole = async (userId: number, companyRole: "admin" | "user"): Promise<CompanyUser> => {
  try {
    const authHeader = getAuthHeader();

    if (!authHeader) {
      throw new Error("Пользователь не авторизован");
    }

    const response = await fetch(
      `${apiUrls.getLkUrl()}/users/${userId}`,
      {
        method: "PATCH",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          company_role: companyRole,
        }),
      }
    );

    if (!response.ok) {
      throw new Error(
        `Ошибка обновления роли пользователя: ${response.status} ${response.statusText}`
      );
    }

    const updatedUser: CompanyUser = await response.json();
    return updatedUser;
  } catch (error) {
    logger.error("Ошибка при обновлении роли пользователя:", error);
    throw error;
  }
};

// Интерфейс для создания пользователя
export interface CreateUserData {
  company_id: number;
  company_role: "admin" | "user";
  full_name: string;
  email: string;
  password: string;
}

// Интерфейс для обновления пользователя
export interface UpdateUserData {
  company_role?: "admin" | "user";
  full_name?: string;
  email?: string;
}

// Интерфейс для компании пользователя
export interface UserCompany {
  id: number;
  name: string;
  firm_name?: string;
  seconds_balance: number;
}

// Интерфейс для ответа со списком компаний
export interface UserCompaniesResponse {
  items?: UserCompany[]; // Новый формат API
  companies: UserCompany[]; // Старый формат API (для обратной совместимости)
}

// Интерфейс для ответа API со списком компаний с пагинацией (для админ панели)
export interface AdminCompaniesResponse {
  total_count: number;
  count: number;
  items?: Record<string, any>[]; // Новый формат API - динамический объект для поддержки любых полей
  companies: Record<string, any>[]; // Старый формат API (для обратной совместимости) - динамический объект для поддержки любых полей
}

/**
 * Создает нового пользователя
 */
export const createUser = async (userData: CreateUserData): Promise<CompanyUser> => {
  try {
    const authHeader = getAuthHeader();

    if (!authHeader) {
      throw new Error("Пользователь не авторизован");
    }

    const response = await fetch(
      `${apiUrls.getLkUrl()}/users`,
      {
        method: "POST",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(userData),
      }
    );

    if (!response.ok) {
      throw new Error(
        `Ошибка создания пользователя: ${response.status} ${response.statusText}`
      );
    }

    const newUser: CompanyUser = await response.json();
    return newUser;
  } catch (error) {
    logger.error("Ошибка при создании пользователя:", error);
    throw error;
  }
};

/**
 * Обновляет данные пользователя
 */
export const updateUser = async (userId: number, userData: UpdateUserData): Promise<CompanyUser> => {
  try {
    const authHeader = getAuthHeader();

    if (!authHeader) {
      throw new Error("Пользователь не авторизован");
    }

    const response = await fetch(
      `${apiUrls.getLkUrl()}/users/${userId}`,
      {
        method: "PATCH",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(userData),
      }
    );

    if (!response.ok) {
      throw new Error(
        `Ошибка обновления пользователя: ${response.status} ${response.statusText}`
      );
    }

    const updatedUser: CompanyUser = await response.json();
    return updatedUser;
  } catch (error) {
    logger.error("Ошибка при обновлении пользователя:", error);
    throw error;
  }
};

/**
 * Получает список компаний пользователя
 */
export const fetchUserCompanies = async (): Promise<UserCompany[]> => {
  try {
    const authHeader = getAuthHeader();

    if (!authHeader) {
      throw new Error("Пользователь не авторизован");
    }

    const response = await fetch(
      `${apiUrls.getLkUrl()}/users/me/companies/?limit=500&offset=0`,
      {
        method: "GET",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(
        `Ошибка получения списка компаний: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();
    
    // Проверяем, является ли ответ массивом или объектом с полем items/companies
    if (Array.isArray(data)) {
      return data;
    } else if (data.items && Array.isArray(data.items)) {
      // Новый формат API - используем items
      return data.items;
    } else if (data.companies && Array.isArray(data.companies)) {
      // Старый формат API - используем companies (для обратной совместимости)
      return data.companies;
    } else {
      logger.warn("Неожиданный формат ответа API для компаний:", data);
      return [];
    }
  } catch (error) {
    logger.error("Ошибка при получении списка компаний пользователя:", error);
    throw error;
  }
};

/**
 * Получает список всех компаний для админ панели с поддержкой пагинации
 */
export const fetchAdminCompanies = async (limit: number = 20, offset: number = 0): Promise<AdminCompaniesResponse> => {
  try {
    const authHeader = getAuthHeader();

    if (!authHeader) {
      throw new Error("Пользователь не авторизован");
    }

    const response = await fetch(
      `${apiUrls.getLkUrl()}/companies/?limit=${limit}&offset=${offset}`,
      {
        method: "GET",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(
        `Ошибка получения списка компаний для админ панели: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();
    
    // Получаем массив компаний с учетом нового формата (items) и старого (companies)
    const companiesArray = data.items && Array.isArray(data.items) 
      ? data.items 
      : data.companies && Array.isArray(data.companies)
      ? data.companies
      : Array.isArray(data)
      ? data
      : [];
    
    // Проверяем формат ответа и адаптируем под AdminCompaniesResponse
    if (data.total_count !== undefined && data.count !== undefined && companiesArray.length > 0) {
      return {
        total_count: data.total_count,
        count: data.count,
        companies: companiesArray
      };
    } else if (Array.isArray(data)) {
      // Если API возвращает только массив, создаем полный ответ
      return {
        total_count: data.length,
        count: data.length,
        companies: data
      };
    } else if (companiesArray.length > 0) {
      // Если есть поле items/companies, но нет count полей
      return {
        total_count: companiesArray.length,
        count: companiesArray.length,
        companies: companiesArray
      };
    } else {
      logger.warn("Неожиданный формат ответа API для админ панели компаний:", data);
      return {
        total_count: 0,
        count: 0,
        companies: []
      };
    }
  } catch (error) {
    logger.error("Ошибка при получении списка компаний для админ панели:", error);
    throw error;
  }
};

// Интерфейс для транзакции
export interface Transaction {
  id: number;
  created: string;
  company_id: number;
  user_id: number | null;
  payment_sum: number;
  payment_currency: string;
  minutes: number;
  payment_type: string;
  description: string | null;
}

// Интерфейс для ответа API транзакций
export interface AdminTransactionsResponse {
  total_count: number;
  count: number;
  items: Transaction[];
}

/**
 * Получает список транзакций для админ панели с поддержкой пагинации
 */
export const fetchAdminTransactions = async (
  companyId: number,
  limit: number = 20,
  offset: number = 0
): Promise<AdminTransactionsResponse> => {
  try {
    const authHeader = getAuthHeader();

    if (!authHeader) {
      throw new Error("Пользователь не авторизован");
    }

    const response = await fetch(
      `${apiUrls.getLkUrl()}/transactions?company_id=${companyId}&limit=${limit}&offset=${offset}`,
      {
        method: "GET",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(
        `Ошибка получения списка транзакций: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();
    
    // Проверяем формат ответа
    if (data.total_count !== undefined && data.count !== undefined && data.items) {
      return {
        total_count: data.total_count,
        count: data.count,
        items: Array.isArray(data.items) ? data.items : []
      };
    } else {
      logger.warn("Неожиданный формат ответа API для транзакций:", data);
      return {
        total_count: 0,
        count: 0,
        items: []
      };
    }
  } catch (error) {
    logger.error("Ошибка при получении списка транзакций:", error);
    throw error;
  }
};

/**
 * Получает информацию о конкретной компании по ID через query параметр
 */
export const fetchCompanyById = async (companyId: number): Promise<UserCompany> => {
  try {
    const authHeader = getAuthHeader();

    if (!authHeader) {
      throw new Error("Пользователь не авторизован");
    }

    // Получаем компанию по ID (path параметр)
    const response = await fetch(
      `${apiUrls.getLkUrl()}/companies/${companyId}`,
      {
        method: "GET",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(
        `Ошибка получения информации о компании: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();
    
    // API возвращает объект компании напрямую
    // Ответ: {"id":1,"name":"название","firm_name":null,"seconds_balance":348}
    if (data && typeof data === 'object' && data.id) {
      return data as UserCompany;
    } else {
      throw new Error(`Компания с ID ${companyId} не найдена или у вас нет доступа к ней`);
    }
  } catch (error) {
    logger.error("Ошибка при получении информации о компании:", error);
    throw error;
  }
};


// Интерфейс для ответа API с транзакциями
export interface TransactionsResponse {
  total_count: number;
  count: number;
  items?: Transaction[]; // Новый формат API
  tasks: Transaction[]; // Старый формат API (для обратной совместимости)
}

/**
 * Получает список транзакций компании
 */
export const fetchCompanyTransactions = async (
  companyId: number, 
  limit: number = 10, 
  offset: number = 0
): Promise<TransactionsResponse> => {
  try {
    const authHeader = getAuthHeader();

    if (!authHeader) {
      throw new Error("Пользователь не авторизован");
    }

    const response = await fetch(
      `${apiUrls.getLkUrl()}/transactions?company_id=${companyId}&limit=${limit}&offset=${offset}`,
      {
        method: "GET",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(
        `Ошибка получения списка транзакций: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();
    
    // Проверяем новый формат (items) и старый формат (tasks) для обратной совместимости
    const tasksList = data.items && Array.isArray(data.items)
      ? data.items
      : data.tasks && Array.isArray(data.tasks)
      ? data.tasks
      : [];
    
    // Возвращаем нормализованный ответ
    return {
      total_count: data.total_count || 0,
      count: data.count || tasksList.length,
      items: tasksList,
      tasks: tasksList, // Для обратной совместимости
    };
  } catch (error) {
    logger.error("Ошибка при получении списка транзакций:", error);
    throw error;
  }
};

/**
 * Обновляет данные компании
 */
export const updateCompany = async (
  companyId: number,
  data: { name?: string; firm_name?: string; auto_billing?: boolean }
): Promise<UserCompany> => {
  try {
    const authHeader = getAuthHeader();

    if (!authHeader) {
      throw new Error("Пользователь не авторизован");
    }

    const response = await fetch(
      `${apiUrls.getLkUrl()}/companies/${companyId}`,
      {
        method: "PATCH",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      }
    );

    if (!response.ok) {
      throw new Error(
        `Ошибка обновления данных компании: ${response.status} ${response.statusText}`
      );
    }

    const updatedCompany: UserCompany = await response.json();
    return updatedCompany;
  } catch (error) {
    logger.error("Ошибка при обновлении данных компании:", error);
    throw error;
  }
};