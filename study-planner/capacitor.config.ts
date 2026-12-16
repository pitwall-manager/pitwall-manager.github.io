import type { CapacitorConfig } from '@capacitor/cli';

/**
 * 안드로이드 앱(APK) 설정.
 * 앱은 배포된 웹 플래너를 열어서 보여준다 → 웹을 고치면 앱도 따로 다시 설치할 필요 없이 바로 최신.
 * 한 번 열면 서비스 워커가 저장해 두어서 그 뒤로는 인터넷 없이도 열린다.
 */
const config: CapacitorConfig = {
  appId: 'io.github.pitwallmanager.planner',
  appName: '공부 플래너',
  webDir: 'dist',
  server: {
    url: 'https://pitwall-manager.github.io/planner/',
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#5f5144',
  },
};

export default config;
