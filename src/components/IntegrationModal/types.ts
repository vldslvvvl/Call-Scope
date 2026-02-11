/**
 * Types for Integration Modal
 */

export type IntegrationServiceName =
  | 'bitrix24'
  | 'amocrm'
  | 'beeline'
  | 'sipuni'
  | 'mango'
  | 'zoom'
  | 'onlinepbx'
  | 'custom';

export interface IntegrationFormData {
  accountId?: string;
  apiKey?: string;
  apiSalt?: string;
  domain?: string;
  webhook?: string;
  appToken?: string;
  secretKey?: string;
  integrationId?: string;
  authCode?: string;
  subdomain?: string;
  clientId?: string;
  clientSecret?: string;
  zoomAccountId?: string;
  companyId?: string;
}

export interface IntegrationAccessData {
  [key: string]: unknown;
}

export interface CreateIntegrationRequest {
  service_name: IntegrationServiceName;
  account_id: string | number;
  company_id?: number;
  type?: string;
  data: {
    access: IntegrationAccessData;
  };
}
