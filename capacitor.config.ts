import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'com.study.dailytasks',
  appName: 'مهام الدراسة اليومية',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: { androidScheme: 'https' },
};
export default config;
