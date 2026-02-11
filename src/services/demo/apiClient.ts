/**
 * Демо-версия API клиента
 * Перенаправляет запросы к соответствующим демо-сервисам
 */

import { getDemoData, setDemoData, initDemoData, getSavedModeQuestions, saveModeQuestions, generateId } from './storageUtils';
import { fetchReports, fetchReportById, updateReport, patchReport, duplicateReport } from './reportsService';
import { fetchTasks, fetchDashboardTasks, fetchTaskById, createCallAnalyze, fetchIntegration, fetchIntegrationUsers, fetchTableSettings, fetchModeAnswersByIds } from './reportTasksService';
import { fetchUserData, fetchUserCompanies, fetchCompanyUsers } from './userService';
import { mockModeQuestions, generateChartDataPoints } from './mockData';
import { DEFAULT_FILTER_OPERATIONS } from '../../types/filters';
import { WIDGET_DEFAULTS, NUMBER_WIDGET_DEFAULTS } from '../../types/dashboard';

/** Список интеграций компании для профиля компании (GET /integrations?company_id=...) */
async function fetchCompanyIntegrationsList(
  _companyId: number,
  limit: number,
  offset: number
): Promise<{ total_count: number; count: number; items: any[]; integrations: any[] }> {
  initDemoData();
  const all = getDemoData<any[]>('demo_integrations') || [];
  const slice = all.slice(offset, offset + limit);
  const items = slice.map((i: any) => ({
    id: i.id,
    service_name: i.service_name ?? i.type,
    name: i.name ?? (i.service_name ?? i.type),
    active: i.active ?? true,
    account_id: i.account_id ?? null,
    user: i.user ?? undefined,
    company_id: _companyId,
  }));
  return {
    total_count: all.length,
    count: items.length,
    items,
    integrations: items,
  };
}

/**
 * Универсальная функция для выполнения запросов к API (демо-версия)
 */
export const apiRequest = async <T>(
  endpoint: string,
  method: string = 'GET',
  data?: any
): Promise<T> => {
  // Парсим endpoint и определяем, какой сервис использовать
  const urlParts = endpoint.split('?')[0].split('/').filter(p => p);
  
  console.log('[Demo API] apiRequest', { endpoint, method, urlParts, urlPartsLength: urlParts.length });
  
  // Обработка различных эндпоинтов
  if (endpoint.startsWith('/reports')) {
    if (method === 'GET') {
      // GET /reports?limit=...&offset=...&company_id=... (список отчетов)
      if (urlParts.length === 1 && urlParts[0] === 'reports') {
        const params = new URLSearchParams(endpoint.split('?')[1] || '');
        const limit = parseInt(params.get('limit') || '20');
        const offset = parseInt(params.get('offset') || '0');
        const companyId = params.get('company_id') || undefined;
        console.log('[Demo API] GET /reports - вызываем fetchReports', { limit, offset, companyId, urlParts });
        const result = await fetchReports(limit, offset, companyId);
        console.log('[Demo API] GET /reports - результат:', result);
        return result as T;
      } 
      // GET /reports/{id} (один отчет)
      else if (urlParts.length === 2 && urlParts[0] === 'reports') {
        const reportId = urlParts[1];
        return fetchReportById(reportId) as Promise<T>;
      }
    } else if (method === 'POST') {
      // POST /reports/{id}/duplicate
      if (urlParts.length === 3 && urlParts[0] === 'reports' && urlParts[2] === 'duplicate') {
        const reportId = parseInt(urlParts[1]);
        return duplicateReport(reportId) as Promise<T>;
      }
    } else if (method === 'PUT' && urlParts.length === 2 && urlParts[0] === 'reports') {
      // PUT /reports/{id}
      const reportId = parseInt(urlParts[1]);
      return updateReport(reportId, data) as Promise<T>;
    } else if (method === 'PATCH' && urlParts.length === 2 && urlParts[0] === 'reports') {
      // PATCH /reports/{id}
      const reportId = parseInt(urlParts[1]);
      return patchReport(reportId, data) as Promise<T>;
    }
  } else if (endpoint.startsWith('/tasks')) {
    if (method === 'GET') {
      const params = new URLSearchParams(endpoint.split('?')[1] || '');
      const reportId = parseInt(params.get('report_id') || '0');
      const limit = parseInt(params.get('limit') || '20');
      const offset = parseInt(params.get('offset') || '0');
      const showArchived = params.get('is_archived') === 'true';
      const source = (params.get('source') || 'main') as 'main' | 'dashboard';
      const viewId = params.get('table_settings_id') ? parseInt(params.get('table_settings_id')!) : null;
      
      if (source === 'dashboard') {
        return fetchDashboardTasks(reportId.toString(), limit, offset, showArchived) as Promise<T>;
      } else {
        const result = await fetchTasks({
          reportId,
          limit,
          offset,
          showArchived,
          source,
          viewId,
          isCurrentPlus: !viewId,
        });
        return { total_count: result.totalCount, items: result.tasks, tasks: result.tasks } as T;
      }
    } else if (method === 'POST') {
      // POST /tasks с temp_filters
      const params = new URLSearchParams(endpoint.split('?')[1] || '');
      const reportId = parseInt(params.get('report_id') || '0');
      const limit = parseInt(params.get('limit') || '20');
      const offset = parseInt(params.get('offset') || '0');
      const showArchived = params.get('is_archived') === 'true';
      const source = (params.get('source') || 'main') as 'main' | 'dashboard';
      
      const result = await fetchTasks({
        reportId,
        limit,
        offset,
        showArchived,
        source,
        tempFilters: data?.temp_filters || null,
      });
      return { total_count: result.totalCount, items: result.tasks, tasks: result.tasks } as T;
    } else if (urlParts.length === 3 && method === 'GET') {
      // GET /tasks/{id}
      const taskId = parseInt(urlParts[2]);
      return fetchTaskById(taskId) as Promise<T>;
    }
  } else if (endpoint.startsWith('/integrations')) {
    if (urlParts.length === 1 && method === 'GET') {
      // GET /integrations?company_id=...&limit=...&offset=... (список интеграций компании)
      const params = new URLSearchParams(endpoint.split('?')[1] || '');
      const companyId = parseInt(params.get('company_id') || '0');
      const limit = parseInt(params.get('limit') || '14');
      const offset = parseInt(params.get('offset') || '0');
      return fetchCompanyIntegrationsList(companyId, limit, offset) as Promise<T>;
    } else if (urlParts.length === 3 && method === 'GET') {
      // GET /integrations/{id}
      const integrationId = parseInt(urlParts[2]);
      return fetchIntegration(integrationId) as Promise<T>;
    } else if (urlParts.length === 4 && urlParts[3] === 'users' && method === 'GET') {
      // GET /integrations/{id}/users
      const integrationId = parseInt(urlParts[2]);
      return fetchIntegrationUsers(integrationId) as Promise<T>;
    } else if (urlParts.length === 1 && method === 'POST' && data) {
      // POST /integrations
      initDemoData();
      const list = getDemoData<any[]>('demo_integrations') || [];
      const newIntegration = {
        id: generateId(),
        service_name: data.service_name || data.type || 'bitrix24',
        name: data.name || data.service_name || 'Integration',
        active: true,
        account_id: data.account_id ?? null,
        company_id: data.company_id ?? 1,
        ...data,
      };
      list.push(newIntegration);
      setDemoData('demo_integrations', list);
      return newIntegration as T;
    } else if (urlParts.length === 3 && method === 'PUT' && data) {
      // PUT /integrations/{id}
      initDemoData();
      const list = getDemoData<any[]>('demo_integrations') || [];
      const id = parseInt(urlParts[2], 10);
      const idx = list.findIndex((i: any) => i.id === id);
      if (idx === -1) throw new Error('Интеграция не найдена');
      const updated = { ...list[idx], ...data };
      list[idx] = updated;
      setDemoData('demo_integrations', list);
      return updated as T;
    }
  } else if (endpoint.startsWith('/table_settings')) {
    if (method === 'GET') {
      const params = new URLSearchParams(endpoint.split('?')[1] || '');
      const reportId = parseInt(params.get('report_id') || '0');
      return fetchTableSettings(reportId) as Promise<T>;
    }
  } else if (endpoint.startsWith('/mode_answers')) {
    if (method === 'GET') {
      const params = new URLSearchParams(endpoint.split('?')[1] || '');
      const ids = params.get('ids')?.split(',') || [];
      return fetchModeAnswersByIds(ids) as Promise<T>;
    }
  } else if (endpoint.startsWith('/call_analyzes')) {
    if (method === 'POST') {
      // POST /call_analyzes
      const reportId = data.report_id?.toString() || '0';
      const callUrl = data.call_url || '';
      return createCallAnalyze(reportId, callUrl) as Promise<T>;
    }
  } else if (endpoint.startsWith('/mode_templates')) {
    if (method === 'POST') {
      // POST /mode_templates - создание шаблона (в демо-режиме просто возвращаем успех)
      return Promise.resolve({ id: Date.now(), ...data } as T);
    } else if (method === 'GET') {
      // GET /mode_templates - возвращаем пустой список
      return Promise.resolve({ total_count: 0, count: 0, items: [], templates: [] } as T);
    }
  } else if (endpoint.startsWith('/users')) {
    if (endpoint === '/users/me/' && method === 'GET') {
      return fetchUserData() as Promise<T>;
    } else if (endpoint.startsWith('/users/me/companies/') && method === 'GET') {
      return fetchUserCompanies() as Promise<T>;
    } else if (endpoint.startsWith('/users/') && method === 'GET') {
      const params = new URLSearchParams(endpoint.split('?')[1] || '');
      const companyId = parseInt(params.get('company_id') || '0');
      const limit = parseInt(params.get('limit') || '100');
      const offset = parseInt(params.get('offset') || '0');
      return fetchCompanyUsers(companyId, limit, offset) as Promise<T>;
    }
  } else if (endpoint.startsWith('/filter_operations') && method === 'GET') {
    return { result: DEFAULT_FILTER_OPERATIONS } as T;
  } else if (endpoint.startsWith('/mode_questions') && method === 'GET') {
    const params = new URLSearchParams(endpoint.split('?')[1] || '');
    const reportIdsParam = params.get('report_ids') || '';
    const reportIds = reportIdsParam.split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => !Number.isNaN(n));
    const limit = parseInt(params.get('limit') || '100', 10);
    initDemoData();
    const allQuestions: Array<{ id: number; mode_id: number; question: string; short_name: string; answer_type: string; answer_format: string | null; answer_options: string | null; editable: boolean; order_index: number }> = [];
    const seenIds = new Set<number>();
    for (const reportId of reportIds.length ? reportIds : [1]) {
      let batches = getSavedModeQuestions(reportId);
      if (!batches || !Array.isArray(batches) || batches.length === 0) {
        let fromMock = mockModeQuestions.filter((q: { report_id: number }) => q.report_id === reportId);
        if (fromMock.length === 0) {
          fromMock = mockModeQuestions.filter((q: { report_id: number }) => q.report_id === 1).map((q) => ({ ...q, report_id: reportId }));
        }
        if (fromMock.length > 0) {
          saveModeQuestions(reportId, fromMock);
          batches = fromMock;
        }
      }
      if (batches && Array.isArray(batches)) {
        batches.forEach((q: { id: number; short_name?: string; answer_type?: string; answer_format?: string | null; answer_options?: string | null; formula?: string; column_index?: number }, index: number) => {
          if (seenIds.has(q.id)) return;
          seenIds.add(q.id);
          allQuestions.push({
            id: q.id,
            mode_id: 1,
            question: q.formula || '',
            short_name: q.short_name || '',
            answer_type: q.answer_type || 'string',
            answer_format: q.answer_format ?? null,
            answer_options: q.answer_options ?? null,
            editable: true,
            order_index: q.column_index ?? index,
          });
        });
      }
    }
    const slice = allQuestions.slice(0, limit);
    return { items: slice, mode_questions: slice } as T;
  }
  if (endpoint.startsWith('/mode_questions')) {
    if (method === 'POST' && data) {
      const reportId = data.report_id != null ? parseInt(String(data.report_id), 10) : 1;
      initDemoData();
      let batches = getSavedModeQuestions(reportId) || [];
      if (batches.length === 0) {
        let fromMock = mockModeQuestions.filter((q: { report_id: number }) => q.report_id === reportId);
        if (fromMock.length === 0) {
          fromMock = mockModeQuestions.filter((q: { report_id: number }) => q.report_id === 1).map((q: any) => ({ ...q, report_id: reportId }));
        }
        if (fromMock.length > 0) {
          saveModeQuestions(reportId, fromMock);
          batches = fromMock;
        }
      }
      const newId = generateId();
      const newQ = {
        id: newId,
        report_id: reportId,
        mode_id: 1,
        formula: data.formula || data.question_text || '',
        short_name: data.short_name || '',
        answer_type: data.answer_type || 'string',
        answer_format: data.answer_format ?? null,
        answer_options: data.answer_options ?? null,
        editable: true,
        order_index: data.column_index ?? batches.length,
        column_index: data.column_index ?? batches.length,
        is_active: data.is_active !== undefined ? data.is_active : true,
      };
      batches = [...batches, newQ];
      saveModeQuestions(reportId, batches);
      return {
        id: newId,
        mode_id: 1,
        question: newQ.formula,
        short_name: newQ.short_name,
        answer_type: newQ.answer_type,
        answer_format: newQ.answer_format,
        answer_options: newQ.answer_options,
        editable: true,
        order_index: newQ.order_index,
      } as T;
    }
    if (method === 'PATCH' && urlParts.length === 2) {
      const questionId = parseInt(urlParts[1], 10);
      initDemoData();
      const reports = getDemoData<any[]>('demo_reports') || [];
      const reportIds = reports.length > 0 ? reports.map((r: any) => typeof r.id === 'number' ? r.id : parseInt(String(r.id), 10)) : [1];
      for (const reportId of reportIds) {
        const batches = getSavedModeQuestions(reportId);
        if (!batches || !Array.isArray(batches)) continue;
        const idx = batches.findIndex((q: any) => q.id === questionId);
        if (idx === -1) continue;
        const next = { ...batches[idx], ...(data || {}), is_active: data?.is_active !== undefined ? data.is_active : batches[idx].is_active };
        batches[idx] = next;
        saveModeQuestions(reportId, batches);
        return next as T;
      }
      return {} as T;
    }
  }
  if (endpoint.startsWith('/companies')) {
    initDemoData();
    const companies = getDemoData<any[]>('demo_companies') || [];
    if (urlParts.length === 1 && method === 'GET') {
      const params = new URLSearchParams(endpoint.split('?')[1] || '');
      const limit = parseInt(params.get('limit') || '500', 10);
      const offset = parseInt(params.get('offset') || '0', 10);
      const slice = companies.slice(offset, offset + limit);
      return { total_count: companies.length, count: slice.length, items: slice, companies: slice } as T;
    }
    if (urlParts.length === 2 && method === 'GET') {
      const id = parseInt(urlParts[1], 10);
      const company = companies.find((c: any) => c.id === id);
      if (!company) throw new Error('Company not found');
      return company as T;
    }
  }
  if (endpoint.startsWith('/table_settings') && urlParts.length === 3 && urlParts[2] === 'filters' && method === 'GET') {
    const viewId = urlParts[1];
    initDemoData();
    const filters = getDemoData<any[]>(`demo_table_settings_filters_${viewId}`) || [];
    return filters as T;
  }
  if (endpoint.startsWith('/upload_files') && method === 'POST') {
    const fileUrl = `demo://upload/${generateId()}`;
    return { id: String(generateId()), url: fileUrl } as T;
  }
  if (endpoint.includes('/crm/bitrix24/pipelines_and_statuses/') && method === 'GET') {
    const mockPipelinesArray = [
      { id: 1, name: 'Входящие', stages: [{ ID: 1, NAME: 'Новая' }, { ID: 2, NAME: 'В работе' }] },
      { id: 2, name: 'Исходящие', stages: [{ ID: 1, NAME: 'Завершена' }] },
    ];
    return mockPipelinesArray as T;
  }
  if (endpoint.startsWith('/summarizations')) {
    if (urlParts.length === 1 && urlParts[0] === 'summarizations' && method === 'GET') {
      const params = new URLSearchParams(endpoint.split('?')[1] || '');
      const limit = parseInt(params.get('limit') || '20', 10);
      const offset = parseInt(params.get('offset') || '0', 10);
      const status = params.get('status') || undefined;
      initDemoData();
      let list = getDemoData<any[]>('demo_summarizations') || [];
      if (status) {
        list = list.filter((s: { status?: string }) => s.status === status);
      }
      const total_count = list.length;
      const page = list.slice(offset, offset + limit);
      const items = page.map((s: Record<string, unknown>) => ({
        id: typeof s.id === 'string' ? parseInt(s.id, 10) : s.id,
        created_at: s.created_at || s.date || new Date().toISOString(),
        name: s.name,
        report_id: s.report_id,
        created_by_id: 1,
        period_start: s.period_start,
        period_end: s.period_end,
        user_prompt: s.user_prompt ?? s.prompt,
        summary_text: s.summary_text ?? s.text ?? '',
        status: s.status || 'completed',
        error_message: s.error_message ?? null,
        tasks_count: s.tasks_count ?? s.count ?? 0,
        filters: s.filters || [],
        mode_question_ids: s.mode_question_ids,
        report_name: s.report_name,
        integration: s.integration,
      }));
      return { total_count, count: items.length, items } as T;
    }
    if (urlParts.length === 2 && urlParts[0] === 'summarizations' && urlParts[1] === 'estimate_cost' && method === 'POST') {
      const tasks_count = typeof data?.tasks_count === 'number' ? data.tasks_count : (data?.mode_question_ids?.length ? 10 : 5);
      return {
        min_cost: tasks_count * 0.5,
        max_cost: tasks_count * 1.2,
        input_tokens: tasks_count * 100,
        tasks_count,
      } as T;
    }
    if (urlParts.length === 1 && urlParts[0] === 'summarizations' && method === 'POST') {
      initDemoData();
      const list = getDemoData<any[]>('demo_summarizations') || [];
      const id = generateId();
      const now = new Date().toISOString();
      const summaryText = `## ${data.name || 'Саммаризация'}\n\nКраткая сводка по запросу: *${(data.user_prompt || '').slice(0, 100)}*`;
      const newItem = {
        id: String(id),
        created_at: now,
        updated_at: now,
        name: data.name,
        report_id: data.report_id,
        period_start: data.period_start,
        period_end: data.period_end,
        user_prompt: data.user_prompt,
        summary_text: summaryText,
        status: 'completed',
        error_message: null,
        tasks_count: data.mode_question_ids?.length ? 8 : 5,
        filters: data.filters || [],
        mode_question_ids: data.mode_question_ids || [],
      };
      list.push(newItem);
      setDemoData('demo_summarizations', list);
      return {
        id: typeof newItem.id === 'string' ? parseInt(newItem.id, 10) : newItem.id,
        name: newItem.name,
        report_id: newItem.report_id,
        period_start: newItem.period_start,
        period_end: newItem.period_end,
        user_prompt: newItem.user_prompt,
        mode_question_ids: newItem.mode_question_ids,
        filters: newItem.filters,
        created_at: newItem.created_at,
        updated_at: newItem.updated_at,
      } as T;
    }
    if (urlParts.length === 3 && urlParts[0] === 'summarizations' && urlParts[2] === 'tasks' && method === 'GET') {
      const summarizationId = parseInt(urlParts[1], 10);
      const params = new URLSearchParams(endpoint.split('?')[1] || '');
      const limit = parseInt(params.get('limit') || '20', 10);
      const offset = parseInt(params.get('offset') || '0', 10);
      initDemoData();
      const summarizations = getDemoData<any[]>('demo_summarizations') || [];
      const summarization = summarizations.find((s: { id?: string | number }) => String(s.id) === String(summarizationId) || s.id === summarizationId);
      if (!summarization) {
        return { items: [], total_count: 0 } as T;
      }
      const reportId = summarization.report_id;
      const tasks = getDemoData<any[]>('demo_tasks') || [];
      const filtered = tasks.filter((t: { report_id?: number; status?: string }) => t.report_id === reportId && t.status === 'done');
      const page = filtered.slice(offset, offset + limit);
      return { items: page, total_count: filtered.length } as T;
    }
  } else if (endpoint.startsWith('/dashboards')) {
    initDemoData();
    let dashboards = getDemoData<any[]>('demo_dashboards') || [];
    let widgets = getDemoData<any[]>('demo_dashboard_widgets') || [];

    // GET /dashboards?company_id=&limit=&offset=
    if (urlParts.length === 1 && urlParts[0] === 'dashboards' && method === 'GET') {
      const params = new URLSearchParams(endpoint.split('?')[1] || '');
      const companyId = params.get('company_id') ? parseInt(params.get('company_id')!, 10) : undefined;
      const limit = parseInt(params.get('limit') || '100', 10);
      const offset = parseInt(params.get('offset') || '0', 10);
      const filtered = companyId != null ? dashboards.filter((d: { company_id: number }) => d.company_id === companyId) : dashboards;
      const total_count = filtered.length;
      const items = filtered.slice(offset, offset + limit);
      return { total_count, count: items.length, items } as T;
    }

    // POST /dashboards
    if (urlParts.length === 1 && urlParts[0] === 'dashboards' && method === 'POST') {
      const newDashboard = {
        id: generateId(),
        created: new Date().toISOString(),
        company_id: data.company_id,
        name: data.name,
        created_by_id: null,
      };
      dashboards = [...dashboards, newDashboard];
      setDemoData('demo_dashboards', dashboards);
      return newDashboard as T;
    }

    // GET /dashboards/:id
    if (urlParts.length === 2 && urlParts[0] === 'dashboards' && method === 'GET') {
      const id = parseInt(urlParts[1], 10);
      const dashboard = dashboards.find((d: { id: number }) => d.id === id);
      if (!dashboard) {
        throw new Error('Дашборд не найден');
      }
      return dashboard as T;
    }

    // PUT /dashboards/:id
    if (urlParts.length === 2 && urlParts[0] === 'dashboards' && method === 'PUT') {
      const id = parseInt(urlParts[1], 10);
      const idx = dashboards.findIndex((d: { id: number }) => d.id === id);
      if (idx === -1) throw new Error('Дашборд не найден');
      const updated = { ...dashboards[idx], name: data.name };
      dashboards = [...dashboards];
      dashboards[idx] = updated;
      setDemoData('demo_dashboards', dashboards);
      return updated as T;
    }

    // DELETE /dashboards/:id
    if (urlParts.length === 2 && urlParts[0] === 'dashboards' && method === 'DELETE') {
      const id = parseInt(urlParts[1], 10);
      const deletedCount = widgets.filter((w: { dashboard_id: number }) => w.dashboard_id === id).length;
      dashboards = dashboards.filter((d: { id: number }) => d.id !== id);
      widgets = widgets.filter((w: { dashboard_id: number }) => w.dashboard_id !== id);
      setDemoData('demo_dashboards', dashboards);
      setDemoData('demo_dashboard_widgets', widgets);
      return { dashboard: id, widgets: deletedCount } as T;
    }

    // GET /dashboards/:id/widgets
    if (urlParts.length === 3 && urlParts[0] === 'dashboards' && urlParts[2] === 'widgets' && method === 'GET') {
      const dashboardId = parseInt(urlParts[1], 10);
      const list = widgets.filter((w: { dashboard_id: number }) => w.dashboard_id === dashboardId);
      return list as T;
    }

    // POST /dashboards/:id/widgets
    if (urlParts.length === 3 && urlParts[0] === 'dashboards' && urlParts[2] === 'widgets' && method === 'POST') {
      const dashboardId = parseInt(urlParts[1], 10);
      const x = data.x ?? 0;
      const y = data.y ?? 0;
      const w = data.w ?? (data.widget_type === 'number' ? NUMBER_WIDGET_DEFAULTS.DEFAULT_W : WIDGET_DEFAULTS.DEFAULT_W);
      const h = data.h ?? (data.widget_type === 'number' ? NUMBER_WIDGET_DEFAULTS.DEFAULT_H : WIDGET_DEFAULTS.DEFAULT_H);
      const newWidget = {
        id: generateId(),
        dashboard_id: dashboardId,
        widget_type: data.widget_type,
        widget_ref_id: data.widget_ref_id ?? null,
        config: data.config ?? null,
        x,
        y,
        w,
        h,
      };
      widgets = [...widgets, newWidget];
      setDemoData('demo_dashboard_widgets', widgets);
      return newWidget as T;
    }

    // PUT /dashboards/:id/widgets (batch layout)
    if (urlParts.length === 3 && urlParts[0] === 'dashboards' && urlParts[2] === 'widgets' && method === 'PUT') {
      const dashboardId = parseInt(urlParts[1], 10);
      const updates = (data?.widgets || []) as Array<{ id: number; x: number; y: number; w: number; h: number }>;
      const byId = new Map(updates.map(u => [u.id, u]));
      widgets = widgets.map((w: { id: number; dashboard_id: number; x: number; y: number; w: number; h: number }) => {
        if (w.dashboard_id !== dashboardId) return w;
        const u = byId.get(w.id);
        if (!u) return w;
        return { ...w, x: u.x, y: u.y, w: u.w, h: u.h };
      });
      setDemoData('demo_dashboard_widgets', widgets);
      const list = widgets.filter((w: { dashboard_id: number }) => w.dashboard_id === dashboardId);
      return list as T;
    }

    // DELETE /dashboards/:id/widgets/:widgetId
    if (urlParts.length === 4 && urlParts[0] === 'dashboards' && urlParts[2] === 'widgets' && method === 'DELETE') {
      const widgetId = parseInt(urlParts[3], 10);
      widgets = widgets.filter((w: { id: number }) => w.id !== widgetId);
      setDemoData('demo_dashboard_widgets', widgets);
      return { widget: widgetId } as T;
    }

    // PUT /dashboards/:id/widgets/:widgetId (update number widget)
    if (urlParts.length === 4 && urlParts[0] === 'dashboards' && urlParts[2] === 'widgets' && method === 'PUT') {
      const widgetId = parseInt(urlParts[3], 10);
      const idx = widgets.findIndex((w: { id: number }) => w.id === widgetId);
      if (idx === -1) throw new Error('Виджет не найден');
      const prev = widgets[idx];
      const updated = {
        ...prev,
        config: prev.widget_type === 'number' && prev.config
          ? {
              ...prev.config,
              title: data.title ?? prev.config.title,
              mode_question_id: data.mode_question_id ?? prev.config.mode_question_id,
              data_type: data.data_type ?? prev.config.data_type,
              metric_operation: data.metric_operation ?? prev.config.metric_operation,
              metric_condition: data.metric_condition !== undefined ? data.metric_condition : prev.config.metric_condition,
            }
          : prev.config,
      };
      widgets = [...widgets];
      widgets[idx] = updated;
      setDemoData('demo_dashboard_widgets', widgets);
      return updated as T;
    }
  } else if (endpoint.startsWith('/charts_options') && method === 'GET') {
    const metrics_options = {
      integer: [
        { operation: 'average', display_name: 'Среднее' },
        { operation: 'max', display_name: 'Макс' },
        { operation: 'min', display_name: 'Мин' },
        { operation: 'sum', display_name: 'Сумма' },
        { operation: 'count', display_name: 'Кол-во элементов' },
      ],
      percent: [
        { operation: 'average', display_name: 'Среднее' },
        { operation: 'max', display_name: 'Макс' },
        { operation: 'min', display_name: 'Мин' },
        { operation: 'count', display_name: 'Кол-во элементов' },
      ],
      multiple_choice: [
        { operation: 'count', display_name: 'Кол-во элементов' },
        { operation: 'percentage_of_total', display_name: '% от общего числа' },
      ],
    };
    return { result: { metrics_options } } as T;
  } else if (endpoint.startsWith('/charts')) {
    initDemoData();
    let charts = getDemoData<any[]>('demo_charts') || [];
    let chartParams = getDemoData<any[]>('demo_chart_parameters') || [];
    let chartFilters = getDemoData<any[]>('demo_chart_filters') || [];

    // GET /charts?report_ids=...&company_id=...&limit=&offset=
    if (urlParts.length === 1 && urlParts[0] === 'charts' && method === 'GET') {
      const params = new URLSearchParams(endpoint.split('?')[1] || '');
      const reportIdsParam = params.get('report_ids');
      const limit = parseInt(params.get('limit') || '100', 10);
      const offset = parseInt(params.get('offset') || '0', 10);
      let filtered = charts;
      if (reportIdsParam) {
        const ids = reportIdsParam.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !Number.isNaN(n));
        if (ids.length) filtered = charts.filter((c: { report_id: number }) => ids.includes(c.report_id));
      }
      const total_count = filtered.length;
      const items = filtered.slice(offset, offset + limit);
      return { total_count, count: items.length, items } as T;
    }

    // POST /charts
    if (urlParts.length === 1 && urlParts[0] === 'charts' && method === 'POST') {
      const newChart = {
        id: generateId(),
        created: new Date().toISOString(),
        report_id: data.report_id,
        name: data.name,
        order: data.order ?? 1,
      };
      charts = [...charts, newChart];
      setDemoData('demo_charts', charts);
      return newChart as T;
    }

    // GET /charts/:id
    if (urlParts.length === 2 && urlParts[0] === 'charts' && method === 'GET') {
      const id = parseInt(urlParts[1], 10);
      const chart = charts.find((c: { id: number }) => c.id === id);
      if (!chart) throw new Error('График не найден');
      return chart as T;
    }

    // PATCH /charts/:id
    if (urlParts.length === 2 && urlParts[0] === 'charts' && method === 'PATCH') {
      const id = parseInt(urlParts[1], 10);
      const idx = charts.findIndex((c: { id: number }) => c.id === id);
      if (idx === -1) throw new Error('График не найден');
      const updated = { ...charts[idx], ...(data && { name: data.name, order: data.order }) };
      charts = [...charts];
      charts[idx] = updated;
      setDemoData('demo_charts', charts);
      return updated as T;
    }

    // DELETE /charts/:id
    if (urlParts.length === 2 && urlParts[0] === 'charts' && method === 'DELETE') {
      const id = parseInt(urlParts[1], 10);
      const paramCount = chartParams.filter((p: { chart_id: number }) => p.chart_id === id).length;
      const filterCount = chartFilters.filter((f: { chart_id?: number }) => f.chart_id === id).length;
      charts = charts.filter((c: { id: number }) => c.id !== id);
      chartParams = chartParams.filter((p: { chart_id: number }) => p.chart_id !== id);
      chartFilters = chartFilters.filter((f: { chart_id?: number }) => f.chart_id !== id);
      setDemoData('demo_charts', charts);
      setDemoData('demo_chart_parameters', chartParams);
      setDemoData('demo_chart_filters', chartFilters);
      return { chart: id, parameters: paramCount, filters: filterCount } as T;
    }

    const chartId = urlParts.length >= 2 ? parseInt(urlParts[1], 10) : null;

    // GET /charts/:id/parameters
    if (urlParts.length === 3 && urlParts[2] === 'parameters' && method === 'GET') {
      const list = chartParams.filter((p: { chart_id: number }) => p.chart_id === chartId);
      return list as T;
    }

    // POST /charts/:id/parameters
    if (urlParts.length === 3 && urlParts[2] === 'parameters' && method === 'POST') {
      const newParam = {
        id: generateId(),
        chart_id: chartId!,
        mode_question_id: data.mode_question_id,
        color: data.color ?? '#4CAF50',
        data_type: data.data_type,
        metric_operation: data.metric_operation,
        metric_condition: data.metric_condition ?? null,
        is_hidden: data.is_hidden ?? false,
      };
      chartParams = [...chartParams, newParam];
      setDemoData('demo_chart_parameters', chartParams);
      return newParam as T;
    }

    // PATCH /charts/:id/parameters/:paramId
    if (urlParts.length === 4 && urlParts[2] === 'parameters' && method === 'PATCH') {
      const paramId = parseInt(urlParts[3], 10);
      const idx = chartParams.findIndex((p: { id: number; chart_id: number }) => p.id === paramId && p.chart_id === chartId);
      if (idx === -1) throw new Error('Параметр не найден');
      const updated = { ...chartParams[idx], ...data };
      chartParams = [...chartParams];
      chartParams[idx] = updated;
      setDemoData('demo_chart_parameters', chartParams);
      return updated as T;
    }

    // DELETE /charts/:id/parameters/:paramId
    if (urlParts.length === 4 && urlParts[2] === 'parameters' && method === 'DELETE') {
      const paramId = parseInt(urlParts[3], 10);
      chartParams = chartParams.filter((p: { id: number }) => p.id !== paramId);
      setDemoData('demo_chart_parameters', chartParams);
      return { parameter: paramId } as T;
    }

    // GET /charts/:id/filters
    if (urlParts.length === 3 && urlParts[2] === 'filters' && method === 'GET') {
      const list = chartFilters.filter((f: { chart_id?: number }) => f.chart_id === chartId);
      return list as T;
    }

    // POST /charts/:id/filters
    if (urlParts.length === 3 && urlParts[2] === 'filters' && method === 'POST') {
      const newFilter = {
        id: generateId(),
        chart_id: chartId!,
        mode_question_id: data.mode_question_id,
        operation: data.operation,
        value: data.value,
      };
      chartFilters = [...chartFilters, newFilter];
      setDemoData('demo_chart_filters', chartFilters);
      return newFilter as T;
    }

    // PUT /charts/:id/filters/:filterId
    if (urlParts.length === 4 && urlParts[2] === 'filters' && method === 'PUT') {
      const filterId = parseInt(urlParts[3], 10);
      const idx = chartFilters.findIndex((f: { id: number; chart_id?: number }) => f.id === filterId && f.chart_id === chartId);
      if (idx === -1) throw new Error('Фильтр не найден');
      const updated = { ...chartFilters[idx], mode_question_id: data.mode_question_id, operation: data.operation, value: data.value };
      chartFilters = [...chartFilters];
      chartFilters[idx] = updated;
      setDemoData('demo_chart_filters', chartFilters);
      return updated as T;
    }

    // DELETE /charts/:id/filters/:filterId
    if (urlParts.length === 4 && urlParts[2] === 'filters' && method === 'DELETE') {
      const filterId = parseInt(urlParts[3], 10);
      chartFilters = chartFilters.filter((f: { id: number }) => f.id !== filterId);
      setDemoData('demo_chart_filters', chartFilters);
      return { filter: filterId } as T;
    }

    // GET /charts/:id/data?from_date=&to_date=
    if (urlParts.length === 3 && urlParts[2] === 'data' && method === 'GET') {
      const params = new URLSearchParams(endpoint.split('?')[1] || '');
      const from_date = params.get('from_date') || '';
      const to_date = params.get('to_date') || '';
      const chart = charts.find((c: { id: number }) => c.id === chartId);
      if (!chart) throw new Error('График не найден');
      const paramsList = chartParams.filter((p: { chart_id: number }) => p.chart_id === chartId);
      const parameters = paramsList.map((p: any) => {
        const dataPoints = p.is_hidden ? null : generateChartDataPoints(from_date, to_date, p.data_type || 'integer', p.metric_operation || 'average');
        return { ...p, data: dataPoints };
      });
      return { chart, parameters, from_date, to_date } as T;
    }

    // GET /charts/:id/point-tasks
    if (urlParts.length === 3 && urlParts[2] === 'point-tasks' && method === 'GET') {
      const params = new URLSearchParams(endpoint.split('?')[1] || '');
      const limit = parseInt(params.get('limit') || '50', 10);
      const offset = parseInt(params.get('offset') || '0', 10);
      const tasks = getDemoData<any[]>('demo_tasks') || [];
      const filtered = tasks.filter((t: { status?: string }) => t.status === 'done').slice(offset, offset + limit);
      return { total_count: filtered.length, count: filtered.length, items: filtered } as T;
    }
  } else if (endpoint.startsWith('/metrics/value') || endpoint.startsWith('/metrics/value?')) {
    // GET /metrics/value?...
    if (method === 'GET') {
      return { value: 75.5, tasks_count: 120 } as T;
    }
  }

  // Если не удалось определить endpoint, возвращаем пустой объект
  console.warn(`[Demo API] Неизвестный endpoint: ${endpoint} ${method}`);
  return {} as T;
};

/**
 * GET запрос
 */
export const getFromApi = <T>(endpoint: string): Promise<T> => {
  return apiRequest<T>(endpoint, 'GET');
};

/**
 * POST запрос
 */
export const postToApi = <T>(endpoint: string, data: any): Promise<T> => {
  return apiRequest<T>(endpoint, 'POST', data);
};

/**
 * PUT запрос
 */
export const putToApi = <T>(endpoint: string, data: any): Promise<T> => {
  return apiRequest<T>(endpoint, 'PUT', data);
};

/**
 * PATCH запрос
 */
export const patchToApi = <T>(endpoint: string, data: any): Promise<T> => {
  return apiRequest<T>(endpoint, 'PATCH', data);
};

/**
 * DELETE запрос
 */
export const deleteFromApi = <T>(endpoint: string): Promise<T> => {
  return apiRequest<T>(endpoint, 'DELETE');
};

/**
 * Старые методы для обратной совместимости (используются в apiConfig.ts)
 */
export const get = async (_url: string): Promise<any> => {
  // В демо-режиме просто возвращаем пустой объект
  return {};
};

export const post = async (_url: string, data: any): Promise<any> => {
  // В демо-режиме просто возвращаем данные
  return data || {};
};

export const put = async (_url: string, data: any): Promise<any> => {
  // В демо-режиме просто возвращаем данные
  return data || {};
};

export const del = async (_url: string): Promise<any> => {
  // В демо-режиме просто возвращаем пустой объект
  return {};
};

/**
 * Проверка наличия токена
 */
export const hasToken = (): boolean => {
  return !!localStorage.getItem('accessToken');
};

/**
 * Обработчик ошибок авторизации (в демо-режиме не используется)
 */
export const handleAuthError = (message?: string): void => {
  console.warn('[Demo API] Auth error:', message);
};

/**
 * Установка обработчика ошибок авторизации (в демо-режиме не используется)
 */
export const setAuthErrorHandler = (_handler: (message?: string) => void): void => {
  // В демо-режиме не используется
};
