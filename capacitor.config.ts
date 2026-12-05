import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'com.study.dailytasks',
  appName: 'نبض الصيدلة',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: { androidScheme: 'https' },
  plugins: { CapacitorUpdater: { autoUpdate: 'off', version: '0.24.10', appReadyTimeout: 20000, autoDeleteFailed: true, autoDeletePrevious: true, resetWhenUpdate: true } },
};
export default config;
