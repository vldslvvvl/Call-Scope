/**
 * Конфигурация лимитов для полей ввода
 * 
 * Централизованное хранение всех ограничений на количество символов
 */

export interface LimitsConfig {
  // Лимиты для ModeQuestion
  questionText: number;      // Максимальная длина question_text
  context: number;           // Максимальная длина context
  answerOption: number;      // Максимальная длина каждого элемента в answer_options
  maxQuestionsCount: number; // Максимальное количество вопросов
  reportContext: number;     // Максимальная длина контекста отчета
}

/**
 * Конфигурация лимитов символов
 */
export const limits: LimitsConfig = {
  questionText: 200,        // ModeQuestion.question_text - 200 символов
  context: 1500,            // ModeQuestion.context - 1500 символов
  answerOption: 500,        // ModeQuestion.answer_options - 500 символов на каждый вариант
  maxQuestionsCount: 20,    // Максимальное количество вопросов
  reportContext: 3000,      // Контекст отчета - 3000 символов
};

