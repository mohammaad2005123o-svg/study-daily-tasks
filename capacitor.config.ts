import type { CapacitorConfig } from '@capacitor/cli';
import { readFileSync } from 'node:fs';

const nativeCompatibilityVersion = JSON.parse(
  readFileSync(new URL('./native-compatibility.json', import.meta.url), 'utf8')
).compatibilityVersion;
const config: CapacitorConfig = {
  appId: 'com.study.dailytasks',
  appName: 'نبض الصيدلة',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: { androidScheme: 'https' },
  plugins: { CapacitorUpdater: { autoUpdate: 'off', version: nativeCompatibilityVersion, appReadyTimeout: 20000, autoDeleteFailed: true, autoDeletePrevious: true, resetWhenUpdate: true } },
};
export default config;
