import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'com.study.dailytasks',
  appName: 'study_ByOrabi',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: { androidScheme: 'https' },
  plugins: { CapacitorUpdater: { autoUpdate: 'off', version: '1.2.6', appReadyTimeout: 20000, autoDeleteFailed: true, autoDeletePrevious: true, resetWhenUpdate: true } },
};
export default config;
