import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldPublishOta, shouldSendUpdateAnnouncement } from '../scripts/ota-policy.js';

test('OTA publication is disabled by default, including production builds', () => {
  assert.equal(shouldPublishOta({ vercelEnv: 'production' }), false);
  assert.equal(shouldPublishOta({ githubActions: 'true', githubRef: 'refs/heads/main' }), false);
});

test('OTA publication requires explicit opt-in and a production context', () => {
  assert.equal(shouldPublishOta({ explicitOptIn: 'true', vercelEnv: 'production' }), true);
  assert.equal(shouldPublishOta({ explicitOptIn: 'true', githubActions: 'true', githubRef: 'refs/heads/main' }), true);
});

test('OTA publication rejects previews, feature branches and local environments', () => {
  assert.equal(shouldPublishOta({ explicitOptIn: 'true', vercelEnv: 'preview' }), false);
  assert.equal(shouldPublishOta({ explicitOptIn: 'true', githubActions: 'true', githubRef: 'refs/heads/feature/test' }), false);
  assert.equal(shouldPublishOta({ explicitOptIn: 'true' }), false);
});

test('push announcements require a separate explicit opt-in and admin credential', () => {
  assert.equal(shouldSendUpdateAnnouncement({ adminToken: 'secret' }), false);
  assert.equal(shouldSendUpdateAnnouncement({ explicitOptIn: 'true' }), false);
  assert.equal(shouldSendUpdateAnnouncement({ explicitOptIn: 'true', adminToken: 'secret' }), true);
});
