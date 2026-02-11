export interface Report {
  id: number | string;
  name: string;
  description?: string;
  integration?: {
    id: number;
    service_name: string;
  };
  active?: boolean;
}

export interface Company {
  id: number;
  name: string;
  seconds_balance: number;
}

export interface SummarizationItem {
  id: string;
  name: string;
  count: number;
  date: string;
  period_start: string;
  period_end: string;
  text: string;
  prompt: string;
  filters: Array<{
    // Новый формат
    mode_question_id?: number;
    short_name?: string;
    operation?: string;
    // Старый формат (для обратной совместимости)
    column?: string;
    value: string;
  }>;
  status: "completed" | "in_progress" | "error";
  error_message: string | null;
  report_id: number;
  report_name?: string;
  integration?: {
    id: number;
    service_name: string;
  };
  mode_question_ids?: number[];
}

export interface CreateSummarizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  // Начальные значения для предзаполнения
  initialReport?: Report | null;
  initialStep?: 1 | 2 | 3 | 4 | 5;
  initialFilters?: Array<{
    mode_question_id: number;
    operation: string;
    value: string;
  }>;
  // ID колонки для автоматического выбора на шаге 4
  initialSelectedColumnId?: number | null;
}

export type CreationMode = "from_scratch" | "based_on";
