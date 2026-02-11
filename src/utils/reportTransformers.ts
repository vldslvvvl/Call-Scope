import type { TaskBatch, QuestionBatch, ReportFullResponse, ColumnDisplayBatch } from '../types/report';
import type { ModeQuestion, TableRowData } from '../components/CallTable/types';
import { logger } from './logger';

export const buildQuestionMapping = (questions: QuestionBatch[]): Record<string, string> => {
  const mapping: Record<string, string> = {};
  questions.forEach((q) => {
    mapping[q.id.toString()] = q.short_name;
  });
  return mapping;
};

export const buildColumnVisibilitySettings = (
  columnDisplays: ColumnDisplayBatch[]
): Record<string, boolean> => {
  const settings: Record<string, boolean> = {};
  columnDisplays.forEach((display) => {
    const columnId = `col-question-${display.mode_question_id}`;
    settings[columnId] = display.is_on;
  });
  return settings;
};

export const transformTaskToAnalysisResult = (
  task: TaskBatch,
  questionMapping: Record<string, string>
): { id: number; call_report: Record<string, string>; transcript: string | null; timestamp: string; is_archived: boolean } | null => {
  try {
    if (task.status !== 'done') {
      return null;
    }

    let taskData: { call_report?: Record<string, string>; transcript?: string } | null = null;
    if (task.data) {
      try {
        taskData = JSON.parse(task.data);
      } catch (e) {
        logger.warn(`Failed to parse task.data for task ${task.id}`);
      }
    }

    let callReport: Record<string, string> = {};

    if (taskData?.call_report) {
      callReport = taskData.call_report;
    } else if (task.analyze_data) {
      try {
        let analyzeData = task.analyze_data;
        if (typeof analyzeData === 'string') {
          analyzeData = JSON.parse(analyzeData);
        }

        if (analyzeData && typeof analyzeData === 'object' && !Array.isArray(analyzeData)) {
          Object.entries(analyzeData as Record<string, unknown>).forEach(([questionId, answer]) => {
            const questionName = questionMapping[questionId] || `Вопрос ${questionId}`;
            callReport[questionName] = String(answer);
          });
        }
      } catch (e) {
        logger.warn(`Failed to parse analyze_data for task ${task.id}`);
      }
    }

    const transcript = taskData?.transcript || null;

    if (Object.keys(callReport).length === 0) {
      return null;
    }

    return {
      id: task.id,
      call_report: callReport,
      transcript: transcript,
      timestamp: new Date(task.created).toLocaleString('ru-RU'),
      is_archived: task.is_archived,
    };
  } catch (error) {
    logger.error(`Error transforming task ${task.id}:`, error);
    return null;
  }
};

export const transformBatchToAnalysisResults = (
  response: ReportFullResponse
): { id: number; call_report: Record<string, string>; transcript: string | null; timestamp: string; is_archived: boolean }[] => {
  const questionMapping = buildQuestionMapping(response.questions);

  const results: { id: number; call_report: Record<string, string>; transcript: string | null; timestamp: string; is_archived: boolean }[] = [];
  for (const task of response.tasks.items) {
    const result = transformTaskToAnalysisResult(task, questionMapping);
    if (result) {
      results.push(result);
    }
  }

  return results;
};

export const convertBatchQuestionsToModeQuestions = (
  questions: QuestionBatch[]
): ModeQuestion[] => {
  return questions.map((q, index) => ({
    id: q.id,
    report_id: q.report_id ?? 0,
    short_name: q.short_name,
    question_text: q.formula || '',
    context: '',
    answer_format: q.answer_format as ModeQuestion['answer_format'],
    answer_type: q.answer_type,
    answer_options: q.answer_options,
    column_index: q.column_index ?? index,
    variant_colors: q.variant_colors,
    is_active: q.is_active,
    created: '',
    updated_at: '',
    data: q.data,
    calc_type: q.calc_type,
    formula: q.formula,
  }));
};

/**
 * Собирает answers (question_id -> answer) из объекта call_report.
 * call_report может иметь ключи как question id (строка "1", "2"), так и short_name.
 */
function answersFromCallReport(
  callReport: Record<string, unknown>,
  shortNameToId: Record<string, number>
): Record<number, string> {
  const answers: Record<number, string> = {};
  Object.entries(callReport).forEach(([key, answer]) => {
    if (answer === null || answer === undefined) return;
    const qId = Number(key);
    if (!Number.isNaN(qId)) {
      answers[qId] = String(answer);
      return;
    }
    const idByShortName = shortNameToId[key];
    if (idByShortName !== undefined) {
      answers[idByShortName] = String(answer);
    }
  });
  return answers;
}

export const buildTableRowsFromBatchTasks = (
  tasks: TaskBatch[],
  analysisResults: { id: number; is_archived: boolean; timestamp: string }[],
  questions?: QuestionBatch[]
): TableRowData[] => {
  const taskDataMap = new Map<number, Record<number, string>>();
  const shortNameToId: Record<string, number> = questions?.length
    ? Object.fromEntries(questions.map((q) => [q.short_name, q.id]))
    : {};

  for (const task of tasks) {
    if (task.status !== 'done') {
      continue;
    }

    let answers: Record<number, string> = {};

    try {
      let analyzeData: unknown = task.analyze_data;
      const hasAnalyzeData =
        analyzeData &&
        analyzeData !== '{}' &&
        analyzeData !== 'null' &&
        analyzeData !== '' &&
        (typeof analyzeData !== 'string' || analyzeData.trim() !== '');

      if (hasAnalyzeData) {
        if (typeof analyzeData === 'string') {
          try {
            analyzeData = JSON.parse(analyzeData);
          } catch (parseError) {
            logger.warn(`Failed to parse analyze_data string for task ${task.id}:`, parseError);
          }
        }

        if (analyzeData && typeof analyzeData === 'object' && !Array.isArray(analyzeData)) {
          const parsedObj = analyzeData as Record<string, unknown>;
          Object.entries(parsedObj).forEach(([questionId, answer]) => {
            const qId = Number(questionId);
            if (!Number.isNaN(qId) && answer !== null && answer !== undefined) {
              answers[qId] = String(answer);
            }
          });
        }
      }

      // Fallback: как в transformTaskToAnalysisResult — данные могут быть в task.data (call_report)
      if (Object.keys(answers).length === 0 && task.data) {
        try {
          const taskData = JSON.parse(task.data) as { call_report?: Record<string, unknown> };
          if (taskData?.call_report && typeof taskData.call_report === 'object') {
            answers = answersFromCallReport(taskData.call_report, shortNameToId);
          }
        } catch {
          // ignore parse errors
        }
      }

      if (Object.keys(answers).length > 0) {
        taskDataMap.set(task.id, answers);
      }
    } catch (e) {
      logger.warn(`Failed to parse analyze_data for task ${task.id} in buildTableRowsFromBatchTasks:`, e);
    }
  }

  const tableRows = analysisResults.map((result) => {
    const answers = taskDataMap.get(result.id) || {};
    return {
      task_id: result.id,
      is_archived: result.is_archived,
      answers,
      timestamp: result.timestamp,
    };
  });

  return tableRows;
};

