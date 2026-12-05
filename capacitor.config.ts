import type { CapacitorConfig } from '@capacitor/cli';

// Keep aligned with native-compatibility.json; tests enforce this contract.
// Capacitor's TypeScript config loader evaluates this file through a CJS hook,
// so runtime ESM imports/import.meta are intentionally avoided here.
const nativeCompatibilityVersion = '1.0.0';
const config: CapacitorConfig = {
  appId: 'com.study.dailytasks',
  appName: 'نبض الصيدلة',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: { androidScheme: 'https' },
  plugins: { CapacitorUpdater: { autoUpdate: 'off', version: nativeCompatibilityVersion, appReadyTimeout: 20000, autoDeleteFailed: true, autoDeletePrevious: true, resetWhenUpdate: true } },
};
export default config;
