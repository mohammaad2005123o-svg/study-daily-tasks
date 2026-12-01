import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'com.study.dailytasks',
  appName: 'study_ByOrabi',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: { androidScheme: 'https' },
};
export default config;
