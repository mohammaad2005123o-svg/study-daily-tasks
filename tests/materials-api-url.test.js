import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_NATIVE_MATERIALS_API_BASE_URL,
  resolveMaterialsApiBaseUrl,
} from '../src/materials-api-url.js';

test('Android uses the verified production API origin instead of the WebView localhost origin', () => {
  assert.equal(
    resolveMaterialsApiBaseUrl({ isNativePlatform: true, webOrigin: 'https://localhost' }),
    DEFAULT_NATIVE_MATERIALS_API_BASE_URL,
  );
});

test('web builds use their current origin so preview deployments call their own API', () => {
  assert.equal(
    resolveMaterialsApiBaseUrl({ isNativePlatform: false, webOrigin: 'https://preview.example.vercel.app/' }),
    'https://preview.example.vercel.app',
  );
});

test('a valid HTTPS override takes precedence on both platforms', () => {
  assert.equal(
    resolveMaterialsApiBaseUrl({
      configuredBaseUrl: 'https://materials.example.com/api-root/',
      isNativePlatform: true,
    }),
    'https://materials.example.com',
  );
});

test('unsafe or malformed overrides are ignored', () => {
  assert.equal(
    resolveMaterialsApiBaseUrl({
      configuredBaseUrl: 'http://materials.example.com',
      isNativePlatform: true,
    }),
    DEFAULT_NATIVE_MATERIALS_API_BASE_URL,
  );
  assert.equal(
    resolveMaterialsApiBaseUrl({
      configuredBaseUrl: 'https://user:pass@materials.example.com',
      isNativePlatform: true,
    }),
    DEFAULT_NATIVE_MATERIALS_API_BASE_URL,
  );
});

test('local web development may use its HTTP localhost origin', () => {
  assert.equal(
    resolveMaterialsApiBaseUrl({ isNativePlatform: false, webOrigin: 'http://localhost:5173/' }),
    'http://localhost:5173',
  );
});
