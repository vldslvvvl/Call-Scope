import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ColorPicker } from '../ui/ColorPicker';
import AggregationDropdown from './AggregationDropdown';
import ReportDropdown from './ReportDropdown';
import QuestionDropdown from './QuestionDropdown';
import VariantSelector from './VariantSelector';
import FilterRow from './FilterRow';
import { useFilterOperations } from '../../hooks/useFilterOperations';
import { logger } from '../../utils/logger';
import { parseAnswerOptions } from '../../utils/questionUtils';
import { parseMetricCondition } from '../../utils/metricCondition';
import {
  Parameter,
  filterQuestionsForChart,
  getParameterDataType,
  getAggregationOptions,
  PRESET_COLORS,
} from './types';
import { useChartForm } from '../../hooks/useChartForm';
import { useModeQuestions } from '../../hooks/useModeQuestions';
import { useChartApi } from '../../hooks/useChartApi';
import { getFromApi } from '../../services/apiClient';

interface CreateChartModalNewProps {
  isOpen: boolean;
  onClose: () => void;
  editingChartId?: number | null;
  initialReportId?: number | null;
  onSuccess?: (chartId: number) => void;
}

/**
 * Модалка создания/редактирования графика
 * Интегрирована с API через хуки useChartForm, useModeQuestions, useChartApi
 */
const CreateChartModalNew: React.FC<CreateChartModalNewProps> = ({
  isOpen,
  onClose,
  editingChartId = null,
  initialReportId = null,
  onSuccess,
}) => {
  // === Хуки для управления состоянием ===
  const { state, actions, validateForm } = useChartForm(initialReportId);
  const { questions: modeQuestions, isLoading: isLoadingQuestions } = useModeQuestions({
    reportId: state.selectedReportId,
  });
  const {
    isLoading: isSaving,
    createChart,
    updateChart,
    loadChartData,
  } = useChartApi();

  const isEditMode = !!editingChartId;

  // Отфильтрованные вопросы для графиков (только integer, percent, multiple_choice)
  const chartQuestions = filterQuestionsForChart(modeQuestions);

  // Report name for display in edit mode (ReportDropdown may not find it in its own list)
  const [editReportName, setEditReportName] = useState<string | undefined>(undefined);

  // === Локальное UI состояние (не в form state) ===
  const [colorPickerState, setColorPickerState] = useState<{
    isOpen: boolean;
    parameterId: number | null;
    position: { x: number; y: number };
  }>({
    isOpen: false,
    parameterId: null,
    position: { x: 0, y: 0 },
  });

  // Операции фильтров из API (через общий хук)
  const { filterOperations } = useFilterOperations();

  // Оригинальные ID из API (для diff при редактировании)
  const originalIdsRef = useRef<{
    parameterIds: number[];
    filterIds: number[];
  }>({ parameterIds: [], filterIds: [] });

  // ID вопросов, уже выбранных в параметрах
  const usedQuestionIds = state.parameters
    .map((p) => p.selectedQuestionId)
    .filter((id): id is number => id !== null);

  // === Сброс формы при закрытии модалки ===
  useEffect(() => {
    if (!isOpen) {
      actions.resetForm();
      setEditReportName(undefined);
      // Сбрасываем оригинальные ID
      originalIdsRef.current = { parameterIds: [], filterIds: [] };
    }
  }, [isOpen, actions]);

  // === Загрузка данных для редактирования ===
  useEffect(() => {
    if (isEditMode && editingChartId && isOpen) {
      loadChartData(editingChartId).then(async (data) => {
        if (data) {
          // Проверяем наличие параметров
          if (!data.parameters || data.parameters.length === 0) {
            logger.warn('API вернул пустой массив параметров!');
          }

          // Сохраняем оригинальные ID для diff при сохранении
          originalIdsRef.current = {
            parameterIds: data.parameters.map((p) => p.id),
            filterIds: data.filters.map((f) => f.id),
          };

          // Собираем ID параметров, которые нужно раскрыть
          const expandedFilterIds = new Set<number>();

          const parameters = data.parameters.map((p, idx) => {
            const paramId = idx + 1; // ID параметра в форме

            // metric_condition парсится через общую утилиту
            const selectedVariants = parseMetricCondition(p.metric_condition);

            // Раскрываем параметр если это multiple_choice или есть выбранные варианты
            const isMultipleChoice = p.data_type === 'multiple_choice';
            const hasVariants = selectedVariants.length > 0;
            const shouldExpand = isMultipleChoice || hasVariants;

            if (shouldExpand) {
              expandedFilterIds.add(paramId);
            }

            return {
              id: paramId,
              apiId: p.id,
              selectedQuestionId: p.mode_question_id,
              color: p.color,
              aggregation: p.metric_operation,
              selectedVariants,
              filters: [],
              isExpanded: shouldExpand,
            };
          });

          // Если параметров нет — добавляем дефолтный пустой параметр
          const finalParameters = parameters.length > 0 ? parameters : [{
            id: 1,
            selectedQuestionId: null,
            color: PRESET_COLORS[0].color,
            isExpanded: false,
            aggregation: 'average',
            filters: [],
            selectedVariants: [],
          }];

          const formData = {
            chartName: data.chart.name,
            selectedReportId: data.chart.report_id,
            parameters: finalParameters,
            filters: data.filters.map((f, idx) => ({
              id: idx + 1,
              apiId: f.id, // Добавляем apiId для фильтров
              questionId: f.mode_question_id,
              operator: f.operation,
              value: f.value,
            })),
            expandedFilters: expandedFilterIds, // Инициализируем раскрытые параметры
          };
          actions.loadFormData(formData);

          // Load report name for display in disabled dropdown
          try {
            const reportData = await getFromApi<{ id: number; name: string }>(`/reports/${data.chart.report_id}`);
            setEditReportName(reportData.name);
          } catch {
            // Report name is optional fallback, ignore errors
          }
        }
      });
    }
  }, [editingChartId, isEditMode, isOpen, loadChartData, actions]);

  // === Обработчик выбора вопроса ===
  const handleQuestionSelect = (parameterId: number, questionId: number) => {
    const question = chartQuestions.find(q => q.id === questionId);
    const dataType = question ? getParameterDataType(question) : null;
    actions.setParameterQuestion(parameterId, questionId, dataType);
  };

  // === Вспомогательные функции для UI ===

  // Получить опции агрегации для параметра
  const getAggregationOptionsForParam = (param: Parameter) => {
    const question = chartQuestions.find(q => q.id === param.selectedQuestionId);
    const dataType = question ? getParameterDataType(question) : null;
    return getAggregationOptions(dataType);
  };

  // Получить вопрос и его тип для параметра
  const getQuestionForParam = (param: Parameter) => {
    return chartQuestions.find(q => q.id === param.selectedQuestionId) || null;
  };

  // Проверить, является ли параметр multiple_choice
  const isMultipleChoiceParam = (param: Parameter) => {
    if (!param.selectedQuestionId) return false;
    const question = getQuestionForParam(param);
    return question ? getParameterDataType(question) === 'multiple_choice' : false;
  };

  // Получить варианты ответа для параметра (использует общую утилиту)
  const getAnswerOptionsForParam = (param: Parameter): string[] => {
    const question = getQuestionForParam(param);
    if (!question) return [];
    return parseAnswerOptions(question.answer_options);
  };

  // === ColorPicker handlers ===

  const handleColorCircleClick = (parameterId: number, event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setColorPickerState({
      isOpen: true,
      parameterId,
      position: {
        x: rect.left,
        y: rect.bottom + 8,
      },
    });
  };

  const handleColorApply = (color: string) => {
    if (colorPickerState.parameterId !== null) {
      actions.updateParameter(colorPickerState.parameterId, 'color', color);
    }
    setColorPickerState({ isOpen: false, parameterId: null, position: { x: 0, y: 0 } });
  };

  const handleColorCancel = () => {
    setColorPickerState({ isOpen: false, parameterId: null, position: { x: 0, y: 0 } });
  };

  // === Обработчик отправки формы ===

  const handleSubmit = useCallback(async () => {
    const isValid = validateForm(chartQuestions);

    if (!isValid) {
      return;
    }

    if (!state.selectedReportId) {
      logger.error('Не выбран отчёт');
      return;
    }

    let success = false;
    let resultChartId: number | null = null;

    if (isEditMode && editingChartId) {
      // Режим редактирования — используем оригинальные ID, сохранённые при загрузке
      const { parameterIds: originalParamIds, filterIds: originalFilterIds } = originalIdsRef.current;
      success = await updateChart(
        editingChartId,
        state.chartName,
        state.parameters,
        state.filters,
        chartQuestions,
        originalParamIds,
        originalFilterIds
      );

      if (success) {
        resultChartId = editingChartId;
      }
    } else {
      // Режим создания
      const chartId = await createChart(
        state.chartName,
        state.selectedReportId,
        state.parameters,
        state.filters,
        chartQuestions,
        1 // order - можно передать через props
      );
      success = chartId !== null;
      resultChartId = chartId;
    }

    if (success && resultChartId !== null) {
      onSuccess?.(resultChartId);
      actions.resetForm();
      onClose();
    }
  }, [state, chartQuestions, validateForm, createChart, updateChart, editingChartId, isEditMode, onSuccess, onClose, actions]);

  // === Backdrop click ===

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
        onClick={handleBackdropClick}
      >
        {/* Modal */}
        <div className="bg-white rounded-[10px] shadow-2xl w-full max-w-[650px] max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-[#EDEDED] px-[18px] py-[12px] z-10">
            <div className="flex items-center justify-between">
              <h2 className="font-['Montserrat'] font-semibold text-[16px] text-[#415170]">
                {isEditMode ? 'Редактировать график' : 'Новый график'}
              </h2>
              <button
                onClick={onClose}
                className="w-[26px] h-[26px] flex items-center justify-center hover:bg-[#F6F6F6] rounded-[6px] transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
                  <path d="M15 5L5 15M5 5L15 15" stroke="#7F8899" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-[18px] space-y-[14px]">
            {/* Название и отчёт */}
            <div className="grid grid-cols-2 gap-[10px]">
              <input
                type="text"
                value={state.chartName}
                onChange={(e) => actions.setChartName(e.target.value)}
                className={`h-[36px] px-[12px] bg-[#F9FAFB] border font-['Montserrat'] rounded-[6px] text-[12px] focus:outline-none ${
                  state.validationErrors.chartName
                    ? 'border-[#FF4B55] focus:border-[#FF4B55]'
                    : 'border-[#EDEDED] focus:border-[#0177FB]'
                }`}
                placeholder="Название"
              />
              <ReportDropdown
                value={state.selectedReportId}
                onChange={(reportId) => actions.setReportId(reportId)}
                placeholder="Выберите отчёт"
                hasError={state.validationErrors.reportId}
                disabled={isEditMode} // Нельзя менять отчёт при редактировании
                reportName={editReportName}
              />
            </div>

            {/* Параметры */}
            <div>
              <div className="flex items-center justify-between mb-[8px]">
                <span className="font-['Montserrat'] font-semibold text-[12px] text-[#415170]">
                  Параметры
                </span>
                <button
                  onClick={actions.addParameter}
                  className="font-['Montserrat'] text-[11px] text-[#0177FB] hover:text-[#0166DA] font-medium"
                >
                  + Добавить
                </button>
              </div>

              <div className="space-y-[10px]">
                {state.parameters.map((param) => {
                  const isExpanded = state.expandedFilters.has(param.id);
                  const hasError = state.validationErrors.parameters.has(param.id);
                  // Подсвечиваем QuestionDropdown только если вопрос не выбран
                  const hasQuestionError = hasError && !param.selectedQuestionId;
                  return (
                    <div key={param.id} className="bg-[#F9FAFB] rounded-[6px] p-[10px]">
                      {/* Основная строка параметра */}
                      <div className="flex items-center gap-[8px]">
                        {/* Цветовой круг */}
                        <div
                          onClick={(e) => handleColorCircleClick(param.id, e)}
                          className="w-[18px] h-[18px] rounded-full flex-shrink-0 cursor-pointer hover:ring-2 hover:ring-[#0177FB]/50 transition-all"
                          style={{ backgroundColor: param.color }}
                        />

                        {/* Выбор параметра из отчёта */}
                        <div className="flex-[2]">
                          <QuestionDropdown
                            value={param.selectedQuestionId}
                            questions={chartQuestions}
                            onChange={(questionId) => handleQuestionSelect(param.id, questionId)}
                            placeholder={isLoadingQuestions ? 'Загрузка...' : 'Выберите параметр'}
                            disabled={!state.selectedReportId || isLoadingQuestions}
                            usedQuestionIds={usedQuestionIds}
                            hasError={hasQuestionError}
                          />
                        </div>

                        {/* Агрегация (зависит от типа параметра) */}
                        <div className="flex-1">
                          <AggregationDropdown
                            value={param.aggregation}
                            options={getAggregationOptionsForParam(param)}
                            onChange={(value) => actions.updateParameter(param.id, 'aggregation', value)}
                            placeholder="Агрегация"
                            disabled={!param.selectedQuestionId}
                          />
                        </div>

                        {/* Кнопка фильтров */}
                        <button
                          onClick={() => actions.toggleFiltersExpanded(param.id)}
                          disabled={!isMultipleChoiceParam(param)}
                          className={`w-[36px] h-[36px] flex items-center justify-center rounded-[4px] border transition-colors flex-shrink-0 ${
                            !isMultipleChoiceParam(param)
                              ? 'bg-[#F9FAFB] border-[#EDEDED] text-[#BCBCBC] cursor-not-allowed opacity-60'
                              : isExpanded
                              ? 'bg-[#0177FB] border-[#0177FB] text-white'
                              : 'bg-white border-[#EDEDED] text-[#7F8899] hover:bg-[#F9FAFB] hover:border-[#0177FB]/30'
                          }`}
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                            <path d="M3 7H21M6 12H18M9 17H15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                          </svg>
                        </button>

                        {/* Кнопка удаления */}
                        {state.parameters.length > 1 && (
                          <button
                            onClick={() => actions.removeParameter(param.id)}
                            className="w-[36px] h-[36px] flex items-center justify-center bg-transparent hover:bg-[#FFE5E5] text-[#FF4B55] rounded-[4px] transition-colors flex-shrink-0"
                          >
                            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                              <path d="M12 4L4 12M4 4L12 12" stroke="#FF4B55" strokeWidth="1.5" strokeLinecap="round" />
                            </svg>
                          </button>
                        )}
                      </div>

                      {/* Блок с чип-фильтрами */}
                      {isExpanded && isMultipleChoiceParam(param) && (
                        <div className={`mt-[10px] flex flex-wrap gap-[8px] items-center min-h-[32px] p-[8px] rounded-[4px] border ${
                          hasError && (param.selectedVariants || []).length === 0
                            ? 'border-[#FF4B55] bg-[#FFF5F5]'
                            : 'border-transparent'
                        }`}>
                          {/* Специальный UI для multiple_choice */}
                          {isMultipleChoiceParam(param) ? (
                            <>
                              {/* Неактивный чипс "содержит" */}
                              <div className="flex items-center gap-[6px] bg-[#F3F4F6] border border-[#E5E7EB] rounded-[4px] px-[10px] h-[28px]">
                                <span className="font-['Montserrat'] text-[11px] text-[#9CA3AF]">
                                  содержит
                                </span>
                              </div>

                              {/* Выбранные варианты как чипсы */}
                              {(param.selectedVariants || []).filter(Boolean).map((variant) => (
                                <div
                                  key={variant}
                                  className="flex items-center gap-[6px] bg-[#EFF6FF] border border-[#0177FB]/20 rounded-[4px] px-[10px] h-[28px]"
                                >
                                  <span className="font-['Montserrat'] text-[11px] text-[#0177FB]">
                                    {variant}
                                  </span>
                                  <button
                                    onClick={() => actions.toggleVariant(param.id, variant)}
                                    className="w-[16px] h-[16px] flex items-center justify-center hover:bg-[#0177FB]/20 text-[#0177FB] rounded-full transition-colors"
                                  >
                                    <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
                                      <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                    </svg>
                                  </button>
                                </div>
                              ))}

                              {/* Кнопка выбора варианта */}
                              <VariantSelector
                                options={getAnswerOptionsForParam(param)}
                                selectedVariants={param.selectedVariants || []}
                                onToggle={(variant) => actions.toggleVariant(param.id, variant)}
                              />

                              {/* Сообщение об ошибке */}
                              {hasError && (param.selectedVariants || []).length === 0 && (
                                <span className="w-full font-['Montserrat'] text-[11px] text-[#FF4B55]">
                                  Выберите хотя бы один вариант
                                </span>
                              )}
                            </>
                          ) : (
                            /* Стандартные фильтры для числовых типов (не используется для multiple_choice) */
                            <>
                              {(param.filters || []).map((filter) => (
                                <div
                                  key={filter.id}
                                  className="flex items-center gap-[6px] bg-[#EFF6FF] border border-[#0177FB]/20 rounded-[4px] px-[10px] h-[28px]"
                                >
                                  <select
                                    value={filter.operator}
                                    onChange={(e) => actions.updateParameterFilter(param.id, filter.id, 'operator', e.target.value)}
                                    className="bg-transparent border-0 font-['Montserrat'] text-[11px] text-[#0177FB] focus:outline-none cursor-pointer pr-[4px]"
                                    style={{ width: '35px' }}
                                  >
                                    <option value="equals">=</option>
                                    <option value="not_equals">≠</option>
                                    <option value="greater">&gt;</option>
                                    <option value="less">&lt;</option>
                                    <option value="contains">⊃</option>
                                  </select>
                                  <input
                                    type="text"
                                    value={filter.value}
                                    onChange={(e) => actions.updateParameterFilter(param.id, filter.id, 'value', e.target.value)}
                                    className="bg-transparent border-0 font-['Montserrat'] text-[11px] text-[#415170] focus:outline-none placeholder:text-[#0177FB]/50"
                                    placeholder="значение"
                                    style={{ width: '70px' }}
                                  />
                                  <button
                                    onClick={() => actions.removeParameterFilter(param.id, filter.id)}
                                    className="w-[16px] h-[16px] flex items-center justify-center hover:bg-[#0177FB]/20 text-[#0177FB] rounded-full transition-colors"
                                  >
                                    <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
                                      <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                    </svg>
                                  </button>
                                </div>
                              ))}
                              <button
                                onClick={() => actions.addParameterFilter(param.id)}
                                className="h-[28px] px-[10px] border border-dashed border-[#D1D5DB] rounded-[4px] font-['Montserrat'] text-[10px] text-[#7F8899] hover:border-[#0177FB] hover:text-[#0177FB] transition-colors"
                              >
                                + фильтр
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Общие фильтры */}
            <div>
              <div className="flex items-center justify-between mb-[8px]">
                <span className="font-['Montserrat'] font-semibold text-[12px] text-[#415170]">
                  Общие фильтры
                </span>
                <button
                  onClick={actions.addFilter}
                  disabled={!state.selectedReportId || isLoadingQuestions}
                  className="font-['Montserrat'] text-[11px] text-[#0177FB] hover:text-[#0166DA] font-medium disabled:text-[#BCBCBC] disabled:cursor-not-allowed"
                >
                  + Добавить
                </button>
              </div>

              <div className="space-y-[10px]">
                {state.filters.map((filter) => (
                  <FilterRow
                    key={filter.id}
                    filter={filter}
                    questions={modeQuestions}
                    filterOperations={filterOperations}
                    onUpdate={(id, field, value) => actions.updateFilter(id, field, value)}
                    onRemove={(id) => actions.removeFilter(id)}
                    disabled={!state.selectedReportId}
                  />
                ))}

                {state.filters.length === 0 && (
                  <div className="text-center py-[12px] text-[#BCBCBC] font-['Montserrat'] text-[12px]">
                    {!state.selectedReportId
                      ? 'Сначала выберите отчёт'
                      : 'Нет общих фильтров'
                    }
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 border-t border-[#EDEDED] px-[18px] py-[10px] flex justify-end gap-[8px] bg-white">
            <button
              onClick={onClose}
              className="px-[14px] py-[7px] font-['Montserrat'] font-medium text-[12px] text-[#7F8899] hover:bg-[#F6F6F6] rounded-[6px] transition-colors"
            >
              Отмена
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSaving}
              className="px-[14px] py-[7px] bg-[#0177FB] hover:bg-[#0166DA] font-['Montserrat'] font-medium text-[12px] text-white rounded-[6px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? 'Сохранение...' : (isEditMode ? 'Сохранить' : 'Создать')}
            </button>
          </div>
        </div>
      </div>

      {/* ColorPicker попап */}
      {colorPickerState.isOpen && colorPickerState.parameterId !== null && (
        <ColorPicker
          value={state.parameters.find(p => p.id === colorPickerState.parameterId)?.color || '#0177FB'}
          onApply={handleColorApply}
          onCancel={handleColorCancel}
          position={colorPickerState.position}
          presetColors={PRESET_COLORS.map(c => c.color)}
          title="Цвет параметра"
        />
      )}
    </>
  );
};

export default CreateChartModalNew;
