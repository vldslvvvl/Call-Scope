import { TabItem } from "../../components/ui/TabSelector";

// Типы режимов страницы
export type PageMode = "view" | "edit";

// Интерфейс для отчета
export interface ReportApiResponse {
  id: number;
  created: string;
  name: string;
  description: string;
  priority: number;
  integration_id: number;
  settings: string;
  filters: string;
  crm_data: string;
  context?: string;
  final_model?: string;
  active: boolean;
  sheet_id?: string | null;
}

// Интерфейс для результата анализа звонка
export interface CallAnalysisResult {
  id: number;
  call_report: Record<string, string>;
  transcript: string | null;
  timestamp: string;
  is_archived: boolean;
}

// Интерфейс для ответа от call_analyzes
export interface CallAnalyzesResponse {
  task_id: number;
}

// Интерфейс для ответа от tasks/{task_id}
export interface TaskStatusResponse {
  id: number;
  created: string;
  user_id: number;
  deal_id: number | null;
  report_id?: number; // в демо-режиме для привязки задачи к отчёту (mockReports ссылаются на mockIntegrations)
  step: string;
  status: "in_progress" | "done" | "error";
  error_details: string | null;
  is_archived: boolean;
  transcript_id: string | null;
  analyze_id: string | null;
  analyze_data: string | null;
  assembly_duration: number | null;
  initial_duration: number | null;
  duration_sec: number | null;
  file_url: string | null;
  data: string;
}

// Интерфейс для ответа от списка задач
export interface TasksListResponse {
  total_count: number;
  count: number;
  tasks: TaskStatusResponse[];
}

// Интерфейс для данных внутри поля data
export interface TaskDataContent {
  telegram_id: number;
  account_id: string;
  call_url: string;
  result: unknown;
  report_status: "in_progress" | "done" | "error";
  call_report?: Record<string, string>;
  transcript?: string;
}

// Массив табов для определения сделки
export const dealTabs: TabItem[] = [
  { id: "first", label: "Первая" },
  { id: "last", label: "Последняя" },
  { id: "specific", label: "Конкретный номер" },
];

// Массив табов для типа звонка
export const callTypeTabs: TabItem[] = [
  { id: "all", label: "Все" },
  { id: "out", label: "Исходящие" },
  { id: "in", label: "Входящие" },
];

// Сущности Битрикс
export const bitrixEntities = [
  { id: 1, name: "LEAD", checked: false },
  { id: 2, name: "DEAL", checked: false },
  { id: 3, name: "CONTACT", checked: false },
  { id: 4, name: "COMPANY", checked: false },
];

// ==================== REPORT SETTINGS ====================

// Интерфейс для настроек отчета (из report.settings JSON)
export interface ReportSettings {
  entity_deal_number?: string | number;
  consider_previous_call?: boolean;
  [key: string]: unknown;
}

// ==================== INTEGRATION & CRM DATA ====================

// Интерфейс для данных интеграции (ответ от /integrations/{id})
export interface IntegrationData {
  id: number;
  name: string;
  type: string;
  service_name: string;
  data?: string;
  created?: string;
  active?: boolean;
  config?: Record<string, unknown>;
  [key: string]: unknown;
}

// Интерфейс для пользователя интеграции (ответ от /integrations/{id}/users)
export interface IntegrationUser {
  id: number;
  name: string;
  email?: string;
  [key: string]: unknown;
}

// ==================== PARSED REPORT DATA ====================

// Интерфейс для распарсенных фильтров отчета (из report.filters JSON)
export interface ParsedReportFilters {
  responsible_users?: Array<{ id: number; name?: string } | number>;
  responsible_users_not_in?: Array<{ id: number; name?: string } | number>;
  only_first_call?: boolean;
  min_duration?: number;
  max_duration?: number;
  allowed_call_types?: string[];
  blacklist_phone_numbers?: string[];
  pipelines_in?: Array<number | string>;
  pipelines_not_in?: Array<number | string>;
  statuses_in?: Array<number | string>;
  statuses_not_in?: Array<number | string>;
  bitrix_entity_type?: string[];
  bitrix_entities_in?: string[];
  custom_fields?: CustomFieldRule[];
  write_note?: boolean;
  [key: string]: unknown;
}

// Интерфейс для распарсенных CRM данных отчета (из report.crm_data JSON)
export interface ParsedReportCrmData {
  user_fields?: CrmField[];
  crm_fields?: CrmField[];
  get_deal_timeout?: number;
  system_fields?: string[];
  [key: string]: unknown;
}

// Интерфейс для CRM поля
export interface CrmField {
  id: string | number;
  name: string;
  value?: string;
  type?: string;
  [key: string]: unknown;
}

// Интерфейс для правила кастомного поля (используется в фильтрах)
export interface CustomFieldRule {
  id: number;
  fieldId: number | string;
  operatorId: number;
  value: string;
  exportType?: string;
  description?: string;
}

// ==================== PIPELINES & STATUSES ====================

// Интерфейс для статуса воронки
export interface PipelineStatus {
  id: number | string;
  status_id?: number | string;
  name?: string;
  checked?: boolean;
  filterMode?: "include" | "exclude";
  pipeline_id?: number;
  pipeline_name?: string;
  [key: string]: unknown;
}

// Интерфейс для воронки с статусами
export interface PipelineWithStatuses {
  id: number | string;
  name?: string;
  checked?: boolean;
  filterMode?: "include" | "exclude";
  statuses?: PipelineStatus[];
  [key: string]: unknown;
}

// Интерфейс для контейнера воронок
export interface SelectedPipelinesData {
  pipelines: PipelineWithStatuses[];
}

// ==================== CRM QUESTIONS ====================

// Интерфейс для CRM вопроса (из ExportFieldsSection)
export interface CrmQuestionData {
  entity_type: string;
  crm_id: string;
  name: string;
  options: Array<{
    VALUE: string;
    ID?: string;
  }>;
}

// ==================== API RESPONSES ====================

// Интерфейс для ответа mode_answers (используется для получения названий вопросов)
export interface ModeAnswer {
  id: number | string;
  short_name: string;
  question?: string;
  type?: string;
  [key: string]: unknown;
}

// Интерфейс для настройки вида таблицы
export interface TableSettingsView {
  id: number;
  name: string;
  report_id: number;
  user_id?: number;
  settings?: string;
  created?: string;
  [key: string]: unknown;
}

// Интерфейс для ответа table_settings (ответ от /table_settings)
export interface TableSettingsResponse {
  items: TableSettingsView[];
  total_count: number;
}

// Интерфейс для данных анализа звонка (используется для polling)
export interface AnalysisResult {
  call_report: Record<string, string>;
  transcript: string | null;
  status_message: string | null;
}

// ==================== RESPONSIBLE USERS ====================

// Интерфейс для ответственного пользователя с фильтром
export interface ResponsibleUser {
  id: number;
  name: string;
  checked: boolean;
  filterMode?: "include" | "exclude";
  [key: string]: unknown;
}

// ==================== BITRIX ENTITY ====================

// Интерфейс для сущности Битрикс
export interface BitrixEntity {
  id: number;
  name: string;
  checked: boolean;
}

// ==================== CHECKBOXES STATE ====================

// Интерфейс для состояния чекбоксов фильтров
export interface FilterCheckboxes {
  entityLink: boolean;
  phoneNumber: boolean;
  callType: boolean;
  callCounter: boolean;
  pipeline: boolean;
  stage: boolean;
  writeNote: boolean;
}
