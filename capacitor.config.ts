import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.pranayvats.oldtouch',
  appName: 'Old Touch',
  webDir: 'dist',
  plugins: { SystemBars: { insetsHandling: 'native' } }
};

export default config;

