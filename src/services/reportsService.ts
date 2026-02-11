import { apiRequest, getFromApi } from './apiClient';
import type { ReportFullResponse, ReportFullParams, ReportFullRequestBody } from '../types/report';

export const fetchReportFull = async (
  reportId: number,
  params?: ReportFullParams,
  body?: ReportFullRequestBody
): Promise<ReportFullResponse> => {
  const queryParams = new URLSearchParams();

  if (params?.table_settings_id != null) {
    queryParams.append('table_settings_id', params.table_settings_id.toString());
  }
  if (params?.limit !== undefined) {
    queryParams.append('limit', params.limit.toString());
  }
  if (params?.offset !== undefined) {
    queryParams.append('offset', params.offset.toString());
  }
  if (params?.status) {
    queryParams.append('status', params.status);
  }
  if (params?.is_archived !== undefined) {
    queryParams.append('is_archived', params.is_archived.toString());
  }
  if (params?.source != null) {
    queryParams.append('source', params.source);
  }
  // Chart mode: filter by Task.created
  if (params?.created_from) {
    queryParams.append('created_from', params.created_from);
  }
  if (params?.created_to) {
    queryParams.append('created_to', params.created_to);
  }

  const queryString = queryParams.toString();
  const endpoint = `/reports/${reportId}/full${queryString ? `?${queryString}` : ''}`;

  // POST if body is provided (chart mode), GET otherwise
  // Note: Even empty temp_filters should use POST to avoid applying view filters
  if (body) {
    return apiRequest<ReportFullResponse>(endpoint, 'POST', body);
  }

  return getFromApi<ReportFullResponse>(endpoint);
};
