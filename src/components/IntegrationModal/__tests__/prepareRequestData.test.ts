/**
 * Unit tests for prepareRequestData function.
 *
 * These tests verify that API field mappings match the backend schema.
 * If any of these tests fail, it means the frontend is sending incorrect
 * field names to the backend API.
 *
 * Reference: docs/API_INTEGRATIONS_FIELDS.md
 */

import { describe, it, expect } from 'vitest';
import { prepareRequestData } from '../prepareRequestData';

describe('prepareRequestData', () => {
  const COMPANY_ID = 123;

  describe('Bitrix24', () => {
    it('should use webhook_url field (not webhook)', () => {
      const result = prepareRequestData(
        'bitrix24',
        {
          domain: 'test.bitrix24.ru',
          webhook: 'https://test.bitrix24.ru/rest/1/xxx/',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.data.access).toHaveProperty('webhook_url');
      expect(result!.data.access.webhook_url).toBe('https://test.bitrix24.ru/rest/1/xxx/');
    });

    it('should NOT include redirect_uri field', () => {
      const result = prepareRequestData(
        'bitrix24',
        {
          domain: 'test.bitrix24.ru',
          webhook: 'https://test.bitrix24.ru/rest/1/xxx/',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.data.access).not.toHaveProperty('redirect_uri');
    });

    it('should make application_token optional (not required)', () => {
      // Without appToken - should still work
      const resultWithout = prepareRequestData(
        'bitrix24',
        {
          domain: 'test.bitrix24.ru',
          webhook: 'https://test.bitrix24.ru/rest/1/xxx/',
        },
        COMPANY_ID
      );

      expect(resultWithout).not.toBeNull();
      expect(resultWithout!.data.access).not.toHaveProperty('application_token');

      // With appToken - should include it
      const resultWith = prepareRequestData(
        'bitrix24',
        {
          domain: 'test.bitrix24.ru',
          webhook: 'https://test.bitrix24.ru/rest/1/xxx/',
          appToken: 'test-token',
        },
        COMPANY_ID
      );

      expect(resultWith).not.toBeNull();
      expect(resultWith!.data.access).toHaveProperty('application_token');
      expect(resultWith!.data.access.application_token).toBe('test-token');
    });

    it('should use domain as account_id', () => {
      const result = prepareRequestData(
        'bitrix24',
        {
          domain: 'mycompany.bitrix24.ru',
          webhook: 'https://mycompany.bitrix24.ru/rest/1/xxx/',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.account_id).toBe('mycompany.bitrix24.ru');
    });
  });

  describe('Beeline', () => {
    it('should use "token" field (NOT "api_token")', () => {
      const result = prepareRequestData(
        'beeline',
        {
          accountId: 'cid_123',
          apiKey: 'test-api-key',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.data.access).toHaveProperty('token');
      expect(result!.data.access.token).toBe('test-api-key');
      expect(result!.data.access).not.toHaveProperty('api_token');
    });

    it('should NOT include apiSalt field', () => {
      const result = prepareRequestData(
        'beeline',
        {
          accountId: 'cid_123',
          apiKey: 'test-api-key',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.data.access).not.toHaveProperty('api_salt');
      expect(result!.data.access).not.toHaveProperty('apiSalt');
    });
  });

  describe('Sipuni', () => {
    it('should use "application_token" field (NOT "api_token")', () => {
      const result = prepareRequestData(
        'sipuni',
        {
          accountId: 'cid_123',
          apiKey: 'test-api-key',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.data.access).toHaveProperty('application_token');
      expect(result!.data.access.application_token).toBe('test-api-key');
      expect(result!.data.access).not.toHaveProperty('api_token');
    });

    it('should NOT include apiSalt field', () => {
      const result = prepareRequestData(
        'sipuni',
        {
          accountId: 'cid_123',
          apiKey: 'test-api-key',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.data.access).not.toHaveProperty('api_salt');
      expect(result!.data.access).not.toHaveProperty('apiSalt');
    });

    it('should use provided accountId as account_id', () => {
      const result = prepareRequestData(
        'sipuni',
        {
          accountId: 'sipuni-account-123',
          apiKey: 'test-api-key',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.account_id).toBe('sipuni-account-123');
    });
  });

  describe('OnlinePBX', () => {
    it('should NOT include api_key_id field', () => {
      const result = prepareRequestData(
        'onlinepbx',
        {
          domain: 'test.onpbx.ru',
          apiKey: 'test-key',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.data.access).not.toHaveProperty('api_key_id');
    });

    it('should include domain and api_key fields', () => {
      const result = prepareRequestData(
        'onlinepbx',
        {
          domain: 'test.onpbx.ru',
          apiKey: 'test-key',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.data.access).toHaveProperty('domain');
      expect(result!.data.access.domain).toBe('test.onpbx.ru');
      expect(result!.data.access).toHaveProperty('api_key');
      expect(result!.data.access.api_key).toBe('test-key');
    });

    it('should use domain as account_id', () => {
      const result = prepareRequestData(
        'onlinepbx',
        {
          domain: 'mycompany.onpbx.ru',
          apiKey: 'test-key',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.account_id).toBe('mycompany.onpbx.ru');
    });

    it('should include type: create_integration', () => {
      const result = prepareRequestData(
        'onlinepbx',
        {
          domain: 'test.onpbx.ru',
          apiKey: 'test-key',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.type).toBe('create_integration');
    });
  });

  describe('Mango', () => {
    it('should include api_key and api_salt fields', () => {
      const result = prepareRequestData(
        'mango',
        {
          accountId: 'cid_123',
          apiKey: 'test-key',
          apiSalt: 'test-salt',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.data.access).toHaveProperty('api_key');
      expect(result!.data.access.api_key).toBe('test-key');
      expect(result!.data.access).toHaveProperty('api_salt');
      expect(result!.data.access.api_salt).toBe('test-salt');
    });

    it('should include type: create_integration', () => {
      const result = prepareRequestData(
        'mango',
        {
          accountId: 'cid_123',
          apiKey: 'test-key',
          apiSalt: 'test-salt',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.type).toBe('create_integration');
    });
  });

  describe('Zoom', () => {
    it('should include client_id, client_secret, and account_id fields', () => {
      const result = prepareRequestData(
        'zoom',
        {
          accountId: 'cid_123',
          clientId: 'zoom-client-id',
          clientSecret: 'zoom-client-secret',
          zoomAccountId: 'zoom-account-id',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.data.access).toHaveProperty('client_id');
      expect(result!.data.access.client_id).toBe('zoom-client-id');
      expect(result!.data.access).toHaveProperty('client_secret');
      expect(result!.data.access.client_secret).toBe('zoom-client-secret');
      expect(result!.data.access).toHaveProperty('account_id');
      expect(result!.data.access.account_id).toBe('zoom-account-id');
    });

    it('should include type: create_integration', () => {
      const result = prepareRequestData(
        'zoom',
        {
          accountId: 'cid_123',
          clientId: 'zoom-client-id',
          clientSecret: 'zoom-client-secret',
          zoomAccountId: 'zoom-account-id',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.type).toBe('create_integration');
    });
  });

  describe('AmoCRM', () => {
    it('should include required fields: client_secret, code, client_id, redirect_uri, subdomain', () => {
      const result = prepareRequestData(
        'amocrm',
        {
          accountId: 'amo-account',
          secretKey: 'amo-secret',
          integrationId: 'amo-integration',
          authCode: 'amo-auth-code',
          subdomain: 'mycompany',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.data.access).toHaveProperty('client_secret');
      expect(result!.data.access.client_secret).toBe('amo-secret');
      expect(result!.data.access).toHaveProperty('code');
      expect(result!.data.access.code).toBe('amo-auth-code');
      expect(result!.data.access).toHaveProperty('client_id');
      expect(result!.data.access.client_id).toBe('amo-integration');
      expect(result!.data.access).toHaveProperty('redirect_uri');
      expect(result!.data.access).toHaveProperty('subdomain');
      expect(result!.data.access.subdomain).toBe('mycompany');
    });

    it('should use accountId as account_id', () => {
      const result = prepareRequestData(
        'amocrm',
        {
          accountId: 'amo-account-123',
          secretKey: 'secret',
          integrationId: 'int',
          authCode: 'code',
          subdomain: 'sub',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.account_id).toBe('amo-account-123');
    });
  });

  describe('Custom API', () => {
    it('should include client_secret field', () => {
      const result = prepareRequestData(
        'custom',
        {
          apiKey: 'generated-uuid-key',
          accountId: 'cid_123',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.data.access).toHaveProperty('client_secret');
      expect(result!.data.access.client_secret).toBe('generated-uuid-key');
    });

    it('should use accountId as account_id', () => {
      const result = prepareRequestData(
        'custom',
        {
          apiKey: 'generated-uuid-key',
          accountId: 'cid_456',
        },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.account_id).toBe('cid_456');
    });
  });

  describe('Common behavior', () => {
    it('should include company_id when provided', () => {
      const result = prepareRequestData(
        'beeline',
        { accountId: 'cid_123', apiKey: 'key' },
        COMPANY_ID
      );

      expect(result).not.toBeNull();
      expect(result!.company_id).toBe(COMPANY_ID);
    });

    it('should handle undefined company_id', () => {
      const result = prepareRequestData(
        'beeline',
        { accountId: 'cid_123', apiKey: 'key' },
        undefined
      );

      expect(result).not.toBeNull();
      expect(result!.company_id).toBeUndefined();
    });

    it('should return null for unknown service name', () => {
      const result = prepareRequestData(
        'unknown_service' as any,
        { apiKey: 'key' },
        COMPANY_ID
      );

      expect(result).toBeNull();
    });
  });
});
