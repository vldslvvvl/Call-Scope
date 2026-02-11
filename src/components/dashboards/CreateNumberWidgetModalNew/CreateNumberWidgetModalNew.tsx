import React, { useState, useEffect, useCallback } from 'react';
import {
  QuestionDropdown,
  AggregationDropdown,
  VariantSelector,
  FilterRow,
  ReportDropdown,
} from '../../CreateChartModalNew';
import { useFilterOperations } from '../../../hooks/useFilterOperations';
import {
  ModeQuestion,
  ChartFilter,
  getParameterDataType,
  getAggregationOptions,
  getDefaultAggregation,
  ParameterDataType,
  filterQuestionsForChart,
} from '../../CreateChartModalNew/types';
import { useModeQuestions } from '../../../hooks/useModeQuestions';
import {
  NumberWidgetConfigApi,
  MetricDataType,
  MetricOperation,
  DashboardWidgetApi,
} from '../../../types/dashboard';
import { createDashboardWidget, updateNumberWidget } from '../../../services/dashboardApiService';
import { getFromApi, postToApi, deleteFromApi } from '../../../services/apiClient';
import { logger } from '../../../utils/logger';
import { parseAnswerOptions } from '../../../utils/questionUtils';
import { parseMetricCondition, serializeMetricCondition } from '../../../utils/metricCondition';
import {
  FILTER_OPERATION_MAP,
  REVERSE_FILTER_OPERATION_MAP,
} from '../../../types/filters';
import {
  CreateNumberWidgetModalNewProps,
  NumberWidgetFilter,
  WidgetFilterApi,
} from './types';

/** Генератор уникальных ID для фильтров */
let filterIdCounter = 1;
const generateFilterId = () => filterIdCounter++;

/**
 * Модалка создания/редактирования виджета "Цифра" (новая версия)
 * Переиспользует компоненты из CreateChartModalNew
 * Стилизация идентична CreateChartModalNew
 */
const CreateNumberWidgetModalNew: React.FC<CreateNumberWidgetModalNewProps> = ({
  isOpen,
  onClose,
  dashboardId,
  userReports,
  editingWidget,
  onSuccess,
}) => {
  // === Основные поля формы ===
  const [title, setTitle] = useState('');
  const [selectedReportId, setSelectedReportId] = useState<number | null>(null);
  const [selectedQuestionId, setSelectedQuestionId] = useState<number | null>(null);
  const [aggregation, setAggregation] = useState<MetricOperation>('average');
  const [selectedVariants, setSelectedVariants] = useState<string[]>([]);
  const [filters, setFilters] = useState<NumberWidgetFilter[]>([]);

  // === Состояние UI ===
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFiltersExpanded, setIsFiltersExpanded] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [editReportName, setEditReportName] = useState<string | undefined>(undefined);

  // Сохраняем data_type из config при редактировании (до загрузки questions)
  const [editModeDataType, setEditModeDataType] = useState<ParameterDataType | null>(null);

  // Операции фильтров из API (через общий хук)
  const { filterOperations } = useFilterOperations();

  // Ref для отслеживания предыдущего вопроса (чтобы не сбрасывать варианты при первой загрузке в edit mode)
  const prevQuestionIdRef = React.useRef<number | null>(null);

  // === Загрузка вопросов ===
  const { questions: allQuestions, isLoading: isLoadingQuestions } = useModeQuestions({
    reportId: selectedReportId,
    enabled: !!selectedReportId,
  });

  // Отфильтрованные вопросы для виджета (только integer, percent, multiple_choice)
  const widgetQuestions = filterQuestionsForChart(allQuestions);

  // Выбранный вопрос и его data_type
  const selectedQuestion = widgetQuestions.find((q) => q.id === selectedQuestionId);
  // В режиме редактирования используем editModeDataType пока questions не загрузились
  const dataType: ParameterDataType | null = selectedQuestion
    ? getParameterDataType(selectedQuestion)
    : editModeDataType;

  // Опции агрегации для текущего типа данных
  const aggregationOptions = getAggregationOptions(dataType);

  // Варианты ответа для multiple_choice
  const answerOptions = selectedQuestion
    ? parseAnswerOptions(selectedQuestion.answer_options)
    : [];

  const isMultipleChoice = dataType === 'multiple_choice';

  // === Эффекты ===

  // Сброс формы при закрытии
  useEffect(() => {
    if (!isOpen) {
      setTitle('');
      setSelectedReportId(null);
      setSelectedQuestionId(null);
      setAggregation('average');
      setSelectedVariants([]);
      setFilters([]);
      setError(null);
      setIsFiltersExpanded(false);
      setIsInitializing(false);
      setHasAttemptedSubmit(false);
      setEditModeDataType(null);
      setEditReportName(undefined);
      prevQuestionIdRef.current = null;
    }
  }, [isOpen]);

  // Загрузка данных при редактировании
  useEffect(() => {
    if (!isOpen || !editingWidget?.config) return;

    const initializeEditMode = async () => {
      setIsInitializing(true);
      try {
        const config = editingWidget.config as NumberWidgetConfigApi;

        setTitle(config.title);
        setSelectedQuestionId(config.mode_question_id);
        setAggregation(config.metric_operation);
        // Сохраняем data_type из config для использования до загрузки questions
        setEditModeDataType(config.data_type as ParameterDataType);

        // Парсинг metric_condition через общую утилиту
        const parsedVariants = parseMetricCondition(config.metric_condition);
        setSelectedVariants(parsedVariants);

        // Раскрываем блок вариантов если есть варианты (или если data_type = multiple_choice)
        if (config.metric_condition || config.data_type === 'multiple_choice') {
          setIsFiltersExpanded(true);
        }

        // Получаем report_id напрямую из вопроса (один запрос вместо перебора всех отчётов)
        try {
          const question = await getFromApi<ModeQuestion>(`/mode_questions/${config.mode_question_id}`);
          if (question?.report_id) {
            setSelectedReportId(question.report_id);
            // Имя отчёта для отображения в disabled dropdown
            const reportFromList = userReports.find(r => r.id === question.report_id);
            if (reportFromList) {
              setEditReportName(reportFromList.name);
            } else {
              try {
                const reportData = await getFromApi<{ id: number; name: string }>(`/reports/${question.report_id}`);
                setEditReportName(reportData.name);
              } catch {
                // Report name is optional fallback, ignore errors
              }
            }
          }
        } catch (err) {
          logger.warn('Не удалось получить вопрос по ID:', err);
        }

        // Загрузка фильтров виджета
        try {
          const filtersResponse = await getFromApi<WidgetFilterApi[]>(
            `/dashboards/${dashboardId}/widgets/${editingWidget.id}/filters`
          );

          if (filtersResponse && filtersResponse.length > 0) {
            const loadedFilters: NumberWidgetFilter[] = filtersResponse.map((f) => ({
              id: generateFilterId(),
              apiId: f.id,
              questionId: f.mode_question_id,
              operator: REVERSE_FILTER_OPERATION_MAP[f.operation] || f.operation,
              value: f.value,
            }));
            setFilters(loadedFilters);
          }
        } catch (err) {
          logger.warn('Фильтры виджета не загружены:', err);
        }
      } catch (err) {
        logger.error('Ошибка инициализации режима редактирования:', err);
        setError('Не удалось загрузить данные виджета');
      } finally {
        setIsInitializing(false);
      }
    };

    initializeEditMode();
  }, [isOpen, editingWidget, userReports, dashboardId]);

  // Сброс aggregation и вариантов при СМЕНЕ вопроса (не при первой загрузке)
  useEffect(() => {
    if (selectedQuestion && dataType) {
      // Проверяем, был ли это реальный change (не первоначальная загрузка в edit mode)
      const isFirstLoad = prevQuestionIdRef.current === null && editingWidget;
      const isActualChange = prevQuestionIdRef.current !== null && prevQuestionIdRef.current !== selectedQuestionId;

      if (isActualChange) {
        // Пользователь сменил вопрос — сбрасываем
        const defaultAgg = getDefaultAggregation(dataType);
        setAggregation(defaultAgg as MetricOperation);
        setSelectedVariants([]);
      } else if (!isFirstLoad && !editingWidget) {
        // Режим создания — тоже сбрасываем при первом выборе вопроса
        const defaultAgg = getDefaultAggregation(dataType);
        setAggregation(defaultAgg as MetricOperation);
        setSelectedVariants([]);
      }

      // Раскрываем блок если multiple_choice
      if (dataType === 'multiple_choice') {
        setIsFiltersExpanded(true);
      }

      // Сохраняем текущий ID для следующего сравнения
      prevQuestionIdRef.current = selectedQuestionId;
    }
  }, [selectedQuestionId, dataType, selectedQuestion, editingWidget]);

  // === Обработчики ===

  const handleReportChange = useCallback((reportId: number | null) => {
    setSelectedReportId(reportId);
    setSelectedQuestionId(null);
    setSelectedVariants([]);
    setFilters([]);
  }, []);

  const handleQuestionChange = useCallback((questionId: number) => {
    setSelectedQuestionId(questionId);
  }, []);

  const handleAggregationChange = useCallback((value: string) => {
    setAggregation(value as MetricOperation);
  }, []);

  const handleVariantToggle = useCallback((variant: string) => {
    setSelectedVariants((prev) =>
      prev.includes(variant) ? prev.filter((v) => v !== variant) : [...prev, variant]
    );
  }, []);

  // === Фильтры ===

  const handleAddFilter = useCallback(() => {
    const newFilter: NumberWidgetFilter = {
      id: generateFilterId(),
      questionId: null,
      operator: 'contains',
      value: '',
    };
    setFilters((prev) => [...prev, newFilter]);
  }, []);

  const handleUpdateFilter = useCallback(
    (filterId: number, field: keyof ChartFilter, value: string | number | null) => {
      setFilters((prev) =>
        prev.map((f) => (f.id === filterId ? { ...f, [field]: value } : f))
      );
    },
    []
  );

  const handleRemoveFilter = useCallback((filterId: number) => {
    setFilters((prev) => prev.filter((f) => f.id !== filterId));
  }, []);

  // === Сохранение ===

  const handleSave = async () => {
    // Отмечаем попытку сохранения для показа валидации
    setHasAttemptedSubmit(true);

    // Валидация — ошибки показываются через красные обводки полей
    const hasValidationErrors =
      !title.trim() ||
      !selectedReportId ||
      !selectedQuestionId ||
      !dataType ||
      (dataType === 'multiple_choice' && selectedVariants.length === 0);

    if (hasValidationErrors) {
      // Автоматическая очистка ошибок через 1 секунду (как в модалке графика)
      setTimeout(() => {
        setHasAttemptedSubmit(false);
      }, 1000);
      return;
    }

    // Фильтруем валидные фильтры (с заполненным questionId и value)
    const validFilters = filters.filter((f) => f.questionId && f.value);

    try {
      setIsSaving(true);
      setError(null);

      // Формируем config
      // metric_condition сериализуется через общую утилиту
      const config: NumberWidgetConfigApi = {
        title: title.trim(),
        mode_question_id: selectedQuestionId,
        data_type: dataType as MetricDataType,
        metric_operation: aggregation,
        metric_condition:
          dataType === 'multiple_choice'
            ? serializeMetricCondition(selectedVariants)
            : null,
      };

      let widget: DashboardWidgetApi;

      if (editingWidget) {
        // Режим редактирования
        const updatePayload = {
          title: config.title,
          mode_question_id: config.mode_question_id,
          data_type: config.data_type,
          metric_operation: config.metric_operation,
          metric_condition: config.metric_condition ?? null,
        };

        widget = await updateNumberWidget(dashboardId, editingWidget.id, updatePayload);

        // Обновление фильтров: удаляем старые, создаём новые
        // Удаляем существующие фильтры
        for (const filter of filters) {
          if (filter.apiId) {
            try {
              await deleteFromApi(
                `/dashboards/${dashboardId}/widgets/${editingWidget.id}/filters/${filter.apiId}`
              );
            } catch (err) {
              logger.warn('Ошибка удаления фильтра:', err);
            }
          }
        }

        // Создаём новые фильтры
        for (const filter of validFilters) {
          const apiOperation = FILTER_OPERATION_MAP[filter.operator] || filter.operator;
          await postToApi(`/dashboards/${dashboardId}/widgets/${editingWidget.id}/filters`, {
            mode_question_id: filter.questionId,
            operation: apiOperation,
            value: filter.value,
          });
        }
      } else {
        // Режим создания
        widget = await createDashboardWidget(dashboardId, {
          widget_type: 'number',
          config,
          x: 0,
          y: 0,
          w: 6,
          h: 4,
        });

        // Создаём фильтры для нового виджета
        for (const filter of validFilters) {
          const apiOperation = FILTER_OPERATION_MAP[filter.operator] || filter.operator;
          await postToApi(`/dashboards/${dashboardId}/widgets/${widget.id}/filters`, {
            mode_question_id: filter.questionId,
            operation: apiOperation,
            value: filter.value,
          });
        }
      }

      onSuccess?.(widget);
    } catch (err) {
      logger.error(`Ошибка ${editingWidget ? 'редактирования' : 'создания'} виджета:`, err);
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

  // === Рендер ===

  if (!isOpen) return null;

  const isFormDisabled = isSaving || isInitializing;

  // Флаги валидации — показываются только после попытки сохранения
  const hasNameError = hasAttemptedSubmit && !title.trim();
  const hasReportError = hasAttemptedSubmit && !selectedReportId;
  const hasQuestionError = hasAttemptedSubmit && !selectedQuestionId;
  const hasVariantsError = hasAttemptedSubmit && isMultipleChoice && isFiltersExpanded && selectedVariants.length === 0;

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onClick={handleBackdropClick}
    >
      {/* Modal — идентично CreateChartModalNew */}
      <div className="bg-white rounded-[10px] shadow-2xl w-full max-w-[650px] max-h-[90vh] overflow-y-auto">
        {/* Header — идентично CreateChartModalNew */}
        <div className="sticky top-0 bg-white border-b border-[#EDEDED] px-[18px] py-[12px] z-10">
          <div className="flex items-center justify-between">
            <h2 className="font-['Montserrat'] font-semibold text-[16px] text-[#415170]">
              {editingWidget ? 'Редактировать виджет' : 'Новый виджет "Цифра"'}
            </h2>
            <button
              onClick={onClose}
              disabled={isFormDisabled}
              className="w-[26px] h-[26px] flex items-center justify-center hover:bg-[#F6F6F6] rounded-[6px] transition-colors disabled:opacity-50"
            >
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
                <path d="M15 5L5 15M5 5L15 15" stroke="#7F8899" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content — идентично CreateChartModalNew */}
        <div className="p-[18px] space-y-[14px]">
          {/* Ошибка API (не валидации) */}
          {error && (
            <div className="bg-[#FFF0F0] border border-[#FF4B55] text-[#FF4B55] px-[12px] py-[8px] rounded-[6px] text-[12px] font-['Montserrat']">
              {error}
            </div>
          )}

          {/* Инициализация */}
          {isInitializing && (
            <div className="text-center py-[12px] text-[#BCBCBC] font-['Montserrat'] text-[12px]">
              Загрузка данных виджета...
            </div>
          )}

          {!isInitializing && (
            <>
              {/* Название и Отчёт в одном ряду — идентично CreateChartModalNew */}
              <div className="grid grid-cols-2 gap-[10px]">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={isFormDisabled}
                  className={`h-[36px] px-[12px] bg-[#F9FAFB] border font-['Montserrat'] rounded-[6px] text-[12px] focus:outline-none ${
                    hasNameError
                      ? 'border-[#FF4B55] focus:border-[#FF4B55]'
                      : 'border-[#EDEDED] focus:border-[#0177FB]'
                  } disabled:text-[#C3C3C3]`}
                  placeholder="Название"
                />
                <ReportDropdown
                  value={selectedReportId}
                  onChange={handleReportChange}
                  placeholder="Выберите отчёт"
                  hasError={hasReportError}
                  disabled={isFormDisabled || !!editingWidget}
                  reportName={editReportName}
                />
              </div>

              {/* Секция Параметр — стиль как в CreateChartModalNew */}
              <div>
                <div className="flex items-center justify-between mb-[8px]">
                  <span className="font-['Montserrat'] font-semibold text-[12px] text-[#415170]">
                    Параметр
                  </span>
                </div>

                {/* Карточка параметра — стиль как в CreateChartModalNew */}
                <div className="bg-[#F9FAFB] rounded-[6px] p-[10px]">
                  {/* Основная строка параметра */}
                  <div className="flex items-center gap-[8px]">
                    {/* Выбор параметра — flex-[2] как в графике */}
                    <div className="flex-[2]">
                      <QuestionDropdown
                        value={selectedQuestionId}
                        questions={widgetQuestions}
                        onChange={handleQuestionChange}
                        placeholder={
                          isLoadingQuestions
                            ? 'Загрузка...'
                            : !selectedReportId
                            ? 'Сначала выберите отчёт'
                            : 'Выберите параметр'
                        }
                        disabled={isFormDisabled || !selectedReportId || isLoadingQuestions}
                        hasError={hasQuestionError}
                      />
                    </div>

                    {/* Агрегация — flex-1 как в графике */}
                    <div className="flex-1">
                      <AggregationDropdown
                        value={aggregation}
                        options={aggregationOptions}
                        onChange={handleAggregationChange}
                        placeholder="Агрегация"
                        disabled={isFormDisabled || !selectedQuestionId}
                      />
                    </div>

                    {/* Кнопка раскрытия вариантов (только для multiple_choice) — стиль как в графике */}
                    <button
                      onClick={() => setIsFiltersExpanded(!isFiltersExpanded)}
                      disabled={!isMultipleChoice}
                      className={`w-[36px] h-[36px] flex items-center justify-center rounded-[4px] border transition-colors flex-shrink-0 ${
                        !isMultipleChoice
                          ? 'bg-[#F9FAFB] border-[#EDEDED] text-[#BCBCBC] cursor-not-allowed opacity-60'
                          : isFiltersExpanded
                          ? 'bg-[#0177FB] border-[#0177FB] text-white'
                          : 'bg-white border-[#EDEDED] text-[#7F8899] hover:bg-[#F9FAFB] hover:border-[#0177FB]/30'
                      }`}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <path d="M3 7H21M6 12H18M9 17H15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>

                  {/* Блок с чип-вариантами для multiple_choice — стиль как в CreateChartModalNew */}
                  {isFiltersExpanded && isMultipleChoice && (
                    <div className={`mt-[10px] flex flex-wrap gap-[8px] items-center min-h-[32px] p-[8px] rounded-[4px] border ${
                      hasVariantsError
                        ? 'border-[#FF4B55] bg-[#FFF5F5]'
                        : 'border-transparent'
                    }`}>
                      {/* Неактивный чипс "содержит" */}
                      <div className="flex items-center gap-[6px] bg-[#F3F4F6] border border-[#E5E7EB] rounded-[4px] px-[10px] h-[28px]">
                        <span className="font-['Montserrat'] text-[11px] text-[#9CA3AF]">
                          содержит
                        </span>
                      </div>

                      {/* Выбранные варианты как чипсы */}
                      {selectedVariants.filter(Boolean).map((variant) => (
                        <div
                          key={variant}
                          className="flex items-center gap-[6px] bg-[#EFF6FF] border border-[#0177FB]/20 rounded-[4px] px-[10px] h-[28px]"
                        >
                          <span className="font-['Montserrat'] text-[11px] text-[#0177FB]">
                            {variant}
                          </span>
                          <button
                            onClick={() => handleVariantToggle(variant)}
                            disabled={isFormDisabled}
                            className="w-[16px] h-[16px] flex items-center justify-center hover:bg-[#0177FB]/20 text-[#0177FB] rounded-full transition-colors disabled:opacity-50"
                          >
                            <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
                              <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            </svg>
                          </button>
                        </div>
                      ))}

                      {/* Кнопка выбора варианта */}
                      <VariantSelector
                        options={answerOptions}
                        selectedVariants={selectedVariants}
                        onToggle={handleVariantToggle}
                      />

                      {/* Сообщение об ошибке */}
                      {hasVariantsError && (
                        <span className="w-full font-['Montserrat'] text-[11px] text-[#FF4B55]">
                          Выберите хотя бы один вариант
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Секция Общие фильтры — идентично CreateChartModalNew */}
              <div>
                <div className="flex items-center justify-between mb-[8px]">
                  <span className="font-['Montserrat'] font-semibold text-[12px] text-[#415170]">
                    Общие фильтры
                  </span>
                  <button
                    onClick={handleAddFilter}
                    disabled={isFormDisabled || !selectedReportId || isLoadingQuestions}
                    className="font-['Montserrat'] text-[11px] text-[#0177FB] hover:text-[#0166DA] font-medium disabled:text-[#BCBCBC] disabled:cursor-not-allowed"
                  >
                    + Добавить
                  </button>
                </div>

                <div className="space-y-[10px]">
                  {filters.map((filter) => (
                    <FilterRow
                      key={filter.id}
                      filter={{
                        id: filter.id,
                        apiId: filter.apiId,
                        questionId: filter.questionId,
                        operator: filter.operator,
                        value: filter.value,
                        valueTo: filter.valueTo,
                      }}
                      questions={allQuestions}
                      filterOperations={filterOperations}
                      onUpdate={handleUpdateFilter}
                      onRemove={handleRemoveFilter}
                      disabled={isFormDisabled}
                    />
                  ))}

                  {filters.length === 0 && (
                    <div className="text-center py-[12px] text-[#BCBCBC] font-['Montserrat'] text-[12px]">
                      {!selectedReportId
                        ? 'Сначала выберите отчёт'
                        : 'Нет общих фильтров'
                      }
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer — идентично CreateChartModalNew */}
        <div className="sticky bottom-0 border-t border-[#EDEDED] px-[18px] py-[10px] flex justify-end gap-[8px] bg-white">
          <button
            onClick={onClose}
            disabled={isFormDisabled}
            className="px-[14px] py-[7px] font-['Montserrat'] font-medium text-[12px] text-[#7F8899] hover:bg-[#F6F6F6] rounded-[6px] transition-colors disabled:opacity-50"
          >
            Отмена
          </button>
          <button
            onClick={handleSave}
            disabled={isFormDisabled}
            className="px-[14px] py-[7px] bg-[#0177FB] hover:bg-[#0166DA] font-['Montserrat'] font-medium text-[12px] text-white rounded-[6px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? 'Сохранение...' : (editingWidget ? 'Сохранить' : 'Создать')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateNumberWidgetModalNew;
