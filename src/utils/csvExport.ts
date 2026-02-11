import { ModeQuestion, ModeAnswer } from "../components/CallTable/types";

/**
 * Интерфейс для задачи (task)
 */
export interface Task {
  id: number;
  created: string;
  is_archived: boolean;
}

/**
 * Экранирует значение для безопасного использования в CSV
 * Оборачивает в кавычки если содержит запятые, переносы строк или кавычки
 */
export const escapeCsvValue = (value: string | null | undefined): string => {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  const stringValue = String(value);

  // Если значение содержит запятые, кавычки или переносы строк, оборачиваем в кавычки
  if (
    stringValue.includes(",") ||
    stringValue.includes('"') ||
    stringValue.includes("\n") ||
    stringValue.includes("\r")
  ) {
    // Экранируем кавычки удвоением
    const escaped = stringValue.replace(/"/g, '""');
    return `"${escaped}"`;
  }

  return stringValue;
};

/**
 * Форматирует значение ответа в зависимости от типа вопроса
 */
export const formatAnswerValue = (
  value: string | null | undefined,
  question: ModeQuestion
): string => {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  const stringValue = String(value);
  const answerFormat = question.answer_format;
  const answerType = question.answer_type;

  // Для multiple_choice - парсим JSON и выводим через точку с запятой
  if (answerType === "multiple_choice") {
    try {
      const parsed = JSON.parse(stringValue);
      if (Array.isArray(parsed)) {
        return parsed.join("; ");
      }
    } catch {
      // Если не JSON, возвращаем как есть
    }
  }

  // Для list_of_values - парсим JSON и выводим через точку с запятой
  if (
    answerFormat === "numbered_list" ||
    answerFormat === "unordered_list"
  ) {
    try {
      const parsed = JSON.parse(stringValue);
      if (Array.isArray(parsed)) {
        return parsed.join("; ");
      }
    } catch {
      // Если не JSON, возвращаем как есть
    }
  }

  // Для процентов - убираем HTML теги если есть
  if (answerFormat === "percentage") {
    const cleaned = stringValue.replace(/<[^>]*>/g, "").trim();
    return cleaned;
  }

  // Для остальных типов - убираем HTML теги
  const cleaned = stringValue.replace(/<[^>]*>/g, "").trim();
  return cleaned;
};

/**
 * Форматирует дату в читаемый формат
 */
export const formatDate = (dateString: string): string => {
  try {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${day}.${month}.${year} ${hours}:${minutes}`;
  } catch {
    return dateString;
  }
};

/**
 * Генерирует CSV контент из данных
 */
export const generateCsvContent = (
  modeQuestions: ModeQuestion[],
  tasks: Task[],
  modeAnswers: ModeAnswer[]
): string => {
  // Сортируем вопросы по column_index
  const sortedQuestions = [...modeQuestions].sort(
    (a, b) => a.column_index - b.column_index
  );

  // Формируем заголовки: ID задачи, затем все вопросы
  const headers = [
    "ID задачи",
    ...sortedQuestions.map((q) => q.short_name),
  ];

  // Создаем карту ответов: task_id -> { question_id -> answer_text }
  const answersMap = new Map<number, Map<number, string>>();
  for (const answer of modeAnswers) {
    if (!answersMap.has(answer.task_id)) {
      answersMap.set(answer.task_id, new Map());
    }
    answersMap.get(answer.task_id)!.set(answer.question_id, answer.answer_text);
  }

  // Формируем строки CSV
  const rows: string[] = [];

  // Добавляем заголовки
  rows.push(headers.map((h) => escapeCsvValue(h)).join(","));

  // Добавляем данные по каждой задаче
  for (const task of tasks) {
    const taskAnswers = answersMap.get(task.id) || new Map();

    const row = [
      String(task.id),
      ...sortedQuestions.map((question) => {
        const rawAnswer = taskAnswers.get(question.id);
        const formattedAnswer = formatAnswerValue(rawAnswer, question);
        return escapeCsvValue(formattedAnswer);
      }),
    ];

    rows.push(row.join(","));
  }

  return rows.join("\n");
};

/**
 * Создает Blob из CSV контента и возвращает URL для скачивания
 */
export const createCsvBlob = (csvContent: string): string => {
  // Добавляем BOM для корректного отображения кириллицы в Excel
  const BOM = "\uFEFF";
  const blob = new Blob([BOM + csvContent], {
    type: "text/csv;charset=utf-8;",
  });
  return URL.createObjectURL(blob);
};

/**
 * Скачивает CSV файл
 */
export const downloadCsvFile = (csvUrl: string, fileName: string): void => {
  const link = document.createElement("a");
  link.href = csvUrl;
  link.download = `${fileName}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

