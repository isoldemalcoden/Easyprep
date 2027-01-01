import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.easyprep.app',
  appName: 'EasyPrep',
  webDir: 'dist',
  backgroundColor: '#FDFCC4',
  plugins: {
    // Dunkle Statusleisten-Symbole auf hellem Grund, Insets als CSS-Variablen
    SystemBars: { style: 'LIGHT', insetsHandling: 'css' },
  },
};

export default config;
