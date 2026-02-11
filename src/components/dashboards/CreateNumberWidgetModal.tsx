import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { NumberWidgetConfigApi, MetricDataType, MetricOperation, DashboardWidgetApi } from '../../types/dashboard';
import { createDashboardWidget, updateNumberWidget } from '../../services/dashboardApiService';
import { getFromApi } from '../../services/apiClient';
import { logger } from '../../utils/logger';

interface ModeQuestion {
  id: number;
  question_text: string;
  short_name: string | null;
  answer_type: string;
  answer_format: string | null;
  answer_options: string[] | null;
}

interface Report {
  id: number;
  name: string;
}

interface CreateNumberWidgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onWidgetCreated: (widget: DashboardWidgetApi) => void;
  userReports: Report[];
  dashboardId: number;
  editingWidget?: DashboardWidgetApi;
}

// === MultiSelect компонент для выбора вариантов ===

interface MultiSelectDropdownProps {
  options: string[];
  selectedOptions: string[];
  onToggle: (option: string) => void;
  disabled?: boolean;
}

const MultiSelectDropdown: React.FC<MultiSelectDropdownProps> = ({
  options,
  selectedOptions,
  onToggle,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Закрытие дропдауна при клике вне его
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const isClickInsideButton = buttonRef.current?.contains(target);
      const isClickInsideDropdown = dropdownRef.current?.contains(target);

      if (!isClickInsideButton && !isClickInsideDropdown) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full h-[38px] px-[12px] border rounded-[8px] text-[14px] flex items-center justify-between ${
          disabled
            ? 'bg-[#F6F6F6] border-[#E5E7EB] text-[#C3C3C3] cursor-not-allowed'
            : 'bg-white border-[#E5E7EB] text-[#415170] cursor-pointer focus:outline-none focus:border-[#0177FB]'
        }`}
      >
        <span className="truncate">
          {selectedOptions.length === 0
            ? 'Выберите варианты'
            : selectedOptions.length === 1
            ? selectedOptions[0]
            : `Выбрано: ${selectedOptions.length}`}
        </span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 12 12"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}
        >
          <path
            d="M3 4.5L6 7.5L9 4.5"
            stroke={disabled ? '#C3C3C3' : '#0177FB'}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {isOpen && (
        <div
          ref={dropdownRef}
          className="absolute top-full left-0 right-0 mt-[4px] bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg z-50 max-h-[200px] overflow-y-auto"
        >
          {options.map((option) => (
            <label
              key={option}
              className="flex items-center gap-[8px] px-[12px] py-[8px] cursor-pointer hover:bg-[#F8FBFF]"
            >
              <input
                type="checkbox"
                checked={selectedOptions.includes(option)}
                onChange={() => onToggle(option)}
                className="w-[16px] h-[16px]"
              />
              <span className="text-[14px] text-[#415170]">{option}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
};

// === Основной компонент ===

/**
 * Модалка создания/редактирования виджета "Цифра"
 */
export const CreateNumberWidgetModal: React.FC<CreateNumberWidgetModalProps> = ({
  isOpen,
  onClose,
  onWidgetCreated,
  userReports,
  dashboardId,
  editingWidget,
}) => {
  // Основные поля формы
  const [title, setTitle] = useState('');
  const [selectedReportId, setSelectedReportId] = useState<number | null>(null);
  const [selectedQuestionId, setSelectedQuestionId] = useState<number | null>(null);
  const [metricOperation, setMetricOperation] = useState<MetricOperation>('average');
  const [selectedVariants, setSelectedVariants] = useState<string[]>([]);

  // Загрузка mode_questions
  const [modeQuestions, setModeQuestions] = useState<ModeQuestion[]>([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);

  // UI состояние
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Состояние дропдауна параметров
  const [isParameterDropdownOpen, setIsParameterDropdownOpen] = useState(false);
  const [parameterDropdownPosition, setParameterDropdownPosition] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const parameterButtonRef = useRef<HTMLButtonElement>(null);

  // Определяем data_type на основе выбранного вопроса
  const selectedQuestion = modeQuestions.find((q) => q.id === selectedQuestionId);
  const dataType: MetricDataType | null = selectedQuestion
    ? determineDataType(selectedQuestion)
    : null;

  // Доступные операции на основе data_type
  const availableOperations = dataType ? getAvailableOperations(dataType) : [];

  // Сброс формы при закрытии / Загрузка данных при редактировании
  useEffect(() => {
    if (!isOpen) {
      // Сброс формы при закрытии
      setTitle('');
      setSelectedReportId(null);
      setSelectedQuestionId(null);
      setMetricOperation('average');
      setSelectedVariants([]);
      setModeQuestions([]);
      setError(null);
    } else if (editingWidget?.config) {
      // Заполнение формы при редактировании
      const config = editingWidget.config as unknown as NumberWidgetConfigApi;
      setTitle(config.title);
      setSelectedQuestionId(config.mode_question_id);
      setMetricOperation(config.metric_operation);

      // Парсинг metric_condition: может быть JSON строка, массив, или объект { variants: [...] }
      if (config.metric_condition) {
        const mc = config.metric_condition;
        if (typeof mc === 'string') {
          try {
            const parsed = JSON.parse(mc);
            setSelectedVariants(Array.isArray(parsed) ? parsed : []);
          } catch {
            setSelectedVariants([]);
          }
        } else if (Array.isArray(mc)) {
          // API может вернуть массив напрямую
          setSelectedVariants(mc as unknown as string[]);
        } else {
          // Backward compatibility: старый формат { variants: [...] }
          const legacyCondition = mc as unknown as { variants?: string[] };
          setSelectedVariants(legacyCondition.variants || []);
        }
      } else {
        setSelectedVariants([]);
      }

      // Нужно найти отчет по mode_question_id
      const findReportForQuestion = async () => {
        try {
          setIsLoadingQuestions(true);

          // Ищем отчет, которому принадлежит этот mode_question
          for (const report of userReports) {
            const url = `/mode_questions?report_ids=${report.id}&limit=100&offset=0`;
            const response = await getFromApi<{ items: ModeQuestion[] }>(url);
            const found = response.items.find(q => q.id === config.mode_question_id);

            if (found) {
              setSelectedReportId(report.id);
              setModeQuestions(response.items);
              break;
            }
          }
        } catch (err) {
          logger.error('Ошибка загрузки данных для редактирования:', err);
          setError('Не удалось загрузить данные виджета');
        } finally {
          setIsLoadingQuestions(false);
        }
      };

      findReportForQuestion();
    }
  }, [isOpen, editingWidget, userReports]);

  // Загрузка mode_questions при выборе отчета
  useEffect(() => {
    if (selectedReportId) {
      loadModeQuestions(selectedReportId);
    } else {
      setModeQuestions([]);
      setSelectedQuestionId(null);
    }
  }, [selectedReportId]);

  // Сброс операции при смене вопроса
  useEffect(() => {
    if (selectedQuestion && dataType) {
      const ops = getAvailableOperations(dataType);
      if (ops.length > 0) {
        setMetricOperation(ops[0].operation);
      }
    }
  }, [selectedQuestionId]);

  // Фильтрация selectedVariants по доступным вариантам
  // (убираем варианты, которых больше нет в answer_options)
  useEffect(() => {
    if (selectedQuestion && dataType === 'multiple_choice') {
      const answerOptions = parseAnswerOptions(selectedQuestion.answer_options);
      setSelectedVariants(prev => {
        const filtered = prev.filter(v => answerOptions.includes(v));
        // Обновляем только если реально есть что фильтровать
        return filtered.length !== prev.length ? filtered : prev;
      });
    }
  }, [selectedQuestion, dataType]);

  const loadModeQuestions = async (reportId: number) => {
    try {
      setIsLoadingQuestions(true);
      const url = `/mode_questions?report_ids=${reportId}&limit=100&offset=0`;

      const response = await getFromApi<{ items: ModeQuestion[] }>(url);
      const questions = response.items || [];

      setModeQuestions(questions);
    } catch (err) {
      logger.error('Ошибка загрузки mode_questions:', err);
      setError('Не удалось загрузить параметры отчета');
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  // Управление дропдауном параметров
  const toggleParameterDropdown = useCallback(() => {
    if (!selectedReportId || modeQuestions.length === 0 || isLoadingQuestions) {
      return;
    }

    if (isParameterDropdownOpen) {
      setIsParameterDropdownOpen(false);
      setParameterDropdownPosition(null);
    } else {
      if (parameterButtonRef.current) {
        const rect = parameterButtonRef.current.getBoundingClientRect();
        const position = {
          top: rect.bottom,
          left: rect.left,
          width: rect.width,
        };
        setParameterDropdownPosition(position);
      }
      setIsParameterDropdownOpen(true);
    }
  }, [selectedReportId, modeQuestions.length, isLoadingQuestions, isParameterDropdownOpen]);

  const selectParameter = useCallback((questionId: number) => {
    setSelectedQuestionId(questionId);
    setIsParameterDropdownOpen(false);
    setParameterDropdownPosition(null);
  }, []);

  // Закрытие дропдауна при клике вне его
  useEffect(() => {
    if (!isParameterDropdownOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const isClickInsideButton = parameterButtonRef.current?.contains(target);
      const isClickInsideDropdown = document.querySelector('.parameter-dropdown-content')?.contains(target);

      if (!isClickInsideButton && !isClickInsideDropdown) {
        setIsParameterDropdownOpen(false);
        setParameterDropdownPosition(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isParameterDropdownOpen]);

  const handleSave = async () => {
    // Валидация
    if (!title.trim()) {
      setError('Введите название виджета');
      return;
    }
    if (!selectedQuestionId || !dataType) {
      setError('Выберите параметр');
      return;
    }
    if (dataType === 'multiple_choice' && selectedVariants.length === 0) {
      setError('Выберите хотя бы один вариант ответа');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      // ВАЖНО: metric_condition — это JSON строка массива вариантов '["Да", "Нет"]'
      const config: NumberWidgetConfigApi = {
        title: title.trim(),
        mode_question_id: selectedQuestionId,
        data_type: dataType,
        metric_operation: metricOperation,
        metric_condition:
          dataType === 'multiple_choice' && selectedVariants.length > 0
            ? JSON.stringify(selectedVariants)
            : null,
      };

      let widget: DashboardWidgetApi;

      if (editingWidget) {
        // Режим редактирования: PUT для обновления config
        widget = await updateNumberWidget(dashboardId, editingWidget.id, {
          title: config.title,
          mode_question_id: config.mode_question_id,
          data_type: config.data_type,
          metric_operation: config.metric_operation,
          metric_condition: config.metric_condition ?? null,
        });
      } else {
        // Режим создания: POST для нового виджета
        widget = await createDashboardWidget(dashboardId, {
          widget_type: 'number',
          config,
          x: 0,
          y: 0,
          w: 6,
          h: 4,
        });
      }

      onWidgetCreated(widget);
    } catch (err) {
      logger.error(`Ошибка ${editingWidget ? 'редактирования' : 'создания'} number widget:`, err);
      setError(`Не удалось ${editingWidget ? 'обновить' : 'создать'} виджет. Попробуйте еще раз.`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !isSaving) {
      onClose();
    }
  };

  const toggleVariant = (variant: string) => {
    setSelectedVariants((prev) =>
      prev.includes(variant) ? prev.filter((v) => v !== variant) : [...prev, variant]
    );
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-[12px] shadow-lg p-[32px] w-[560px] max-w-[90vw] max-h-[90vh] overflow-y-auto">
        <h2 className="font-['Montserrat'] text-[20px] font-semibold text-[#415170] mb-[24px]">
          {editingWidget ? 'Редактировать виджет "Цифра"' : 'Создать виджет "Цифра"'}
        </h2>

        {error && (
          <div className="bg-[#FFF0F0] border border-[#FF4B55] text-[#FF4B55] px-[16px] py-[12px] rounded-[8px] text-[14px] mb-[16px]">
            {error}
          </div>
        )}

        {/* Название */}
        <div className="mb-[16px]">
          <label className="block font-['Montserrat'] text-[14px] text-[#415170] mb-[8px]">
            Название виджета
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Например: Средний балл операторов"
            className="w-full px-[12px] py-[10px] border border-[#E5E7EB] rounded-[8px] text-[14px] focus:outline-none focus:border-[#0177FB]"
          />
        </div>

        {/* Отчет */}
        <div className="mb-[16px]">
          <label className="block font-['Montserrat'] text-[14px] text-[#415170] mb-[8px]">
            Отчет
          </label>
          <select
            value={selectedReportId ?? ''}
            onChange={(e) => setSelectedReportId(e.target.value ? Number(e.target.value) : null)}
            className="w-full px-[12px] py-[10px] border border-[#E5E7EB] rounded-[8px] text-[14px] focus:outline-none focus:border-[#0177FB]"
          >
            <option value="">Выберите отчет</option>
            {userReports.map((report) => (
              <option key={report.id} value={report.id}>
                {report.name}
              </option>
            ))}
          </select>
        </div>

        {/* Параметр */}
        <div className="mb-[16px]">
          <label className="block font-['Montserrat'] text-[14px] text-[#415170] mb-[8px]">
            Параметр
          </label>
          <div className="relative">
            <button
              ref={parameterButtonRef}
              type="button"
              disabled={!selectedReportId || isLoadingQuestions || modeQuestions.length === 0}
              onClick={toggleParameterDropdown}
              className={`w-full h-[38px] px-[12px] border text-[14px] font-regular flex items-center justify-between rounded-[8px] ${
                !selectedReportId || isLoadingQuestions || modeQuestions.length === 0
                  ? 'bg-[#F6F6F6] border-[#E5E7EB] text-[#C3C3C3] cursor-not-allowed'
                  : 'bg-[#EFF6FF] border-[#D9E7FF] text-[#415170] cursor-pointer focus:outline-none focus:border-[#0177FB]'
              }`}
            >
              <span className="truncate">
                {isLoadingQuestions
                  ? 'Загрузка...'
                  : !selectedReportId
                  ? 'Сначала выберите отчет'
                  : modeQuestions.length === 0
                  ? 'Нет доступных параметров'
                  : selectedQuestionId
                  ? modeQuestions.find((q) => q.id === selectedQuestionId)?.short_name ||
                    modeQuestions.find((q) => q.id === selectedQuestionId)?.question_text ||
                    'Выберите параметр'
                  : 'Выберите параметр'}
              </span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 12 12"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className={`transition-transform ${isParameterDropdownOpen ? 'rotate-180' : ''}`}
              >
                <path
                  d="M3 4.5L6 7.5L9 4.5"
                  stroke={
                    !selectedReportId || isLoadingQuestions || modeQuestions.length === 0
                      ? '#C3C3C3'
                      : '#0177FB'
                  }
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {isParameterDropdownOpen &&
              parameterDropdownPosition &&
              createPortal(
                <div
                  className="parameter-dropdown-content fixed bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg z-[9999] max-h-[200px] overflow-y-auto"
                  style={{
                    top: parameterDropdownPosition.top,
                    left: parameterDropdownPosition.left,
                    width: parameterDropdownPosition.width,
                  }}
                >
                  {modeQuestions.map((question) => {
                    const isSelected = selectedQuestionId === question.id;
                    return (
                      <div
                        key={question.id}
                        onClick={() => selectParameter(question.id)}
                        className={`px-[12px] py-[10px] cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#0177FB] text-white'
                            : 'text-[#415170] hover:bg-[#F8FBFF]'
                        } ${isSelected ? 'rounded-[6px] mx-[4px] my-[2px]' : ''}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[14px] font-medium truncate">
                            {question.short_name || question.question_text}
                          </span>
                          {isSelected && (
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 16 16"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                d="M13 4L6 11L3 8"
                                stroke="white"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>,
                document.body
              )}
          </div>
        </div>

        {/* UI для answer_variant параметров (multiple_choice) */}
        {selectedQuestion && dataType === 'multiple_choice' && (() => {
          const answerOptions = parseAnswerOptions(selectedQuestion.answer_options);

          return (
            <>
              {/* Блок "Содержит" + выбор вариантов */}
              <div className="mb-[16px]">
                <label className="block font-['Montserrat'] text-[14px] text-[#415170] mb-[8px]">
                  Условие
                </label>
                <div className="flex items-end gap-[6px]">
                  {/* Статичный блок "Содержит" */}
                  <div className="flex-1">
                    <div className="w-full h-[38px] px-[12px] bg-[#eff6ff] border border-[#d9e7ff] text-[14px] font-medium text-[#415170] flex items-center rounded-[8px]">
                      <span>Содержит</span>
                    </div>
                  </div>

                  {/* MultiSelect дропдаун для выбора вариантов */}
                  <div className="flex-1">
                    <MultiSelectDropdown
                      options={answerOptions}
                      selectedOptions={selectedVariants}
                      onToggle={toggleVariant}
                      disabled={answerOptions.length === 0}
                    />
                  </div>
                </div>
              </div>

              {/* Радиокнопки для выбора метрики */}
              <div className="mb-[16px]">
                <label className="block font-['Montserrat'] text-[14px] text-[#415170] mb-[8px]">
                  Метрика
                </label>
                <div className="flex gap-[12px]">
                  <label className="flex items-center gap-[8px] cursor-pointer">
                    <input
                      type="radio"
                      value="percentage_of_total"
                      checked={metricOperation === 'percentage_of_total'}
                      onChange={(e) => setMetricOperation(e.target.value as MetricOperation)}
                      className="w-[16px] h-[16px]"
                    />
                    <span className="text-[14px] text-[#415170]">% от общего</span>
                  </label>

                  <label className="flex items-center gap-[8px] cursor-pointer">
                    <input
                      type="radio"
                      value="count"
                      checked={metricOperation === 'count'}
                      onChange={(e) => setMetricOperation(e.target.value as MetricOperation)}
                      className="w-[16px] h-[16px]"
                    />
                    <span className="text-[14px] text-[#415170]">Кол-во элементов</span>
                  </label>
                </div>
              </div>
            </>
          );
        })()}

        {/* UI для обычных параметров (integer, percent) */}
        {selectedQuestion && dataType !== 'multiple_choice' && (
          <div className="mb-[16px]">
            <label className="block font-['Montserrat'] text-[14px] text-[#415170] mb-[8px]">
              Тип агрегации
            </label>
            <select
              value={metricOperation}
              onChange={(e) => setMetricOperation(e.target.value as MetricOperation)}
              disabled={!dataType}
              className="w-full px-[12px] py-[10px] border border-[#E5E7EB] rounded-[8px] text-[14px] focus:outline-none focus:border-[#0177FB] disabled:bg-[#F6F6F6] disabled:text-[#C3C3C3]"
            >
              {availableOperations.map((op) => (
                <option key={op.operation} value={op.operation}>
                  {op.displayName}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Кнопки */}
        <div className="flex justify-end gap-[12px] mt-[24px]">
          <button
            onClick={onClose}
            disabled={isSaving}
            className="px-[16px] py-[10px] text-[14px] font-['Montserrat'] text-[#7F8899] hover:text-[#415170] transition-colors disabled:opacity-50"
          >
            Отмена
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving || !title.trim() || !selectedQuestionId}
            className="px-[16px] py-[10px] bg-[#0177FB] text-white text-[14px] font-['Montserrat'] rounded-[8px] hover:bg-[#0164D1] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? 'Создание...' : 'Создать'}
          </button>
        </div>
      </div>
    </div>
  );
};

// === Утилиты ===

/**
 * Определяет data_type на основе answer_type вопроса
 */
function determineDataType(question: ModeQuestion): MetricDataType {
  const answerType = question.answer_type?.toLowerCase();
  const answerFormat = question.answer_format?.toLowerCase();

  if (answerFormat === 'percentage' || answerType === 'percent') {
    return 'percent';
  }

  if (
    answerType === 'answer_variant' ||
    answerType === 'multiple_choice' ||
    answerType === 'rating'
  ) {
    return 'multiple_choice';
  }

  return 'integer';
}

/**
 * Возвращает доступные операции для типа данных
 */
function getAvailableOperations(
  dataType: MetricDataType
): { operation: MetricOperation; displayName: string }[] {
  switch (dataType) {
    case 'integer':
      return [
        { operation: 'average', displayName: 'Среднее' },
        { operation: 'sum', displayName: 'Сумма' },
        { operation: 'max', displayName: 'Максимум' },
        { operation: 'min', displayName: 'Минимум' },
        { operation: 'count', displayName: 'Количество' },
      ];

    case 'percent':
      return [
        { operation: 'average', displayName: 'Среднее' },
        { operation: 'max', displayName: 'Максимум' },
        { operation: 'min', displayName: 'Минимум' },
        { operation: 'count', displayName: 'Количество' },
      ];

    case 'multiple_choice':
      return [
        { operation: 'percentage_of_total', displayName: 'Процент от общего' },
        { operation: 'count', displayName: 'Количество' },
      ];

    default:
      return [{ operation: 'count', displayName: 'Количество' }];
  }
}

/**
 * Парсит answer_options в массив строк
 * Поддерживает:
 * - Массив строк: ["да", "нет"] → ["да", "нет"]
 * - JSON-строку: '["да", "нет"]' → ["да", "нет"]
 * - Строку с разделителем: "да,нет,возможно" → ["да", "нет", "возможно"]
 * - null/undefined → []
 */
function parseAnswerOptions(answerOptions: string[] | string | null | undefined): string[] {
  if (!answerOptions) {
    return [];
  }

  if (Array.isArray(answerOptions)) {
    return answerOptions;
  }

  if (typeof answerOptions === 'string') {
    // Пробуем распарсить как JSON массив
    if (answerOptions.trim().startsWith('[')) {
      try {
        const parsed = JSON.parse(answerOptions);
        if (Array.isArray(parsed)) {
          return parsed.map(String);
        }
      } catch (e) {
        // Если не JSON, пробуем другие способы
      }
    }

    // Парсим строку с разделителем (запятая, точка с запятой, вертикальная черта)
    return answerOptions
      .split(/[,;|]/)
      .map(s => s.trim())
      .filter(s => s.length > 0);
  }

  return [];
}
