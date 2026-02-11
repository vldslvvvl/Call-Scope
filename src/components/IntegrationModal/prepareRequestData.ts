/**
 * Prepares request data for creating integrations.
 * This module is extracted for testability - API field mappings are critical
 * and must match the backend schema exactly.
 */

import {
  IntegrationServiceName,
  IntegrationFormData,
  CreateIntegrationRequest,
} from './types';

// Константа с адресом для перенаправления в Telegram
const TELEGRAM_BOT_REDIRECT_URI = 'https://t.me/speechka_ai_bot';

/**
 * Prepares request data for the integrations API endpoint.
 *
 * IMPORTANT: Field mappings must match backend API schema exactly!
 * See docs/API_INTEGRATIONS_FIELDS.md for reference.
 *
 * @param serviceName - The integration service type
 * @param formData - Form data from the UI
 * @param companyId - Company ID for the integration
 * @returns Request data object ready for API submission
 */
export function prepareRequestData(
  serviceName: IntegrationServiceName,
  formData: IntegrationFormData,
  companyId: number | undefined
): CreateIntegrationRequest | null {
  switch (serviceName) {
    case 'amocrm':
      return {
        service_name: 'amocrm',
        account_id: formData.accountId || 0,
        company_id: companyId,
        data: {
          access: {
            client_secret: formData.secretKey,
            code: formData.authCode,
            client_id: formData.integrationId,
            redirect_uri: TELEGRAM_BOT_REDIRECT_URI,
            subdomain: formData.subdomain,
          },
        },
      };

    case 'bitrix24':
      // NOTE: application_token is OPTIONAL, webhook_url is required
      // DO NOT add redirect_uri - it's not used for Bitrix24
      return {
        service_name: 'bitrix24',
        account_id: formData.domain || '',
        company_id: companyId,
        data: {
          access: {
            webhook_url: formData.webhook,
            ...(formData.appToken && { application_token: formData.appToken }),
          },
        },
      };

    case 'beeline':
      // IMPORTANT: API expects "token", NOT "api_token"
      return {
        service_name: 'beeline',
        account_id: formData.accountId || '',
        company_id: companyId,
        data: {
          access: {
            token: formData.apiKey,
          },
        },
      };

    case 'sipuni':
      // IMPORTANT: API expects "application_token", NOT "api_token"
      return {
        service_name: 'sipuni',
        account_id: formData.accountId || '',
        company_id: companyId,
        data: {
          access: {
            application_token: formData.apiKey,
          },
        },
      };

    case 'mango':
      return {
        type: 'create_integration',
        service_name: 'mango',
        account_id: formData.accountId || '',
        company_id: companyId,
        data: {
          access: {
            api_key: formData.apiKey,
            api_salt: formData.apiSalt,
          },
        },
      };

    case 'zoom':
      return {
        type: 'create_integration',
        service_name: 'zoom',
        account_id: formData.accountId || '',
        company_id: companyId,
        data: {
          access: {
            client_id: formData.clientId,
            client_secret: formData.clientSecret,
            account_id: formData.zoomAccountId,
          },
        },
      };

    case 'onlinepbx':
      // NOTE: DO NOT include api_key_id - it's not used
      return {
        type: 'create_integration',
        service_name: 'onlinepbx',
        account_id: formData.domain || '',
        company_id: companyId,
        data: {
          access: {
            domain: formData.domain,
            api_key: formData.apiKey,
          },
        },
      };

    case 'custom':
      return {
        service_name: 'custom',
        account_id: formData.accountId || '',
        company_id: companyId,
        data: {
          access: {
            client_secret: formData.apiKey,
          },
        },
      };

    default:
      return null;
  }
}
