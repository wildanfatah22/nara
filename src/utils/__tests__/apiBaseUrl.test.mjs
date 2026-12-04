import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ApiClientError } from '@/services/api/types';
import { createRequestId, extractHostFromScriptUrl, resolveApiBaseUrl } from '@/utils/apiBaseUrl';
import { shouldRetryQuery } from '@/utils/queryRetry';

describe('apiBaseUrl & queryRetry', () => {
  it('resolves LAN IP dynamically from Metro scriptURL when auto or unset', () => {
    const scriptUrl = 'http://192.168.0.156:8081/node_modules/expo/AppEntry.bundle?platform=ios';
    assert.equal(extractHostFromScriptUrl(scriptUrl), '192.168.0.156');
    assert.equal(resolveApiBaseUrl('auto', scriptUrl), 'http://192.168.0.156:8080/api/v1');
    assert.equal(resolveApiBaseUrl('', scriptUrl), 'http://192.168.0.156:8080/api/v1');
    assert.equal(
      resolveApiBaseUrl('http://10.0.2.2:8080/api/v1/', scriptUrl),
      'http://10.0.2.2:8080/api/v1'
    );
    assert.equal(resolveApiBaseUrl('auto', null), 'http://localhost:8080/api/v1');
    assert.equal(extractHostFromScriptUrl('10.241.142.18:8081'), '10.241.142.18');
    assert.equal(
      resolveApiBaseUrl('auto', '10.241.142.18:8081'),
      'http://10.241.142.18:8080/api/v1'
    );
    assert.equal(
      resolveApiBaseUrl('auto', 'exp://10.241.142.18:8081'),
      'http://10.241.142.18:8080/api/v1'
    );
    assert.equal(extractHostFromScriptUrl('file:///var/containers/main.jsbundle'), null);
    assert.match(createRequestId(), /^mob_[a-z0-9]+$/);
  });

  it('retries only transient network or 5xx errors and never 4xx', () => {
    assert.equal(shouldRetryQuery(0, new ApiClientError('offline', 0, 'NETWORK_ERROR')), true);
    assert.equal(shouldRetryQuery(0, new ApiClientError('down', 503, 'FEATURE_MAINTENANCE')), true);
    assert.equal(shouldRetryQuery(0, new ApiClientError('bad', 400, 'VALIDATION_ERROR')), false);
    assert.equal(shouldRetryQuery(0, new ApiClientError('unauth', 401, 'UNAUTHORIZED')), false);
    assert.equal(shouldRetryQuery(0, new ApiClientError('insufficient', 422, 'INSUFFICIENT_BALANCE')), false);
    assert.equal(shouldRetryQuery(1, new ApiClientError('offline', 0, 'NETWORK_ERROR')), false);
  });
});
