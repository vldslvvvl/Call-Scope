export interface ReportFullResponse {
  report: ReportBatch;
  views: ViewBatch[];
  tasks: TasksBatch;
  questions: QuestionBatch[];
  column_displays: ColumnDisplayBatch[];
  filters: FilterBatch[];
}

export interface ReportBatch {
  id: number;
  name: string;
  description: string;
  active: boolean;
}

export interface ViewBatch {
  id: number;
  name: string;
  report_id: number;
  user_id: number;
  user_name: string | null;
}

export interface TasksBatch {
  total_count: number;
  count: number;
  offset: number;
  limit: number;
  items: TaskBatch[];
}

export interface TaskBatch {
  id: number;
  created: string; // ISO 8601
  status: 'done' | 'in_progress' | 'error';
  is_archived: boolean;
  analyze_data: string; // JSON string
  data: string; // JSON string
}

export interface QuestionBatch {
  id: number;
  short_name: string;
  answer_type: 'string' | 'integer' | 'percent' | 'date' | 'multiple_choice' | 'list_of_values';
  data: string; // JSON: {"frontend": {"css": {...}, "display_format": "..."}}
  answer_format: string | null;
  answer_options: string | null; // JSON array for MULTIPLE_CHOICE
  variant_colors: string | null; // JSON object {"Да": "#00FF00"}
  column_index: number;
  calc_type: string | null; // 'ai' | 'crm' | 'custom' | 'formula'
  formula: string | null; // question_text / formula for FORMULA calc_type
  is_active: boolean;
  report_id: number;
}

export interface ColumnDisplayBatch {
  id: number;
  mode_question_id: number;
  is_on: boolean;
}

export interface FilterBatch {
  id: number;
  mode_question_id: number;
  operation: string;
  value: string;
}

export interface ReportFullParams {
  table_settings_id?: number | null;
  limit?: number;
  offset?: number;
  status?: 'done' | 'in_progress' | 'error';
  is_archived?: boolean;
  source?: 'main' | 'dashboard' | null;
  // Chart mode: filter by Task.created (YYYY-MM-DD)
  created_from?: string;
  created_to?: string;
}

// Import and re-export TempFilter from canonical location
import type { TempFilter } from './filterPanel';
export type { TempFilter };

// POST request body for /full endpoint
export interface ReportFullRequestBody {
  temp_filters?: TempFilter[];
}
