import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MATERIALS_API_BASE_URL,
  resolveMaterialsApiBaseUrl,
} from '../src/materials-api-url.js';

test('Android keeps using the verified legacy materials service', () => {
  assert.equal(
    resolveMaterialsApiBaseUrl({ configuredBaseUrl: '' }),
    DEFAULT_MATERIALS_API_BASE_URL,
  );
});

test('web builds also use the verified materials service unless explicitly overridden', () => {
  assert.equal(
    resolveMaterialsApiBaseUrl({ configuredBaseUrl: undefined }),
    'https://study-daily-tasks.vercel.app',
  );
});

test('a valid HTTPS override takes precedence', () => {
  assert.equal(
    resolveMaterialsApiBaseUrl({ configuredBaseUrl: 'https://materials.example.com/' }),
    'https://materials.example.com',
  );
});

test('unsafe or malformed overrides are ignored', () => {
  assert.equal(
    resolveMaterialsApiBaseUrl({ configuredBaseUrl: 'http://materials.example.com' }),
    DEFAULT_MATERIALS_API_BASE_URL,
  );
  assert.equal(
    resolveMaterialsApiBaseUrl({ configuredBaseUrl: 'https://user:pass@materials.example.com' }),
    DEFAULT_MATERIALS_API_BASE_URL,
  );
});
