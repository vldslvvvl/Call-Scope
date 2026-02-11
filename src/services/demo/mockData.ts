/**
 * Начальные мок-данные для демо-режима
 */

import type { UserData, CompanyUser } from '../userService';
import type { ReportApiResponse } from '../../pages/Reports/types';
import type { TaskStatusResponse } from '../../pages/Reports/types';
import type { IntegrationData } from '../../pages/Reports/types';
import type { ViewBatch } from '../../types/report';
import type { QuestionBatch } from '../../types/report';
import type { DashboardApi, DashboardWidgetApi } from '../../types/dashboard';
import type { ChartApiResponse, ParameterApiResponse, FilterApiResponse } from '../../types/chart';

// Мок пользователь (admin с правами)
export const mockUser: UserData = {
  id: '1',
  email: 'demo@example.com',
  first_name: 'Демо',
  last_name: 'Пользователь',
  full_name: 'Демо Пользователь',
  company_name: 'Демо Компания',
  company_id: 1,
  company_role: 'admin',
  is_admin: true,
  seconds_balance: 10000,
  created_at: new Date().toISOString(),
  is_active: true,
};

// Мок компания
export const mockCompany = {
  id: 1,
  name: 'Демо Компания',
  firm_name: 'ООО "Демо Компания"',
  seconds_balance: 10000,
};

// Мок пользователи компании (для списка в профиле компании)
export const mockCompanyUsers: CompanyUser[] = [
  {
    id: 1,
    created: new Date().toISOString(),
    tg_id: 100000001,
    seconds_balance: 10000,
    full_name: 'Демо Пользователь',
    email: 'demo@example.com',
    company_id: 1,
    company_role: 'admin',
  },
  {
    id: 2,
    created: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    tg_id: 100000002,
    seconds_balance: 5000,
    full_name: 'Анна Смирнова',
    email: 'anna.smirnova@example.com',
    company_id: 1,
    company_role: 'user',
  },
  {
    id: 3,
    created: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    tg_id: 100000003,
    seconds_balance: 7500,
    full_name: 'Иван Петров',
    email: 'ivan.petrov@example.com',
    company_id: 1,
    company_role: 'user',
  },
  {
    id: 4,
    created: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    tg_id: 100000004,
    seconds_balance: 3000,
    full_name: 'Мария Козлова',
    email: 'maria.kozlova@example.com',
    company_id: 1,
    company_role: 'user',
  },
];

// Мок интеграции всех типов для создания отчёта и для отображения в списке отчётов.
// Все mockReports ссылаются на эти интеграции по полю integration_id (id от 1 до 9).
export const mockIntegrations: IntegrationData[] = [
  {
    id: 1,
    name: 'Bitrix24 Интеграция',
    type: 'bitrix24',
    service_name: 'bitrix24',
    active: true,
    created: new Date().toISOString(),
    data: JSON.stringify({
      access: {
        application_token: 'demo_token',
        webhook_url: 'https://demo.bitrix24.ru/rest/1/demo/',
      },
    }),
  },
  {
    id: 2,
    name: 'amoCRM Интеграция',
    type: 'amocrm',
    service_name: 'amocrm',
    active: true,
    created: new Date().toISOString(),
    data: JSON.stringify({
      access: {
        client_id: 'demo_client_id',
        client_secret: 'demo_secret',
        subdomain: 'demo',
      },
    }),
  },
  {
    id: 3,
    name: 'Beeline Интеграция',
    type: 'beeline',
    service_name: 'beeline',
    active: true,
    created: new Date().toISOString(),
    data: JSON.stringify({
      access: {
        api_key: 'demo_api_key',
        account_id: 'demo_account',
      },
    }),
  },
  {
    id: 4,
    name: 'SIPUNI Интеграция',
    type: 'sipuni',
    service_name: 'sipuni',
    active: true,
    created: new Date().toISOString(),
    data: JSON.stringify({
      access: {
        api_key: 'demo_sipuni_key',
      },
    }),
  },
  {
    id: 5,
    name: 'Mango Интеграция',
    type: 'mango',
    service_name: 'mango',
    active: true,
    created: new Date().toISOString(),
    data: JSON.stringify({
      access: {
        api_key: 'demo_mango_key',
        api_salt: 'demo_salt',
      },
    }),
  },
  {
    id: 6,
    name: 'Zoom Интеграция',
    type: 'zoom',
    service_name: 'zoom',
    active: true,
    created: new Date().toISOString(),
    data: JSON.stringify({
      access: {
        account_id: 'demo_zoom_account',
        api_key: 'demo_zoom_key',
      },
    }),
  },
  {
    id: 7,
    name: 'OnlinePBX Интеграция',
    type: 'onlinepbx',
    service_name: 'onlinepbx',
    active: true,
    created: new Date().toISOString(),
    data: JSON.stringify({
      access: {
        api_key: 'demo_onlinepbx_key',
      },
    }),
  },
  {
    id: 8,
    name: 'Telegram Интеграция',
    type: 'telegram',
    service_name: 'telegram',
    active: true,
    created: new Date().toISOString(),
    data: JSON.stringify({
      access: {
        telegram_id: '123456789',
      },
    }),
  },
  {
    id: 9,
    name: 'Custom API Интеграция',
    type: 'custom',
    service_name: 'custom',
    active: true,
    created: new Date().toISOString(),
    data: JSON.stringify({
      access: {
        api_url: 'https://demo.api.example.com',
        api_key: 'demo_custom_key',
      },
    }),
  },
];

// Экспортируем первую интеграцию для обратной совместимости
export const mockIntegration = mockIntegrations[0];

// Мок отчеты (18 отчетов с различными интеграциями и настройками)
export const mockReports: ReportApiResponse[] = [
  // Bitrix24 отчеты (1-4)
  {
    id: 1,
    name: 'Отчет по продажам',
    description: 'Анализ звонков менеджеров по продажам',
    created: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 1,
    integration_id: 1,
    settings: JSON.stringify({
      entity_deal_number: 'first',
      consider_previous_call: false,
      note_template: '',
    }),
    filters: JSON.stringify({
      min_duration: 60,
      max_duration: null,
      only_first_call: false,
      allowed_call_types: ['in', 'out'],
      restricted_phones: [],
      write_note: true,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: ['DEAL'],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: ['entity_link', 'phone_number', 'call_type'],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: null,
    }),
    context: 'Проанализируй звонки менеджеров и определи качество работы с клиентами',
    active: true,
    sheet_id: null,
  },
  {
    id: 2,
    name: 'Отчет по поддержке',
    description: 'Анализ обращений в службу поддержки',
    created: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 2,
    integration_id: 1,
    settings: JSON.stringify({
      entity_deal_number: 'last',
      consider_previous_call: true,
      note_template: 'Обращение: {текст}',
    }),
    filters: JSON.stringify({
      min_duration: 30,
      max_duration: 600,
      only_first_call: true,
      allowed_call_types: ['in'],
      restricted_phones: [],
      write_note: true,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: ['DEAL'],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: ['entity_link', 'phone_number'],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: 300,
    }),
    context: 'Проанализируй обращения в поддержку и определи частые проблемы',
    active: true,
    sheet_id: null,
  },
  {
    id: 3,
    name: 'Отчет по входящим звонкам',
    description: 'Анализ всех входящих звонков',
    created: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 3,
    integration_id: 1,
    settings: JSON.stringify({
      entity_deal_number: 'first',
      consider_previous_call: false,
      note_template: '',
    }),
    filters: JSON.stringify({
      min_duration: null,
      max_duration: null,
      only_first_call: false,
      allowed_call_types: ['in'],
      restricted_phones: [],
      write_note: false,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: [],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: null,
    }),
    context: 'Проанализируй входящие звонки',
    active: false,
    sheet_id: null,
  },
  {
    id: 4,
    name: 'Отчет по лидам Bitrix24',
    description: 'Анализ работы с лидами',
    created: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 1,
    integration_id: 1,
    settings: JSON.stringify({
      entity_deal_number: 'first',
      consider_previous_call: false,
      note_template: 'Лид: {текст}',
    }),
    filters: JSON.stringify({
      min_duration: 45,
      max_duration: null,
      only_first_call: true,
      allowed_call_types: ['in', 'out'],
      restricted_phones: [],
      write_note: true,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: ['LEAD'],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: ['entity_link', 'phone_number'],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: null,
    }),
    context: 'Проанализируй работу с лидами и определи конверсию',
    active: true,
    sheet_id: null,
  },
  // amoCRM отчеты (5-7)
  {
    id: 5,
    name: 'Отчет по сделкам amoCRM',
    description: 'Анализ сделок в amoCRM',
    created: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 1,
    integration_id: 2,
    settings: JSON.stringify({
      entity_deal_number: 'first',
      consider_previous_call: false,
      note_template: '',
    }),
    filters: JSON.stringify({
      min_duration: 60,
      max_duration: null,
      only_first_call: false,
      allowed_call_types: ['in', 'out'],
      restricted_phones: [],
      write_note: true,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: ['entity_link', 'phone_number', 'call_type'],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: null,
    }),
    context: 'Проанализируй сделки в amoCRM и определи эффективность менеджеров',
    active: true,
    sheet_id: null,
  },
  {
    id: 6,
    name: 'Отчет по контактам amoCRM',
    description: 'Анализ работы с контактами',
    created: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 2,
    integration_id: 2,
    settings: JSON.stringify({
      entity_deal_number: 'last',
      consider_previous_call: true,
      note_template: 'Контакт: {текст}',
    }),
    filters: JSON.stringify({
      min_duration: 30,
      max_duration: 300,
      only_first_call: false,
      allowed_call_types: ['in'],
      restricted_phones: [],
      write_note: true,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: ['entity_link', 'phone_number'],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: 200,
    }),
    context: 'Проанализируй работу с контактами',
    active: true,
    sheet_id: null,
  },
  {
    id: 7,
    name: 'Отчет по компаниям amoCRM',
    description: 'Анализ звонков по компаниям',
    created: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 3,
    integration_id: 2,
    settings: JSON.stringify({
      entity_deal_number: 'first',
      consider_previous_call: false,
      note_template: '',
    }),
    filters: JSON.stringify({
      min_duration: null,
      max_duration: null,
      only_first_call: false,
      allowed_call_types: ['in', 'out'],
      restricted_phones: [],
      write_note: false,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: [],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: null,
    }),
    context: 'Проанализируй звонки по компаниям',
    active: false,
    sheet_id: null,
  },
  // Beeline отчеты (8-9)
  {
    id: 8,
    name: 'Отчет по звонкам Beeline',
    description: 'Анализ всех звонков через Beeline',
    created: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 1,
    integration_id: 3,
    settings: JSON.stringify({
      entity_deal_number: 'first',
      consider_previous_call: false,
      note_template: '',
    }),
    filters: JSON.stringify({
      min_duration: 60,
      max_duration: null,
      only_first_call: false,
      allowed_call_types: ['in', 'out'],
      restricted_phones: [],
      write_note: true,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: ['phone_number', 'call_type'],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: null,
    }),
    context: 'Проанализируй звонки через Beeline и определи качество связи',
    active: true,
    sheet_id: null,
  },
  {
    id: 9,
    name: 'Отчет по исходящим Beeline',
    description: 'Анализ исходящих звонков',
    created: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 2,
    integration_id: 3,
    settings: JSON.stringify({
      entity_deal_number: 'first',
      consider_previous_call: false,
      note_template: '',
    }),
    filters: JSON.stringify({
      min_duration: 45,
      max_duration: 600,
      only_first_call: false,
      allowed_call_types: ['out'],
      restricted_phones: [],
      write_note: false,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: ['phone_number'],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: null,
    }),
    context: 'Проанализируй исходящие звонки',
    active: true,
    sheet_id: null,
  },
  // SIPUNI отчеты (10-11)
  {
    id: 10,
    name: 'Отчет по звонкам SIPUNI',
    description: 'Анализ звонков через SIPUNI',
    created: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 1,
    integration_id: 4,
    settings: JSON.stringify({
      entity_deal_number: 'first',
      consider_previous_call: false,
      note_template: '',
    }),
    filters: JSON.stringify({
      min_duration: 30,
      max_duration: null,
      only_first_call: false,
      allowed_call_types: ['in', 'out'],
      restricted_phones: [],
      write_note: true,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: ['phone_number', 'call_type'],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: null,
    }),
    context: 'Проанализируй звонки через SIPUNI',
    active: true,
    sheet_id: null,
  },
  {
    id: 11,
    name: 'Отчет по входящим SIPUNI',
    description: 'Анализ входящих звонков',
    created: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 2,
    integration_id: 4,
    settings: JSON.stringify({
      entity_deal_number: 'last',
      consider_previous_call: true,
      note_template: 'Входящий: {текст}',
    }),
    filters: JSON.stringify({
      min_duration: 20,
      max_duration: 500,
      only_first_call: true,
      allowed_call_types: ['in'],
      restricted_phones: [],
      write_note: true,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: ['phone_number'],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: 150,
    }),
    context: 'Проанализируй входящие звонки через SIPUNI',
    active: true,
    sheet_id: null,
  },
  // Mango отчеты (12-13)
  {
    id: 12,
    name: 'Отчет по звонкам Mango',
    description: 'Анализ звонков через Mango',
    created: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 1,
    integration_id: 5,
    settings: JSON.stringify({
      entity_deal_number: 'first',
      consider_previous_call: false,
      note_template: '',
    }),
    filters: JSON.stringify({
      min_duration: 60,
      max_duration: null,
      only_first_call: false,
      allowed_call_types: ['in', 'out'],
      restricted_phones: [],
      write_note: true,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: ['phone_number', 'call_type'],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: null,
    }),
    context: 'Проанализируй звонки через Mango',
    active: true,
    sheet_id: null,
  },
  {
    id: 13,
    name: 'Отчет по продажам Mango',
    description: 'Анализ продаж через Mango',
    created: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 2,
    integration_id: 5,
    settings: JSON.stringify({
      entity_deal_number: 'first',
      consider_previous_call: false,
      note_template: 'Продажа: {текст}',
    }),
    filters: JSON.stringify({
      min_duration: 90,
      max_duration: null,
      only_first_call: false,
      allowed_call_types: ['out'],
      restricted_phones: [],
      write_note: true,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: ['phone_number'],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: null,
    }),
    context: 'Проанализируй продажи через Mango',
    active: true,
    sheet_id: null,
  },
  // Zoom отчеты (14-15)
  {
    id: 14,
    name: 'Отчет по конференциям Zoom',
    description: 'Анализ видеозвонков Zoom',
    created: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 1,
    integration_id: 6,
    settings: JSON.stringify({
      entity_deal_number: 'first',
      consider_previous_call: false,
      note_template: '',
    }),
    filters: JSON.stringify({
      min_duration: 300,
      max_duration: null,
      only_first_call: false,
      allowed_call_types: ['in', 'out'],
      restricted_phones: [],
      write_note: true,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: [],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: null,
    }),
    context: 'Проанализируй видеозвонки Zoom и определи эффективность встреч',
    active: true,
    sheet_id: null,
  },
  {
    id: 15,
    name: 'Отчет по встречам Zoom',
    description: 'Анализ деловых встреч',
    created: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 2,
    integration_id: 6,
    settings: JSON.stringify({
      entity_deal_number: 'last',
      consider_previous_call: true,
      note_template: 'Встреча: {текст}',
    }),
    filters: JSON.stringify({
      min_duration: 600,
      max_duration: 7200,
      only_first_call: true,
      allowed_call_types: ['in', 'out'],
      restricted_phones: [],
      write_note: true,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: [],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: 500,
    }),
    context: 'Проанализируй деловые встречи в Zoom',
    active: true,
    sheet_id: null,
  },
  // OnlinePBX отчеты (16-17)
  {
    id: 16,
    name: 'Отчет по звонкам OnlinePBX',
    description: 'Анализ звонков через OnlinePBX',
    created: new Date(Date.now() - 16 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 1,
    integration_id: 7,
    settings: JSON.stringify({
      entity_deal_number: 'first',
      consider_previous_call: false,
      note_template: '',
    }),
    filters: JSON.stringify({
      min_duration: 40,
      max_duration: null,
      only_first_call: false,
      allowed_call_types: ['in', 'out'],
      restricted_phones: [],
      write_note: true,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: ['phone_number', 'call_type'],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: null,
    }),
    context: 'Проанализируй звонки через OnlinePBX',
    active: true,
    sheet_id: null,
  },
  {
    id: 17,
    name: 'Отчет по клиентам OnlinePBX',
    description: 'Анализ работы с клиентами',
    created: new Date(Date.now() - 17 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 2,
    integration_id: 7,
    settings: JSON.stringify({
      entity_deal_number: 'first',
      consider_previous_call: false,
      note_template: 'Клиент: {текст}',
    }),
    filters: JSON.stringify({
      min_duration: 60,
      max_duration: 1800,
      only_first_call: false,
      allowed_call_types: ['in'],
      restricted_phones: [],
      write_note: true,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: ['phone_number'],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: 300,
    }),
    context: 'Проанализируй работу с клиентами через OnlinePBX',
    active: true,
    sheet_id: null,
  },
  // Telegram отчёт (18)
  {
    id: 18,
    name: 'Отчет по Telegram',
    description: 'Анализ обращений через Telegram-бота',
    created: new Date(Date.now() - 19 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 1,
    integration_id: 8,
    settings: JSON.stringify({
      entity_deal_number: 'first',
      consider_previous_call: false,
      note_template: '',
    }),
    filters: JSON.stringify({
      min_duration: null,
      max_duration: null,
      only_first_call: false,
      allowed_call_types: ['in', 'out'],
      restricted_phones: [],
      write_note: false,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: [],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: null,
    }),
    context: 'Проанализируй обращения через Telegram',
    active: true,
    sheet_id: null,
  },
  // Custom API отчет (19)
  {
    id: 19,
    name: 'Отчет по Custom API',
    description: 'Анализ данных из Custom API',
    created: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 1,
    integration_id: 9,
    settings: JSON.stringify({
      entity_deal_number: 'first',
      consider_previous_call: false,
      note_template: '',
    }),
    filters: JSON.stringify({
      min_duration: null,
      max_duration: null,
      only_first_call: false,
      allowed_call_types: ['in', 'out'],
      restricted_phones: [],
      write_note: false,
      responsible_users: [],
      responsible_users_not_in: [],
      bitrix_entities_in: [],
      pipelines_in: [],
      pipelines_not_in: [],
      statuses_in: [],
      statuses_not_in: [],
      custom_fields: [],
    }),
    crm_data: JSON.stringify({
      system_fields: [],
      user_fields: [],
      crm_fields: [],
      get_deal_timeout: null,
    }),
    context: 'Проанализируй данные из Custom API',
    active: true,
    sheet_id: null,
  },
];

// Константы для генерации данных
const CLIENT_NAMES = ['Иван Петров', 'Мария Сидорова', 'Алексей Козлов', 'Елена Волкова', 'Дмитрий Смирнов', 'Ольга Новикова', 'Сергей Лебедев', 'Анна Соколова'];

// Функция для генерации реалистичных транскриптов
const generateRealisticTranscript = (index: number, clientName: string): string => {
  const transcripts = [
    `Менеджер: Здравствуйте, ${clientName}! Меня зовут Алексей, я менеджер по продажам. Чем могу помочь?\n\nКлиент: Здравствуйте! Я интересуюсь вашими услугами. Можете рассказать подробнее?\n\nМенеджер: Конечно! Мы предлагаем комплексные решения для бизнеса. Какие задачи вы хотите решить?\n\nКлиент: Нам нужно автоматизировать процессы. Сколько это будет стоить?\n\nМенеджер: Стоимость зависит от объема работ. Давайте обсудим детали на встрече.`,
    `Менеджер: Добрый день! Это ${clientName}?\n\nКлиент: Да, это я.\n\nМенеджер: Отлично! Я звоню по поводу вашего запроса. Вы интересовались нашими услугами поддержки?\n\nКлиент: Да, нам нужна техническая поддержка 24/7.\n\nМенеджер: У нас есть несколько тарифов. Базовый включает поддержку в рабочее время, премиум - круглосуточную поддержку.\n\nКлиент: А какая гарантия качества?\n\nМенеджер: Мы гарантируем ответ в течение 15 минут и решение проблемы в течение 2 часов.`,
    `Клиент: Здравствуйте, я ${clientName}. Мне нужна консультация.\n\nМенеджер: Здравствуйте! С удовольствием помогу. По какому вопросу?\n\nКлиент: Хочу узнать про ваши продукты. Какие у вас есть варианты?\n\nМенеджер: У нас три основных пакета: Стартовый, Бизнес и Премиум. Стартовый подходит для малого бизнеса, Бизнес - для среднего, Премиум - для крупных компаний.\n\nКлиент: А можно попробовать перед покупкой?\n\nМенеджер: Конечно! Предоставляем бесплатный тестовый период на 14 дней.`,
    `Менеджер: ${clientName}, добрый день! Это Алексей из компании. Вы оставляли заявку на нашем сайте?\n\nКлиент: Да, я интересовался вашими услугами.\n\nМенеджер: Отлично! Расскажите, какие задачи вы хотите решить?\n\nКлиент: Нам нужно улучшить работу с клиентами. Есть ли у вас CRM система?\n\nМенеджер: Да, у нас есть собственная CRM с интеграцией в популярные сервисы. Она поможет автоматизировать работу с клиентами.\n\nКлиент: Звучит интересно. Когда можно начать?\n\nМенеджер: Мы можем начать уже на следующей неделе. Предлагаю провести демонстрацию.`,
    `Клиент: Здравствуйте, меня зовут ${clientName}. Я хочу узнать про ваши услуги.\n\nМенеджер: Здравствуйте! Рад помочь. Что именно вас интересует?\n\nКлиент: Нужна помощь с настройкой системы. Можете помочь?\n\nМенеджер: Конечно! У нас есть команда специалистов, которые помогут с настройкой и обучением сотрудников.\n\nКлиент: А сколько это займет времени?\n\nМенеджер: Обычно настройка занимает 3-5 рабочих дней, в зависимости от сложности. Обучение - еще 2 дня.\n\nКлиент: Хорошо, давайте обсудим детали.`,
  ];
  return transcripts[index % transcripts.length];
};

// Мок задачи/звонки (расширенные с разными статусами и шагами)
export const mockTasks: TaskStatusResponse[] = Array.from({ length: 50 }, (_, i) => {
  const createdDate = new Date(Date.now() - (i * 2 * 60 * 60 * 1000));
  
  // Разные статусы (большинство done, чтобы данные отображались)
  const statuses: Array<'in_progress' | 'done' | 'error'> = ['done', 'done', 'done', 'done', 'done', 'done', 'done', 'in_progress', 'done', 'error'];
  const status = statuses[i % statuses.length];
  
  // Разные шаги
  const steps = ['analysis', 'transcription', 'analysis', 'assembly', 'analysis'];
  const step = steps[i % steps.length];
  
  // Разные типы ответов для разных колонок (более разнообразные и реалистичные данные)
  const qualityOptions = ['Да', 'Нет', 'Частично'];
  const ratingOptions = ['Отлично', 'Хорошо', 'Удовлетворительно', 'Плохо'];
  const priorityOptions = ['Высокий', 'Средний', 'Низкий'];
  const ratingNumbers = ['5', '4', '3', '2', '1'];
  
  // Генерируем более реалистичные данные
  const clientName = CLIENT_NAMES[i % CLIENT_NAMES.length];
  const callReport: Record<string, string> = {
    '1': qualityOptions[Math.floor(Math.random() * qualityOptions.length)], // answer_variant - Качество работы
    '2': `${Math.floor(Math.random() * 40) + 60}%`, // percentage - Процент успеха (60-100%)
    '3': ratingOptions[Math.floor(Math.random() * ratingOptions.length)], // answer_variant - Оценка клиента
    '4': clientName, // text - Имя клиента
    '5': `${Math.floor(Math.random() * 15) + 1}`, // number - Количество упоминаний (1-15)
    '6': ratingNumbers[Math.floor(Math.random() * ratingNumbers.length)], // rating - Рейтинг звонка
    '7': `1. Вопрос о ценах\n2. Вопрос о сроках доставки\n3. Вопрос о гарантии\n4. Вопрос о дополнительных услугах`, // numbered_list - Список вопросов
    '8': `• Обсуждение условий сотрудничества\n• Уточнение технических деталей\n• Согласование сроков\n• Обсуждение бюджета`, // unordered_list - Ключевые моменты
    '9': priorityOptions[Math.floor(Math.random() * priorityOptions.length)], // answer_variant - Приоритет
    '10': `${Math.floor(Math.random() * 30) + 70}%`, // percentage - Уровень удовлетворенности (70-100%)
  };
  

  return {
    id: i + 1,
    created: createdDate.toISOString(),
    user_id: 1,
    deal_id: i + 1,
    report_id: (i % mockReports.length) + 1, // распределение по всем моковым отчётам (1..N)
    step,
    status,
    error_details: status === 'error' ? 'Ошибка обработки звонка' : null,
    is_archived: i >= 40,
    transcript_id: status === 'done' ? `transcript_${i + 1}` : null,
    analyze_id: status === 'done' ? `analyze_${i + 1}` : null,
    analyze_data: status === 'done' ? JSON.stringify(callReport) : null,
    assembly_duration: status === 'done' ? Math.floor(Math.random() * 30) + 10 : null,
    initial_duration: Math.floor(Math.random() * 300) + 60,
    duration_sec: Math.floor(Math.random() * 300) + 60,
    file_url: `https://demo.example.com/calls/call_${i + 1}.mp3`,
    data: JSON.stringify({
      telegram_id: 123456789,
      account_id: 'demo_account',
      call_url: `https://demo.example.com/calls/call_${i + 1}.mp3`,
      result: callReport,
      report_status: status,
      call_report: callReport,
      transcript: status === 'done' ? generateRealisticTranscript(i, clientName) : null,
    }),
  };
});

// Мок шаблоны отчётов для демо-режима (создание отчёта по шаблону)
export const mockReportTemplates = [
  { id: 1, name: 'Анализ звонков менеджеров' },
  { id: 2, name: 'Отчёт по качеству обслуживания' },
  { id: 3, name: 'Еженедельный отчёт по продажам' },
  { id: 4, name: 'Обращения в поддержку' },
  { id: 5, name: 'Конверсия из звонка в сделку' },
];

// Мок виды таблиц
export const mockViews: ViewBatch[] = [
  {
    id: 1,
    name: 'Основной вид',
    report_id: 1,
    user_id: 1,
    user_name: 'Демо Пользователь',
  },
  {
    id: 2,
    name: 'Вид с фильтрами',
    report_id: 1,
    user_id: 1,
    user_name: 'Демо Пользователь',
  },
  {
    id: 3,
    name: 'Вид по продажам',
    report_id: 1,
    user_id: 1,
    user_name: 'Демо Пользователь',
  },
];

// Мок дашборды (формат API: id, created, company_id, name, created_by_id)
export const mockDashboards: DashboardApi[] = [
  {
    id: 1,
    created: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    company_id: 1,
    name: 'Дашборд продаж',
    created_by_id: 1,
  },
  {
    id: 2,
    created: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    company_id: 1,
    name: 'Дашборд поддержки',
    created_by_id: 1,
  },
  {
    id: 3,
    created: new Date().toISOString(),
    company_id: 1,
    name: 'Дашборд по входящим',
    created_by_id: null,
  },
];

// Мок виджеты дашбордов (формат API: id, dashboard_id, widget_type, widget_ref_id, config, x, y, w, h)
// mode_question_id из mockModeQuestions (1 — multiple_choice, 2 — percent, 3 — multiple_choice)
export const mockDashboardWidgets: DashboardWidgetApi[] = [
  {
    id: 101,
    dashboard_id: 1,
    widget_type: 'number',
    widget_ref_id: null,
    config: {
      title: 'Количество оценок качества',
      mode_question_id: 1,
      data_type: 'multiple_choice',
      metric_operation: 'count',
      metric_condition: null,
    },
    x: 0,
    y: 0,
    w: 6,
    h: 4,
  },
  {
    id: 102,
    dashboard_id: 1,
    widget_type: 'number',
    widget_ref_id: null,
    config: {
      title: 'Процент успешных',
      mode_question_id: 1,
      data_type: 'multiple_choice',
      metric_operation: 'percentage_of_total',
      metric_condition: '["Да"]',
    },
    x: 6,
    y: 0,
    w: 6,
    h: 4,
  },
  {
    id: 103,
    dashboard_id: 1,
    widget_type: 'chart',
    widget_ref_id: 1,
    config: null,
    x: 12,
    y: 0,
    w: 12,
    h: 6,
  },
  {
    id: 201,
    dashboard_id: 2,
    widget_type: 'number',
    widget_ref_id: null,
    config: {
      title: 'Оценки клиентов',
      mode_question_id: 3,
      data_type: 'multiple_choice',
      metric_operation: 'count',
      metric_condition: null,
    },
    x: 0,
    y: 0,
    w: 8,
    h: 4,
  },
];

// --- Charts (графики) для демо ---

/** Точка данных графика (date, value, tasks_count, task_ids) */
export interface ChartDataPoint {
  date: string;
  value: number;
  tasks_count: number;
  task_ids: number[];
}

/** Генерирует точки данных для графика на диапазон дат (несколько дней или по часам за 1 день) */
export function generateChartDataPoints(
  fromDate: string,
  toDate: string,
  dataType: string,
  metricOperation: string
): ChartDataPoint[] {
  const from = new Date(fromDate);
  const to = new Date(toDate);
  const points: ChartDataPoint[] = [];
  const oneDayMs = 24 * 60 * 60 * 1000;
  const diffDays = Math.round((to.getTime() - from.getTime()) / oneDayMs) + 1;

  if (diffDays <= 1) {
    // Группировка по часам (0-23)
    for (let h = 0; h < 24; h++) {
      const tasksCount = 5 + Math.floor(Math.random() * 20);
      let value: number;
      if (dataType === 'integer') {
        value = metricOperation === 'average' ? 40 + Math.random() * 20 : 10 + Math.floor(Math.random() * 25);
      } else if (dataType === 'percent') {
        value = 0.65 + Math.random() * 0.2;
      } else {
        value = metricOperation === 'percentage_of_total' ? 0.5 + Math.random() * 0.4 : 10 + Math.floor(Math.random() * 20);
      }
      const taskIds = Array.from({ length: Math.min(tasksCount, 15) }, (_, i) => 1 + (h * 5 + i) % 100);
      points.push({ date: String(h), value, tasks_count: tasksCount, task_ids: taskIds });
    }
  } else {
    // Группировка по дням (несколько дней)
    for (let d = 0; d < Math.min(diffDays, 31); d++) {
      const dte = new Date(from.getTime() + d * oneDayMs);
      const dateStr = dte.toISOString().slice(0, 10);
      const tasksCount = 5 + Math.floor(Math.random() * 20);
      let value: number;
      if (dataType === 'integer') {
        value = metricOperation === 'average' ? 40 + Math.random() * 20 : 10 + Math.floor(Math.random() * 25);
      } else if (dataType === 'percent') {
        value = 0.65 + Math.random() * 0.2;
      } else {
        value = metricOperation === 'percentage_of_total' ? 0.5 + Math.random() * 0.4 : 10 + Math.floor(Math.random() * 20);
      }
      const taskIds = Array.from({ length: Math.min(tasksCount, 15) }, (_, i) => 1 + (d * 7 + i) % 100);
      points.push({ date: dateStr, value, tasks_count: tasksCount, task_ids: taskIds });
    }
  }
  return points;
}

// Мок графиков (формат ChartApiResponse)
export const mockCharts: ChartApiResponse[] = [
  {
    id: 1,
    created: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    report_id: 1,
    name: 'Конверсия по дням',
    order: 1,
  },
  {
    id: 2,
    created: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    report_id: 1,
    name: 'Качество и процент успеха',
    order: 2,
  },
  {
    id: 3,
    created: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    report_id: 2,
    name: 'Оценки по поддержке',
    order: 1,
  },
];

// Мок параметров графиков (ParameterApiResponse), привязаны к mockCharts и mockModeQuestions
export const mockChartParameters: ParameterApiResponse[] = [
  {
    id: 101,
    chart_id: 1,
    mode_question_id: 1,
    color: '#FF5733',
    data_type: 'multiple_choice',
    metric_operation: 'percentage_of_total',
    metric_condition: '["Да"]',
    is_hidden: false,
  },
  {
    id: 102,
    chart_id: 1,
    mode_question_id: 2,
    color: '#33C3FF',
    data_type: 'percent',
    metric_operation: 'average',
    metric_condition: null,
    is_hidden: false,
  },
  {
    id: 201,
    chart_id: 2,
    mode_question_id: 1,
    color: '#4CAF50',
    data_type: 'multiple_choice',
    metric_operation: 'count',
    metric_condition: null,
    is_hidden: false,
  },
  {
    id: 202,
    chart_id: 2,
    mode_question_id: 3,
    color: '#FFB74D',
    data_type: 'multiple_choice',
    metric_operation: 'percentage_of_total',
    metric_condition: '["Отлично", "Хорошо"]',
    is_hidden: false,
  },
  {
    id: 301,
    chart_id: 3,
    mode_question_id: 3,
    color: '#9C27B0',
    data_type: 'multiple_choice',
    metric_operation: 'count',
    metric_condition: null,
    is_hidden: false,
  },
];

// Мок фильтров графиков (FilterApiResponse)
export const mockChartFilters: FilterApiResponse[] = [
  {
    id: 1001,
    chart_id: 1,
    mode_question_id: 1,
    operation: 'contains_one_of',
    value: '["Да", "Частично"]',
  },
  {
    id: 1002,
    chart_id: 2,
    mode_question_id: 2,
    operation: 'greater_or_equal',
    value: '50',
  },
];

// Мок саммаризации (формат API: summary_text в Markdown, created_at, tasks_count)
const nowIso = new Date().toISOString();
const weekAgoIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
const twoWeeksAgoIso = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
const monthAgoIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

export const mockSummarizations = [
  {
    id: '1',
    name: 'Саммаризация за неделю',
    created_at: nowIso,
    period_start: weekAgoIso,
    period_end: nowIso,
    summary_text: `Анализируя транскрипты ваших звонков, можно выделить следующие основные категории:\n\n## **Основные типы звонков:**\n\n### 1. **Тестовые и технические звонки** (около 40%)\n- Проверка работы системы записи и интеграций\n- Тестирование качества связи (\"Раз, два, три\", \"Алло, алло\")\n- Проверка работы с платформами (Bitrix, АС-23)\n\n### 2. **Продажи услуг продвижения сайтов** (около 35%)\n- **SEO и продвижение в поисковиках** (Яндекс)\n- **SMM продвижение** (ВКонтакте, социальные сети)\n- **Обсуждение бюджетов**: от 100 до 300 тысяч рублей в месяц\n- **Типы сайтов клиентов**: интернет-магазины, сайты речевой аналитики\n\n### 3. **Работа с коммерческими предложениями** (около 20%)\n- Уточнение контактных данных для отправки КП\n- Согласование сроков отправки предложений\n- Отправка через email, Telegram\n\n### 4. **Работа с документооборотом** (около 5%)\n- Вопросы по сертификатам\n- Переписка с клиентами (компания Dance Sony)\n- Уточнение email-адресов\n\n## **Ключевые особенности:**\n- Большинство звонков короткие и конкретные\n- Клиенты часто уже знакомы с услугами компании\n- Активно используются мессенджеры для отправки документов\n- Есть повторные обращения клиентов\n\n**Вывод**: Основной фокус звонков — продажа digital-услуг (SEO/SMM) с бюджетами от 100+ тысяч рублей и последующая работа с документооборотом.,
`,
    user_prompt: 'Создай саммаризацию по ключевым метрикам',
    prompt: 'Создай саммаризацию по ключевым метрикам',
    filters: [] as Array<{ mode_question_id: number; operation: string; value: string }>,
    status: 'completed' as const,
    error_message: null as string | null,
    tasks_count: 10,
    report_id: 1,
    report_name: 'Отчет по продажам',
    integration: { id: 1, service_name: 'bitrix24' },
    mode_question_ids: [1, 2, 3],
  },
  {
    id: '2',
    name: 'Анализ качества за две недели',
    created_at: nowIso,
    period_start: twoWeeksAgoIso,
    period_end: nowIso,
    summary_text: `# Анализ полученных звонков\n\nЯ получил на анализ **5 звонков**.\n\n## Известные данные по каждому звонку:\n\n### 📊 Структура данных:\n\n**1. Длительность звонков (в секундах):**\n- Звонок 1: 52 сек\n- Звонок 2: 14 сек\n- Звонок 3: 84 сек\n- Звонок 4: 6 сек\n- Звонок 5: 6 сек\n\n**2. Результаты разговоров:**\n\n| № | Длительность | Тип звонка | Описание |\n|---|--------------|------------|----------|\n| 1 | 52 сек | 🟢 Продажный | Квалификация клиента с бюджетом 100 тыс. руб. на SEO-продвижение в Яндексе, договоренность об отправке КП в Telegram |\n| 2 | 14 сек | 🟡 Сервисный | Уточнение сроков отправки КП (подтверждено - в течение 10 минут) |\n| 3 | 84 сек | 🟡 Сервисный | Запрос о статусе сертификата, обещание повторной отправки через Наталью |\n| 4 | 6 сек | ⚪ Тестовый | Технический тестовый звонок |\n| 5 | 6 сек | ⚪ Тестовый | Технический тестовый звонок |\n\n### 📈 Краткая статистика:\n- **Реальных клиентских звонков:** 3 из 5 (60%)\n- **Тестовых звонков:** 2 из 5 (40%)\n- **Средняя длительность реальных звонков:** 50 сек\n- **Общая длительность всех звонков:** 162 сек (2 мин 42 сек)
`,
    user_prompt: 'Оцени качество и выдели типичные возражения',
    prompt: 'Оцени качество и выдели типичные возражения',
    filters: [] as Array<{ mode_question_id: number; operation: string; value: string }>,
    status: 'completed' as const,
    error_message: null as string | null,
    tasks_count: 24,
    report_id: 1,
    report_name: 'Отчет по продажам',
    integration: { id: 1, service_name: 'bitrix24' },
    mode_question_ids: [1, 3],
  },
  {
    id: '3',
    name: 'Итоги месяца по поддержке',
    created_at: nowIso,
    period_start: monthAgoIso,
    period_end: nowIso,
    summary_text: `## Месячный отчёт

### Объём
- Всего обращений: **45**
- Среднее время решения: 2–3 дня

### Основные запросы
- Технические вопросы
- Статус заказов
- Возвраты и обмены`,
    user_prompt: 'Сводка по обращению в поддержку',
    prompt: 'Сводка по обращению в поддержку',
    filters: [] as Array<{ mode_question_id: number; operation: string; value: string }>,
    status: 'completed' as const,
    error_message: null as string | null,
    tasks_count: 45,
    report_id: 2,
    report_name: 'Отчет по поддержке',
    integration: { id: 2, service_name: 'amocrm' },
    mode_question_ids: [2, 4],
  },
  {
    id: '4',
    name: 'Ежедневная сводка',
    created_at: nowIso,
    period_start: nowIso,
    period_end: nowIso,
    summary_text: `За день обработано **5 звонков**. Без критичных инцидентов.`,
    user_prompt: 'Краткая сводка за день',
    prompt: 'Краткая сводка за день',
    filters: [] as Array<{ mode_question_id: number; operation: string; value: string }>,
    status: 'completed' as const,
    error_message: null as string | null,
    tasks_count: 5,
    report_id: 1,
    report_name: 'Отчет по продажам',
    integration: { id: 1, service_name: 'bitrix24' },
    mode_question_ids: [1],
  },
];

// Мок вопросы (mode_answers) - расширенные с разными типами
// Некоторые с полным редактированием AI (is_active: true, question_text, context)
// Некоторые без (is_active: false или без question_text)
export const mockModeAnswers = [
  // С полным редактированием AI
  { 
    id: 1, 
    short_name: 'Качество работы',
    question_text: 'Оцени качество работы менеджера с клиентом',
    context: 'Проанализируй звонок и определи качество работы',
  },
  { 
    id: 2, 
    short_name: 'Процент успеха',
    question_text: 'Какой процент успеха в этом звонке?',
    context: 'Определи вероятность успешного завершения сделки',
  },
  { 
    id: 3, 
    short_name: 'Оценка клиента',
    question_text: 'Какую оценку дал клиент?',
    context: 'Определи оценку клиента по шкале от 1 до 5',
  },
  { 
    id: 4, 
    short_name: 'Имя клиента',
    question_text: 'Какое имя клиента упоминалось в звонке?',
    context: 'Извлеки имя клиента из транскрипта',
  },
  { 
    id: 5, 
    short_name: 'Количество упоминаний',
    question_text: 'Сколько раз упоминалась цена?',
    context: 'Подсчитай количество упоминаний цены',
  },
  { 
    id: 6, 
    short_name: 'Рейтинг звонка',
    question_text: 'Какой рейтинг у этого звонка?',
    context: 'Оцени звонок по шкале от 1 до 5',
  },
  { 
    id: 7, 
    short_name: 'Список вопросов',
    question_text: 'Какие вопросы задавал клиент?',
    context: 'Составь нумерованный список вопросов клиента',
  },
  { 
    id: 8, 
    short_name: 'Ключевые моменты',
    question_text: 'Какие ключевые моменты были обсуждены?',
    context: 'Составь маркированный список ключевых моментов',
  },
  // Без полного редактирования (только short_name)
  { 
    id: 9, 
    short_name: 'Приоритет',
  },
  { 
    id: 10, 
    short_name: 'Уровень удовлетворенности',
  },
];

// Мок вопросы для batch (QuestionBatch) - расширенные с разными типами
export const mockModeQuestions: QuestionBatch[] = [
  // С полным редактированием AI (calc_type: 'ai', is_active: true, formula содержит question_text)
  {
    id: 1,
    short_name: 'Качество работы',
    answer_type: 'multiple_choice',
    data: JSON.stringify({
      frontend: {
        css: {
          width: 150,
          fixed: false,
          filled: false,
          inversion: false,
        },
        display_format: 'answer_variant',
      },
    }),
    answer_format: 'answer_variant',
    answer_options: JSON.stringify(['Да', 'Нет', 'Частично']),
    variant_colors: JSON.stringify({ 'Да': '#66BB6A', 'Нет': '#E57373', 'Частично': '#FFB74D' }),
    column_index: 1,
    calc_type: 'ai',
    formula: 'Оцени качество работы менеджера с клиентом',
    is_active: true,
    report_id: 1,
  },
  {
    id: 2,
    short_name: 'Процент успеха',
    answer_type: 'percent',
    data: JSON.stringify({
      frontend: {
        css: {
          width: 120,
          fixed: false,
          filled: true,
          inversion: false,
        },
        display_format: 'percentage',
      },
    }),
    answer_format: 'percentage',
    answer_options: null,
    variant_colors: null,
    column_index: 2,
    calc_type: 'ai',
    formula: 'Какой процент успеха в этом звонке?',
    is_active: true,
    report_id: 1,
  },
  {
    id: 3,
    short_name: 'Оценка клиента',
    answer_type: 'multiple_choice',
    data: JSON.stringify({
      frontend: {
        css: {
          width: 240,
          fixed: false,
          filled: false,
          inversion: false,
        },
        display_format: 'answer_variant',
      },
    }),
    answer_format: 'answer_variant',
    answer_options: JSON.stringify(['Отлично', 'Хорошо', 'Удовлетворительно', 'Плохо']),
    variant_colors: JSON.stringify({ 'Отлично': '#66BB6A', 'Хорошо': '#81C784', 'Удовлетворительно': '#FFB74D', 'Плохо': '#E57373' }),
    column_index: 3,
    calc_type: 'ai',
    formula: 'Какую оценку дал клиент?',
    is_active: true,
    report_id: 1,
  },
  {
    id: 4,
    short_name: 'Имя клиента',
    answer_type: 'string',
    data: JSON.stringify({
      frontend: {
        css: {
          width: 150,
          fixed: false,
          filled: false,
          inversion: false,
        },
        display_format: 'text',
      },
    }),
    answer_format: 'text',
    answer_options: null,
    variant_colors: null,
    column_index: 4,
    calc_type: 'ai',
    formula: 'Какое имя клиента упоминалось в звонке?',
    is_active: true,
    report_id: 1,
  },
  {
    id: 5,
    short_name: 'Количество упоминаний',
    answer_type: 'integer',
    data: JSON.stringify({
      frontend: {
        css: {
          width: 130,
          fixed: false,
          filled: true,
          inversion: false,
        },
        display_format: 'number',
      },
    }),
    answer_format: 'number',
    answer_options: null,
    variant_colors: null,
    column_index: 5,
    calc_type: 'ai',
    formula: 'Сколько раз упоминалась цена?',
    is_active: true,
    report_id: 1,
  },
  {
    id: 6,
    short_name: 'Рейтинг звонка',
    answer_type: 'multiple_choice',
    data: JSON.stringify({
      frontend: {
        css: {
          width: 120,
          fixed: false,
          filled: false,
          inversion: false,
        },
        display_format: 'rating',
      },
    }),
    answer_format: 'rating',
    answer_options: JSON.stringify(['5', '4', '3', '2', '1']),
    variant_colors: null,
    column_index: 6,
    calc_type: 'ai',
    formula: 'Какой рейтинг у этого звонка?',
    is_active: true,
    report_id: 1,
  },
  {
    id: 7,
    short_name: 'Список вопросов',
    answer_type: 'list_of_values',
    data: JSON.stringify({
      frontend: {
        css: {
          width: 260,
          fixed: false,
          filled: false,
          inversion: false,
        },
        display_format: 'numbered_list',
      },
    }),
    answer_format: 'numbered_list',
    answer_options: null,
    variant_colors: null,
    column_index: 7,
    calc_type: 'ai',
    formula: 'Какие вопросы задавал клиент?',
    is_active: true,
    report_id: 1,
  },
  {
    id: 8,
    short_name: 'Ключевые моменты',
    answer_type: 'list_of_values',
    data: JSON.stringify({
      frontend: {
        css: {
          width: 200,
          fixed: false,
          filled: false,
          inversion: false,
        },
        display_format: 'unordered_list',
      },
    }),
    answer_format: 'unordered_list',
    answer_options: null,
    variant_colors: null,
    column_index: 8,
    calc_type: 'ai',
    formula: 'Какие ключевые моменты были обсуждены?',
    is_active: true,
    report_id: 1,
  },
  // Без полного редактирования (calc_type: 'crm' или is_active: false)
  {
    id: 9,
    short_name: 'Приоритет',
    answer_type: 'multiple_choice',
    data: JSON.stringify({
      frontend: {
        css: {
          width: 120,
          fixed: false,
          filled: false,
          inversion: false,
        },
        display_format: 'answer_variant',
      },
    }),
    answer_format: 'answer_variant',
    answer_options: JSON.stringify(['Высокий', 'Средний', 'Низкий']),
    variant_colors: JSON.stringify({ 'Высокий': '#EF5350', 'Средний': '#FFB74D', 'Низкий': '#66BB6A' }),
    column_index: 9,
    calc_type: 'crm',
    formula: null,
    is_active: false,
    report_id: 1,
  },
  {
    id: 10,
    short_name: 'Уровень удовлетворенности',
    answer_type: 'percent',
    data: JSON.stringify({
      frontend: {
        css: {
          width: 180,
          fixed: false,
          filled: true,
          inversion: false,
        },
        display_format: 'percentage',
      },
    }),
    answer_format: 'percentage',
    answer_options: null,
    variant_colors: null,
    column_index: 10,
    calc_type: 'custom',
    formula: null,
    is_active: false,
    report_id: 1,
  },
];

// Моковые данные для полей интеграций (CRM fields)
export const mockIntegrationFields: Record<string, Record<string, any[]>> = {
  // Bitrix24 поля
  '1': {
    'lead': [
      { ID: 'TITLE', id: 'TITLE', name: 'Название', value: 'TITLE', options: [] },
      { ID: 'NAME', id: 'NAME', name: 'Имя', value: 'NAME', options: [] },
      { ID: 'LAST_NAME', id: 'LAST_NAME', name: 'Фамилия', value: 'LAST_NAME', options: [] },
      { ID: 'PHONE', id: 'PHONE', name: 'Телефон', value: 'PHONE', options: [] },
      { ID: 'EMAIL', id: 'EMAIL', name: 'Email', value: 'EMAIL', options: [] },
      { ID: 'COMPANY_TITLE', id: 'COMPANY_TITLE', name: 'Название компании', value: 'COMPANY_TITLE', options: [] },
    ],
    'deal': [
      { ID: 'TITLE', id: 'TITLE', name: 'Название сделки', value: 'TITLE', options: [] },
      { ID: 'STAGE_ID', id: 'STAGE_ID', name: 'Стадия', value: 'STAGE_ID', options: [] },
      { ID: 'OPPORTUNITY', id: 'OPPORTUNITY', name: 'Сумма', value: 'OPPORTUNITY', options: [] },
    ],
    'contact': [
      { ID: 'NAME', id: 'NAME', name: 'Имя', value: 'NAME', options: [] },
      { ID: 'LAST_NAME', id: 'LAST_NAME', name: 'Фамилия', value: 'LAST_NAME', options: [] },
      { ID: 'PHONE', id: 'PHONE', name: 'Телефон', value: 'PHONE', options: [] },
    ],
  },
  // AmoCRM поля
  '2': {
    'leads': [
      { id: 123, name: 'Название лида', value: '123', options: [] },
      { id: 456, name: 'Бюджет', value: '456', options: [] },
      { id: 789, name: 'Статус', value: '789', options: [] },
    ],
    'contacts': [
      { id: 111, name: 'Имя', value: '111', options: [] },
      { id: 222, name: 'Телефон', value: '222', options: [] },
      { id: 333, name: 'Email', value: '333', options: [] },
    ],
    'companies': [
      { id: 444, name: 'Название компании', value: '444', options: [] },
      { id: 555, name: 'ИНН', value: '555', options: [] },
    ],
  },
};

// Моковые данные для воронок и статусов
export const mockPipelinesAndStatuses: Record<string, any> = {
  '1': { // Bitrix24
    pipelines: [
      {
        id: 1,
        name: 'Воронка продаж',
        statuses: [
          { id: 'NEW', name: 'Новая' },
          { id: 'PREPARATION', name: 'Подготовка' },
          { id: 'PREPAYMENT_INVOICE', name: 'Счет на предоплату' },
          { id: 'EXECUTING', name: 'В работе' },
          { id: 'FINAL_INVOICE', name: 'Счет' },
          { id: 'WON', name: 'Успешно' },
          { id: 'LOSE', name: 'Неуспешно' },
        ],
      },
      {
        id: 2,
        name: 'Воронка поддержки',
        statuses: [
          { id: 'NEW', name: 'Новая заявка' },
          { id: 'IN_PROGRESS', name: 'В работе' },
          { id: 'RESOLVED', name: 'Решена' },
          { id: 'CLOSED', name: 'Закрыта' },
        ],
      },
    ],
    pipelines_in: [],
    pipelines_not_in: [],
    statuses_in: [],
    statuses_not_in: [],
  },
  '2': { // AmoCRM
    pipelines: [
      {
        id: 1,
        name: 'Основная воронка',
        statuses: [
          { id: 142, name: 'Первичный контакт' },
          { id: 143, name: 'Переговоры' },
          { id: 144, name: 'Принятие решения' },
          { id: 145, name: 'Сделка заключена' },
          { id: 146, name: 'Отказ' },
        ],
      },
    ],
    pipelines_in: [],
    pipelines_not_in: [],
    statuses_in: [],
    statuses_not_in: [],
  },
};
