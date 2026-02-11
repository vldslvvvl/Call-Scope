/// <reference types="vite/client" />

declare module "*.svg" {
  const content: string;
  export default content;
}

// Типизация переменных окружения
interface ImportMetaEnv {
  // API конфигурация
  readonly VITE_API_BASE_URL: string;
  readonly VITE_API_VERSION: string;
  
  // Окружение приложения
  readonly VITE_APP_ENV: 'development' | 'staging' | 'production';
  
  // Режим отладки
  readonly VITE_DEBUG: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
