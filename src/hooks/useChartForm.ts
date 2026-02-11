import { useReducer, useCallback, useMemo } from 'react';
import {
  ChartFormState,
  ChartFormAction,
  Parameter,
  ParameterFilter,
  ChartFilter,
  ModeQuestion,
  ParameterDataType,
} from '../types/chart';
import {
  PRESET_COLORS,
  getDefaultAggregation,
  getParameterDataType,
} from '../components/CreateChartModalNew/types';

/**
 * Reducer для управления состоянием формы графика
 */
function chartFormReducer(
  state: ChartFormState,
  action: ChartFormAction
): ChartFormState {
  switch (action.type) {
    case 'SET_CHART_NAME':
      return { ...state, chartName: action.payload };

    case 'SET_REPORT_ID': {
      // При смене отчёта сбрасываем выбранные вопросы и apiId в параметрах
      // apiId нужно сбросить, чтобы параметры создавались заново (POST), а не обновлялись (PATCH)
      return {
        ...state,
        selectedReportId: action.payload,
        parameters: state.parameters.map((p) => ({
          ...p,
          selectedQuestionId: null,
          selectedVariants: [],
          apiId: undefined, // Сбрасываем apiId — параметры будут созданы заново
        })),
        filters: state.filters.map((f) => ({
          ...f,
          questionId: null, // Сбрасываем выбранный вопрос в фильтрах
          apiId: undefined, // Сбрасываем apiId фильтров
        })),
      };
    }

    case 'ADD_PARAMETER': {
      // Находим первый неиспользуемый цвет
      const usedColors = state.parameters.map((p) => p.color);
      const availableColor =
        PRESET_COLORS.find((c) => !usedColors.includes(c.color))?.color ||
        PRESET_COLORS[0].color;

      const newParam: Parameter = {
        id: Math.max(...state.parameters.map((p) => p.id), 0) + 1,
        selectedQuestionId: null,
        color: availableColor,
        isExpanded: false,
        aggregation: 'average',
        filters: [],
        selectedVariants: [],
        ...action.payload,
      };

      return {
        ...state,
        parameters: [...state.parameters, newParam],
      };
    }

    case 'REMOVE_PARAMETER': {
      const newExpanded = new Set(state.expandedFilters);
      newExpanded.delete(action.payload);

      return {
        ...state,
        parameters: state.parameters.filter((p) => p.id !== action.payload),
        expandedFilters: newExpanded,
      };
    }

    case 'UPDATE_PARAMETER':
      return {
        ...state,
        parameters: state.parameters.map((p) =>
          p.id === action.payload.id
            ? { ...p, [action.payload.field]: action.payload.value }
            : p
        ),
      };

    case 'SET_PARAMETER_QUESTION': {
      const { id, questionId, dataType } = action.payload;
      const defaultAggregation = getDefaultAggregation(dataType);

      return {
        ...state,
        parameters: state.parameters.map((p) => {
          if (p.id === id) {
            return {
              ...p,
              selectedQuestionId: questionId,
              aggregation: defaultAggregation,
              selectedVariants: [], // Сброс вариантов при смене вопроса
            };
          }
          return p;
        }),
        // Автоматически раскрываем фильтры для multiple_choice
        expandedFilters:
          dataType === 'multiple_choice'
            ? new Set(state.expandedFilters).add(id)
            : (() => {
                const s = new Set(state.expandedFilters);
                s.delete(id);
                return s;
              })(),
      };
    }

    case 'TOGGLE_VARIANT':
      return {
        ...state,
        parameters: state.parameters.map((p) => {
          if (p.id === action.payload.parameterId) {
            const current = p.selectedVariants || [];
            const newVariants = current.includes(action.payload.variant)
              ? current.filter((v) => v !== action.payload.variant)
              : [...current, action.payload.variant];
            return { ...p, selectedVariants: newVariants };
          }
          return p;
        }),
      };

    case 'ADD_PARAMETER_FILTER': {
      return {
        ...state,
        parameters: state.parameters.map((p) => {
          if (p.id === action.payload.parameterId) {
            const newFilter: ParameterFilter = {
              id: Math.max(...(p.filters?.map((f) => f.id) || [0]), 0) + 1,
              operator: 'contains',
              value: '',
            };
            return {
              ...p,
              filters: [...(p.filters || []), newFilter],
            };
          }
          return p;
        }),
      };
    }

    case 'REMOVE_PARAMETER_FILTER':
      return {
        ...state,
        parameters: state.parameters.map((p) => {
          if (p.id === action.payload.parameterId) {
            return {
              ...p,
              filters: (p.filters || []).filter(
                (f) => f.id !== action.payload.filterId
              ),
            };
          }
          return p;
        }),
      };

    case 'UPDATE_PARAMETER_FILTER':
      return {
        ...state,
        parameters: state.parameters.map((p) => {
          if (p.id === action.payload.parameterId) {
            return {
              ...p,
              filters: (p.filters || []).map((f) =>
                f.id === action.payload.filterId
                  ? { ...f, [action.payload.field]: action.payload.value }
                  : f
              ),
            };
          }
          return p;
        }),
      };

    case 'ADD_FILTER': {
      const newFilter: ChartFilter = {
        id: Math.max(...state.filters.map((f) => f.id), 0) + 1,
        questionId: null,
        operator: 'contains',
        value: '',
        ...action.payload,
      };
      return {
        ...state,
        filters: [...state.filters, newFilter],
      };
    }

    case 'REMOVE_FILTER':
      return {
        ...state,
        filters: state.filters.filter((f) => f.id !== action.payload),
      };

    case 'UPDATE_FILTER':
      return {
        ...state,
        filters: state.filters.map((f) =>
          f.id === action.payload.id
            ? { ...f, [action.payload.field]: action.payload.value }
            : f
        ),
      };

    case 'SET_VALIDATION_ERRORS':
      return {
        ...state,
        validationErrors: action.payload,
      };

    case 'CLEAR_VALIDATION_ERRORS':
      return {
        ...state,
        validationErrors: {
          chartName: false,
          reportId: false,
          parameters: new Set(),
        },
      };

    case 'TOGGLE_FILTERS_EXPANDED': {
      const newSet = new Set(state.expandedFilters);
      if (newSet.has(action.payload)) {
        newSet.delete(action.payload);
      } else {
        newSet.add(action.payload);
      }
      return {
        ...state,
        expandedFilters: newSet,
      };
    }

    case 'RESET_FORM':
      return {
        chartName: '',
        selectedReportId: null,
        parameters: [
          {
            id: 1,
            selectedQuestionId: null,
            color: PRESET_COLORS[0].color,
            isExpanded: false,
            aggregation: 'average',
            filters: [],
            selectedVariants: [],
          },
        ],
        filters: [],
        validationErrors: {
          chartName: false,
          reportId: false,
          parameters: new Set(),
        },
        expandedFilters: new Set(),
      };

    case 'LOAD_FORM_DATA':
      return { ...state, ...action.payload };

    default:
      return state;
  }
}

/**
 * Получить начальное состояние формы
 */
function getInitialState(initialReportId?: number | null): ChartFormState {
  return {
    chartName: '',
    selectedReportId: initialReportId || null,
    parameters: [
      {
        id: 1,
        selectedQuestionId: null,
        color: PRESET_COLORS[0].color,
        isExpanded: false,
        aggregation: 'average',
        filters: [],
        selectedVariants: [],
      },
    ],
    filters: [],
    validationErrors: {
      chartName: false,
      reportId: false,
      parameters: new Set(),
    },
    expandedFilters: new Set(),
  };
}

/**
 * Хук для управления состоянием формы создания/редактирования графика
 *
 * @param initialReportId - Начальный ID отчёта (опционально)
 *
 * @example
 * const { state, actions, validateForm } = useChartForm(reportId);
 *
 * // Использование actions
 * actions.setChartName('Новый график');
 * actions.addParameter();
 * actions.setParameterQuestion(1, 25, 'integer');
 *
 * // Валидация
 * if (validateForm(questions)) {
 *   // Форма валидна
 * }
 */
export const useChartForm = (initialReportId?: number | null) => {
  const [state, dispatch] = useReducer(
    chartFormReducer,
    initialReportId,
    getInitialState
  );

  /**
   * Валидация формы
   *
   * @param questions - Список вопросов для валидации
   * @returns true если форма валидна, false если есть ошибки
   */
  const validateForm = useCallback(
    (questions: ModeQuestion[]): boolean => {
      const errors: ChartFormState['validationErrors'] = {
        chartName: !state.chartName.trim(),
        reportId: !state.selectedReportId,
        parameters: new Set(),
      };

      // Проверяем наличие хотя бы одного валидного параметра
      const hasValidParameter = state.parameters.some(
        (p) => p.selectedQuestionId !== null
      );

      // Валидация каждого параметра
      state.parameters.forEach((param) => {
        // Параметр без выбранного вопроса
        if (!param.selectedQuestionId) {
          errors.parameters.add(param.id);
          return;
        }

        // Для multiple_choice проверяем наличие выбранных вариантов
        const question = questions.find((q) => q.id === param.selectedQuestionId);
        const dataType = question ? getParameterDataType(question) : null;

        if (
          dataType === 'multiple_choice' &&
          (param.selectedVariants || []).length === 0
        ) {
          errors.parameters.add(param.id);
        }
      });

      // Если нет ни одного валидного параметра, помечаем все как ошибку
      if (!hasValidParameter) {
        state.parameters.forEach((p) => errors.parameters.add(p.id));
      }

      // Устанавливаем ошибки
      dispatch({ type: 'SET_VALIDATION_ERRORS', payload: errors });

      // Определяем наличие ошибок
      const hasErrors =
        errors.chartName || errors.reportId || errors.parameters.size > 0;

      // Автоматическая очистка ошибок через 1 секунду
      if (hasErrors) {
        setTimeout(() => {
          dispatch({ type: 'CLEAR_VALIDATION_ERRORS' });
        }, 1000);
      }

      return !hasErrors;
    },
    [state.chartName, state.selectedReportId, state.parameters]
  );

  /**
   * Actions для управления состоянием
   */
  const actions = useMemo(
    () => ({
      setChartName: (name: string) =>
        dispatch({ type: 'SET_CHART_NAME', payload: name }),

      setReportId: (id: number | null) =>
        dispatch({ type: 'SET_REPORT_ID', payload: id }),

      addParameter: () => dispatch({ type: 'ADD_PARAMETER' }),

      removeParameter: (id: number) =>
        dispatch({ type: 'REMOVE_PARAMETER', payload: id }),

      updateParameter: (id: number, field: keyof Parameter, value: unknown) =>
        dispatch({ type: 'UPDATE_PARAMETER', payload: { id, field, value } }),

      setParameterQuestion: (
        id: number,
        questionId: number,
        dataType: ParameterDataType | null
      ) =>
        dispatch({
          type: 'SET_PARAMETER_QUESTION',
          payload: { id, questionId, dataType },
        }),

      toggleVariant: (parameterId: number, variant: string) =>
        dispatch({ type: 'TOGGLE_VARIANT', payload: { parameterId, variant } }),

      addParameterFilter: (parameterId: number) =>
        dispatch({ type: 'ADD_PARAMETER_FILTER', payload: { parameterId } }),

      removeParameterFilter: (parameterId: number, filterId: number) =>
        dispatch({
          type: 'REMOVE_PARAMETER_FILTER',
          payload: { parameterId, filterId },
        }),

      updateParameterFilter: (
        parameterId: number,
        filterId: number,
        field: keyof ParameterFilter,
        value: unknown
      ) =>
        dispatch({
          type: 'UPDATE_PARAMETER_FILTER',
          payload: { parameterId, filterId, field, value },
        }),

      addFilter: () => dispatch({ type: 'ADD_FILTER' }),

      removeFilter: (id: number) =>
        dispatch({ type: 'REMOVE_FILTER', payload: id }),

      updateFilter: (id: number, field: keyof ChartFilter, value: unknown) =>
        dispatch({ type: 'UPDATE_FILTER', payload: { id, field, value } }),

      toggleFiltersExpanded: (id: number) =>
        dispatch({ type: 'TOGGLE_FILTERS_EXPANDED', payload: id }),

      resetForm: () => dispatch({ type: 'RESET_FORM' }),

      loadFormData: (data: Partial<ChartFormState>) =>
        dispatch({ type: 'LOAD_FORM_DATA', payload: data }),
    }),
    []
  );

  return {
    state,
    actions,
    validateForm,
  };
};
