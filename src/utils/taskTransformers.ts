/**
 * Task transformation utilities for ReportPage
 * Extracts duplicated logic for transforming tasks to analysis results
 */

// Интерфейс для результата анализа звонка
export interface CallAnalysisResult {
  id: number;
  call_report: Record<string, string>;
  transcript: string | null;
  timestamp: string;
  is_archived: boolean;
}

// Интерфейс для ответа от tasks/{task_id}
export interface TaskStatusResponse {
  id: number;
  created: string;
  user_id: number;
  deal_id: number | null;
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

// Интерфейс для данных внутри поля data
export interface TaskDataContent {
  telegram_id: number;
  account_id: string;
  call_url: string;
  result: any;
  report_status: "in_progress" | "done" | "error";
  call_report?: Record<string, string>;
  transcript?: string;
}

/**
 * Safely parse JSON string or return the value as-is if it's already parsed
 * @param data - String to parse or already parsed object
 * @param fallback - Fallback value if parsing fails
 * @returns Parsed object or fallback
 */
export function safeJsonParse<T>(data: string | T, fallback?: T): T {
  if (typeof data === "string") {
    try {
      return JSON.parse(data) as T;
    } catch (e) {
      return fallback as T;
    }
  }
  return data as T;
}

/**
 * Collect all unique question IDs from tasks' analyze_data
 * @param tasks - Array of task responses
 * @returns Array of unique question IDs
 */
export function collectQuestionIds(tasks: TaskStatusResponse[]): string[] {
  const allQuestionIds = new Set<string>();

  for (const task of tasks) {
    if (task.status === "done" && task.analyze_data) {
      try {
        const analyzeData = safeJsonParse(task.analyze_data);
        if (analyzeData && typeof analyzeData === "object" && !Array.isArray(analyzeData)) {
          Object.keys(analyzeData).forEach((id) => allQuestionIds.add(id));
        }
      } catch (e) {
        // Ignore parsing errors
      }
    }
  }

  return Array.from(allQuestionIds);
}

/**
 * Transform analyze_data to call_report format
 * @param analyzeData - Raw analyze data (string or object)
 * @param questionMapping - Mapping of question IDs to question names
 * @returns Call report object
 */
export function transformAnalyzeDataToCallReport(
  analyzeData: any,
  questionMapping: Record<string, string>
): Record<string, string> {
  const callReport: Record<string, string> = {};

  try {
    const parsedData = safeJsonParse(analyzeData);

    if (parsedData && typeof parsedData === "object" && !Array.isArray(parsedData)) {
      // Object format: { questionId: answer }
      Object.entries(parsedData).forEach(([questionId, answer]) => {
        const questionName = questionMapping[questionId] || `Вопрос ${questionId}`;
        callReport[questionName] = String(answer);
      });
    } else if (Array.isArray(parsedData)) {
      // Array format (legacy): [answer1, answer2, ...]
      parsedData.forEach((value, index) => {
        callReport[`Ответ ${index + 1}`] = value;
      });
    }
  } catch (e) {
    // Ignore parsing errors
  }

  return callReport;
}

/**
 * Transform tasks to analysis results
 * @param tasks - Array of task responses
 * @param questionMapping - Mapping of question IDs to question names
 * @returns Array of call analysis results
 */
export function transformTasksToAnalysisResults(
  tasks: TaskStatusResponse[],
  questionMapping: Record<string, string>
): CallAnalysisResult[] {
  const results: CallAnalysisResult[] = [];

  for (const task of tasks) {
    try {
      if (task.status !== "done") {
        continue;
      }

      // Parse task data
      let taskDataContent: TaskDataContent | null = null;
      if (task.data) {
        taskDataContent = safeJsonParse<TaskDataContent>(task.data);
      }

      // Extract call_report
      let callReport: Record<string, string> = {};

      if (taskDataContent?.call_report) {
        // Priority: call_report from data (legacy format)
        callReport = taskDataContent.call_report;
      } else if (task.analyze_data) {
        // New format: analyze_data contains object with question IDs
        callReport = transformAnalyzeDataToCallReport(task.analyze_data, questionMapping);
      }

      // Get transcript
      let transcript: string | null = null;
      if (taskDataContent?.transcript) {
        transcript = taskDataContent.transcript;
      }

      // Create analysis result only if there's call_report data
      if (Object.keys(callReport).length > 0) {
        const analysisResult: CallAnalysisResult = {
          id: task.id,
          call_report: callReport,
          transcript: transcript,
          timestamp: new Date(task.created).toLocaleString("ru-RU"),
          is_archived: task.is_archived,
        };

        results.push(analysisResult);
      }
    } catch (taskParseError) {
      // Ignore task parsing errors
    }
  }

  return results;
}
