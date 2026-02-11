import type { ModeQuestion, Parameter, ChartFilter } from "./CreateChartModal";

/**
 * Проверяет, является ли вопрос типом answer_variant (multiple choice)
 */
export const isAnswerVariant = (question: ModeQuestion | undefined): boolean => {
  if (!question) return false;
  return (
    question.answer_type === "answer_variant" ||
    question.answer_format === "answer_variant"
  );
};

/**
 * Получает тип ответа вопроса
 */
export const getQuestionAnswerType = (question: ModeQuestion | undefined): string => {
  if (!question) return "string";
  return question.answer_type || question.answer_format || "string";
};

/**
 * Проверяет, является ли вопрос числовым типом
 */
export const isNumberType = (question: ModeQuestion | undefined): boolean => {
  const answerType = getQuestionAnswerType(question);
  return (
    answerType === "number" ||
    answerType === "integer" ||
    answerType === "число" ||
    answerType === "percent" ||
    answerType === "percentage"
  );
};

/**
 * Проверяет, является ли вопрос типом даты
 */
export const isDateType = (question: ModeQuestion | undefined): boolean => {
  const answerType = getQuestionAnswerType(question);
  return answerType === "date";
};

/**
 * Проверяет, является ли вопрос типом списка
 */
export const isListType = (question: ModeQuestion | undefined): boolean => {
  const answerType = getQuestionAnswerType(question);
  return (
    answerType === "answer_variant" ||
    answerType === "rating" ||
    answerType === "numbered_list" ||
    answerType === "unordered_list" ||
    answerType === "multiple_choice"
  );
};

/**
 * Валидирует параметр графика
 */
export const validateParameter = (
  parameter: Parameter,
  question: ModeQuestion | undefined
): boolean => {
  if (!parameter.selectedQuestionId || !parameter.selectedColor) {
    return false;
  }

  const isAnswerVariantType = isAnswerVariant(question);

  if (isAnswerVariantType) {
    return (
      !!parameter.multipleChoiceOperation &&
      !!parameter.selectedOptions &&
      parameter.selectedOptions.length > 0
    );
  } else {
    return !!parameter.aggregationType;
  }
};

/**
 * Валидирует фильтр графика
 */
export const validateFilter = (filter: ChartFilter): boolean => {
  return !!(filter.selectedQuestionId && filter.value);
};

/**
 * Валидирует все параметры
 */
export const validateAllParameters = (
  parameters: Parameter[],
  questions: ModeQuestion[]
): boolean => {
  if (parameters.length === 0) return false;

  return parameters.every((param) => {
    const question = questions.find((q) => q.id === param.selectedQuestionId);
    return validateParameter(param, question);
  });
};

/**
 * Валидирует все фильтры
 */
export const validateAllFilters = (filters: ChartFilter[]): boolean => {
  // Фильтры опциональны, но если они есть, должны быть валидны
  if (filters.length === 0) return true;

  return filters.every((filter) => validateFilter(filter));
};

