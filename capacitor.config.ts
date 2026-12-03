import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'com.study.dailytasks',
  appName: 'study_ByOrabi',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: { androidScheme: 'https' },
  plugins: { CapacitorUpdater: { autoUpdate: false, version: '1.2.4', appReadyTimeout: 20000, autoDeleteFailed: true, autoDeletePrevious: true, resetWhenUpdate: true } },
};
export default config;
