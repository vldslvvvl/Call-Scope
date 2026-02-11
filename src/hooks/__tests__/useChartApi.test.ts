import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useChartApi } from '../useChartApi';
import * as apiClient from '../../services/apiClient';
import type { ModeQuestion } from '../../components/CreateChartModalNew/types';

// Mock API client
vi.mock('../../services/apiClient', () => ({
  postToApi: vi.fn(),
  patchToApi: vi.fn(),
  deleteFromApi: vi.fn(),
  getFromApi: vi.fn(),
}));

// Mock logger
vi.mock('../../utils/logger', () => ({
  logger: {
    log: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  },
}));

describe('useChartApi - ChartParameter Payload', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('metric_condition format (API contract compliance)', () => {
    it('should send null metric_condition for integer parameter with average', async () => {
      const mockPost = vi.spyOn(apiClient, 'postToApi') as Mock;
      mockPost.mockResolvedValueOnce({ id: 42 }); // Chart creation
      mockPost.mockResolvedValueOnce({ id: 101 }); // Parameter creation

      const { result } = renderHook(() => useChartApi());

      const mockQuestions: ModeQuestion[] = [
        { id: 10, answer_type: 'integer', answer_options: [], report_id: 5, short_name: 'Сумма', question_text: 'Сумма', column_index: 1 },
      ];

      const parameters = [
        {
          id: 1,
          selectedQuestionId: 10,
          color: '#FF5733',
          aggregation: 'average',
          selectedVariants: [],
          isExpanded: false,
        },
      ];

      await act(async () => {
        await result.current.createChart('Test Chart', 5, parameters, [], mockQuestions, 1);
      });

      // Verify parameter creation call
      const parameterCall = mockPost.mock.calls.find((c) => c[0] === '/charts/42/parameters');
      expect(parameterCall).toBeDefined();
      expect(parameterCall![1]).toMatchObject({
        mode_question_id: 10,
        color: '#FF5733',
        data_type: 'integer',
        metric_operation: 'average',
        metric_condition: null,
        is_hidden: false,
      });
    });

    it('should send null metric_condition for percent parameter with sum', async () => {
      const mockPost = vi.spyOn(apiClient, 'postToApi') as Mock;
      mockPost.mockResolvedValueOnce({ id: 42 }); // Chart creation
      mockPost.mockResolvedValueOnce({ id: 101 }); // Parameter creation

      const { result } = renderHook(() => useChartApi());

      const mockQuestions: ModeQuestion[] = [
        { id: 12, answer_type: 'percent', answer_options: [], report_id: 5, short_name: 'Конверсия', question_text: 'Конверсия', column_index: 2 },
      ];

      const parameters = [
        {
          id: 1,
          selectedQuestionId: 12,
          color: '#10B981',
          aggregation: 'sum',
          selectedVariants: [],
          isExpanded: false,
        },
      ];

      await act(async () => {
        await result.current.createChart('Test Chart', 5, parameters, [], mockQuestions, 1);
      });

      const parameterCall = mockPost.mock.calls.find((c) => c[0] === '/charts/42/parameters');
      expect(parameterCall![1]).toMatchObject({
        data_type: 'percent',
        metric_operation: 'sum',
        metric_condition: null,
      });
    });

    it('should send null metric_condition for count without variants', async () => {
      const mockPost = vi.spyOn(apiClient, 'postToApi') as Mock;
      mockPost.mockResolvedValueOnce({ id: 42 }); // Chart creation
      mockPost.mockResolvedValueOnce({ id: 101 }); // Parameter creation

      const { result } = renderHook(() => useChartApi());

      const mockQuestions: ModeQuestion[] = [
        {
          id: 15,
          answer_type: 'multiple_choice',
          answer_options: ['Да', 'Нет'],
          report_id: 5,
          short_name: 'Результат',
          question_text: 'Результат',
          column_index: 3,
        },
      ];

      const parameters = [
        {
          id: 1,
          selectedQuestionId: 15,
          color: '#33FF57',
          aggregation: 'count',
          selectedVariants: [], // Empty array
          isExpanded: false,
        },
      ];

      await act(async () => {
        await result.current.createChart('Test Chart', 5, parameters, [], mockQuestions, 1);
      });

      const parameterCall = mockPost.mock.calls.find((c) => c[0] === '/charts/42/parameters');
      expect(parameterCall![1]).toMatchObject({
        data_type: 'multiple_choice',
        metric_operation: 'count',
        metric_condition: null, // null when no variants
      });
    });

    it('should send JSON array (NOT object with variants) for count with variants', async () => {
      const mockPost = vi.spyOn(apiClient, 'postToApi') as Mock;
      mockPost.mockResolvedValueOnce({ id: 42 }); // Chart creation
      mockPost.mockResolvedValueOnce({ id: 101 }); // Parameter creation

      const { result } = renderHook(() => useChartApi());

      const mockQuestions: ModeQuestion[] = [
        {
          id: 15,
          answer_type: 'multiple_choice',
          answer_options: ['Успешно', 'Отказ', 'Недозвон'],
          report_id: 5,
          short_name: 'Результат',
          question_text: 'Результат',
          column_index: 3,
        },
      ];

      const parameters = [
        {
          id: 1,
          selectedQuestionId: 15,
          color: '#33FF57',
          aggregation: 'count',
          selectedVariants: ['Успешно', 'Да'],
          isExpanded: false,
        },
      ];

      await act(async () => {
        await result.current.createChart('Test Chart', 5, parameters, [], mockQuestions, 1);
      });

      const parameterCall = mockPost.mock.calls.find((c) => c[0] === '/charts/42/parameters');
      const payload = parameterCall![1];

      // API контракт: metric_condition должен быть JSON массивом строк
      expect(payload.metric_condition).toBe('["Успешно","Да"]');

      // Validate it's a valid JSON array
      const parsed = JSON.parse(payload.metric_condition);
      expect(Array.isArray(parsed)).toBe(true);
      expect(parsed).toEqual(['Успешно', 'Да']);

      // CRITICAL: Must NOT have "variants" property (old incorrect format)
      expect(parsed).not.toHaveProperty('variants');
    });

    it('should send JSON array for percentage_of_total with variants', async () => {
      const mockPost = vi.spyOn(apiClient, 'postToApi') as Mock;
      mockPost.mockResolvedValueOnce({ id: 42 }); // Chart creation
      mockPost.mockResolvedValueOnce({ id: 101 }); // Parameter creation

      const { result } = renderHook(() => useChartApi());

      const mockQuestions: ModeQuestion[] = [
        {
          id: 15,
          answer_type: 'multiple_choice',
          answer_options: ['Успешно', 'Отказ'],
          report_id: 5,
          short_name: 'Результат',
          question_text: 'Результат',
          column_index: 3,
        },
      ];

      const parameters = [
        {
          id: 1,
          selectedQuestionId: 15,
          color: '#4CAF50',
          aggregation: 'percentage_of_total',
          selectedVariants: ['Успешно'],
          isExpanded: false,
        },
      ];

      await act(async () => {
        await result.current.createChart('Test Chart', 5, parameters, [], mockQuestions, 1);
      });

      const parameterCall = mockPost.mock.calls.find((c) => c[0] === '/charts/42/parameters');
      expect(parameterCall![1]).toMatchObject({
        data_type: 'multiple_choice',
        metric_operation: 'percentage_of_total',
        metric_condition: '["Успешно"]',
      });
    });
  });

  describe('percentage_of_total validation', () => {
    it('should skip parameter if percentage_of_total has no variants', async () => {
      const mockPost = vi.spyOn(apiClient, 'postToApi') as Mock;
      mockPost.mockResolvedValueOnce({ id: 42 }); // Chart creation

      const { result } = renderHook(() => useChartApi());

      const mockQuestions: ModeQuestion[] = [
        {
          id: 15,
          answer_type: 'multiple_choice',
          answer_options: ['Да', 'Нет'],
          report_id: 5,
          short_name: 'Результат',
          question_text: 'Результат',
          column_index: 3,
        },
      ];

      const parameters = [
        {
          id: 1,
          selectedQuestionId: 15,
          color: '#4CAF50',
          aggregation: 'percentage_of_total',
          selectedVariants: [], // Empty array - invalid for percentage_of_total
          isExpanded: false,
        },
      ];

      await act(async () => {
        await result.current.createChart('Test Chart', 5, parameters, [], mockQuestions, 1);
      });

      // Parameter should NOT be created
      const parameterCalls = mockPost.mock.calls.filter((c) => c[0].includes('/parameters'));
      expect(parameterCalls).toHaveLength(0);
    });

    it('should skip parameter if percentage_of_total has undefined variants', async () => {
      const mockPost = vi.spyOn(apiClient, 'postToApi') as Mock;
      mockPost.mockResolvedValueOnce({ id: 42 }); // Chart creation

      const { result } = renderHook(() => useChartApi());

      const mockQuestions: ModeQuestion[] = [
        {
          id: 15,
          answer_type: 'multiple_choice',
          answer_options: ['Да', 'Нет'],
          report_id: 5,
          short_name: 'Результат',
          question_text: 'Результат',
          column_index: 3,
        },
      ];

      const parameters = [
        {
          id: 1,
          selectedQuestionId: 15,
          color: '#4CAF50',
          aggregation: 'percentage_of_total',
          selectedVariants: undefined, // Undefined - invalid for percentage_of_total
          isExpanded: false,
        },
      ];

      await act(async () => {
        await result.current.createChart('Test Chart', 5, parameters, [], mockQuestions, 1);
      });

      // Parameter should NOT be created
      const parameterCalls = mockPost.mock.calls.filter((c) => c[0].includes('/parameters'));
      expect(parameterCalls).toHaveLength(0);
    });
  });

  describe('Integration tests', () => {
    it('should create chart with integer and multiple_choice parameters', async () => {
      const mockPost = vi.spyOn(apiClient, 'postToApi') as Mock;
      mockPost.mockResolvedValueOnce({ id: 42 }); // Chart creation
      mockPost.mockResolvedValueOnce({ id: 101 }); // First parameter
      mockPost.mockResolvedValueOnce({ id: 102 }); // Second parameter

      const { result } = renderHook(() => useChartApi());

      const mockQuestions: ModeQuestion[] = [
        { id: 10, answer_type: 'integer', answer_options: [], report_id: 5, short_name: 'Сумма', question_text: 'Сумма', column_index: 1 },
        {
          id: 15,
          answer_type: 'multiple_choice',
          answer_options: ['Успешно', 'Отказ'],
          report_id: 5,
          short_name: 'Результат',
          question_text: 'Результат',
          column_index: 2,
        },
      ];

      const parameters = [
        {
          id: 1,
          selectedQuestionId: 10,
          color: '#FF5733',
          aggregation: 'average',
          selectedVariants: [],
          isExpanded: false,
        },
        {
          id: 2,
          selectedQuestionId: 15,
          color: '#4CAF50',
          aggregation: 'percentage_of_total',
          selectedVariants: ['Успешно'],
          isExpanded: false,
        },
      ];

      let chartId: number | null = null;

      await act(async () => {
        chartId = await result.current.createChart('Конверсия', 5, parameters, [], mockQuestions, 1);
      });

      expect(chartId).toBe(42);

      // Verify chart creation
      expect(mockPost).toHaveBeenNthCalledWith(1, '/charts', {
        name: 'Конверсия',
        report_id: 5,
        order: 1,
      });

      // Verify first parameter (integer)
      expect(mockPost).toHaveBeenNthCalledWith(2, '/charts/42/parameters', {
        mode_question_id: 10,
        color: '#FF5733',
        data_type: 'integer',
        metric_operation: 'average',
        metric_condition: null,
        is_hidden: false,
      });

      // Verify second parameter (multiple_choice)
      expect(mockPost).toHaveBeenNthCalledWith(3, '/charts/42/parameters', {
        mode_question_id: 15,
        color: '#4CAF50',
        data_type: 'multiple_choice',
        metric_operation: 'percentage_of_total',
        metric_condition: '["Успешно"]', // JSON array, NOT {"variants":["Успешно"]}
        is_hidden: false,
      });
    });
  });

  describe('updateChart - metric_condition format', () => {
    it('should update parameter metric_condition with JSON array when variants change', async () => {
      const mockPatch = vi.spyOn(apiClient, 'patchToApi') as Mock;
      mockPatch.mockResolvedValueOnce({}); // Chart name update
      mockPatch.mockResolvedValueOnce({}); // Parameter update

      const { result } = renderHook(() => useChartApi());

      const mockQuestions: ModeQuestion[] = [
        {
          id: 15,
          answer_type: 'multiple_choice',
          answer_options: ['Успешно', 'Отказ', 'Перезвонить'],
          report_id: 5,
          short_name: 'Результат',
          question_text: 'Результат',
          column_index: 3,
        },
      ];

      const parameters = [
        {
          id: 1,
          apiId: 102,
          selectedQuestionId: 15,
          color: '#4CAF50',
          aggregation: 'percentage_of_total',
          selectedVariants: ['Успешно', 'Перезвонить'], // Added variant
          isExpanded: false,
        },
      ];

      let success = false;

      await act(async () => {
        success = await result.current.updateChart(42, 'Конверсия', parameters, [], mockQuestions, [102], []);
      });

      expect(success).toBe(true);

      expect(mockPatch).toHaveBeenCalledWith('/charts/42/parameters/102', {
        mode_question_id: 15,
        color: '#4CAF50',
        data_type: 'multiple_choice',
        metric_operation: 'percentage_of_total',
        metric_condition: '["Успешно","Перезвонить"]', // Updated JSON array
        is_hidden: false,
      });
    });

    it('should skip parameter update if percentage_of_total has no variants', async () => {
      const mockPatch = vi.spyOn(apiClient, 'patchToApi') as Mock;
      mockPatch.mockResolvedValueOnce({}); // Chart name update

      const { result } = renderHook(() => useChartApi());

      const mockQuestions: ModeQuestion[] = [
        {
          id: 15,
          answer_type: 'multiple_choice',
          answer_options: ['Да', 'Нет'],
          report_id: 5,
          short_name: 'Результат',
          question_text: 'Результат',
          column_index: 3,
        },
      ];

      const parameters = [
        {
          id: 1,
          apiId: 102,
          selectedQuestionId: 15,
          color: '#4CAF50',
          aggregation: 'percentage_of_total',
          selectedVariants: [], // Empty - invalid for percentage_of_total
          isExpanded: false,
        },
      ];

      await act(async () => {
        await result.current.updateChart(42, 'Конверсия', parameters, [], mockQuestions, [102], []);
      });

      // Should only have chart name update, no parameter update
      const parameterCalls = mockPatch.mock.calls.filter((c) => c[0].includes('/parameters'));
      expect(parameterCalls).toHaveLength(0);
    });
  });

  describe('Error handling', () => {
    it('should return null if chartName is empty', async () => {
      const { result } = renderHook(() => useChartApi());

      let chartId: number | null = 0;

      await act(async () => {
        chartId = await result.current.createChart('', 5, [], [], [], 1);
      });

      expect(chartId).toBeNull();
      expect(result.current.error).toBe('Название графика не может быть пустым');
    });

    it('should return null if reportId is not set', async () => {
      const { result } = renderHook(() => useChartApi());

      let chartId: number | null = 0;

      await act(async () => {
        chartId = await result.current.createChart('Test Chart', 0, [], [], [], 1);
      });

      expect(chartId).toBeNull();
      expect(result.current.error).toBe('Не выбран отчёт');
    });

    it('should return null if no valid parameters', async () => {
      const { result } = renderHook(() => useChartApi());

      const parameters = [
        {
          id: 1,
          selectedQuestionId: null, // No question selected
          color: '#FF5733',
          aggregation: 'average',
          selectedVariants: [],
          isExpanded: false,
        },
      ];

      let chartId: number | null = 0;

      await act(async () => {
        chartId = await result.current.createChart('Test Chart', 5, parameters, [], [], 1);
      });

      expect(chartId).toBeNull();
      expect(result.current.error).toBe('Нет валидных параметров для создания графика');
    });
  });
});
