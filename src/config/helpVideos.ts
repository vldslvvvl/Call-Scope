export interface HelpVideo {
  title: string;
  thumbnail: string;  // путь к превью изображению
  videoUrl: string;    // URL видео (YouTube или другой источник)
}

export const helpVideos: Record<string, HelpVideo[]> = {
  '/reports': [
    { 
      title: 'Тестовое видео для проверки плеера', 
      thumbnail: 'https://i.mycdn.me/getVideoPreview?id=4808977615387&idx=4&type=39&tkn=YvQRGDlk0cAidXu0r7tsEly9v4M&fn=vid_w',
      videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' 
    },
    { 
      title: 'Как создать/удалить отчет', 
      thumbnail: '/help/reports-create.png',
      videoUrl: 'https://youtube.com/...' 
    },
    { 
      title: 'Как редактировать отчет', 
      thumbnail: '/help/reports-edit.png',
      videoUrl: 'https://youtube.com/...' 
    },
  ],
  '/reports/:reportId': [
    // Видео для конкретного отчета
  ],
  '/integrations': [
    { 
      title: 'Создание интеграции', 
      thumbnail: '/help/integration-create.png',
      videoUrl: 'https://youtube.com/...' 
    },
  ],
  '/integrations/:integrationId': [
    // Видео для настроек интеграции
  ],
  '/chart': [
    // Видео для графиков
  ],
  '/summarization': [
    // Видео для суммаризации
  ],
  '/company': [
    // Видео для настроек компании
  ],
  '/company/*': [
    // Видео для всех подразделов компании
  ],
};

// Функция для получения видео по текущему роуту
export const getVideosForRoute = (pathname: string): HelpVideo[] => {
  // 1. Точное совпадение
  if (helpVideos[pathname]) {
    return helpVideos[pathname];
  }
  
  // 2. Паттерны с параметрами (например, /reports/:reportId)
  for (const [route, videos] of Object.entries(helpVideos)) {
    if (route.includes(':')) {
      const routePattern = route.replace(/:[^/]+/g, '[^/]+');
      const regex = new RegExp(`^${routePattern}$`);
      if (regex.test(pathname)) {
        return videos;
      }
    }
  }
  
  // 3. Wildcard паттерны (например, /company/*)
  for (const [route, videos] of Object.entries(helpVideos)) {
    if (route.endsWith('/*')) {
      const baseRoute = route.slice(0, -2); // Убираем /*
      if (pathname.startsWith(baseRoute + '/') || pathname === baseRoute) {
        return videos;
      }
    }
  }
  
  // 4. Fallback: возвращаем видео для ближайшего родительского роута
  const pathParts = pathname.split('/').filter(Boolean);
  while (pathParts.length > 0) {
    pathParts.pop();
    const parentPath = '/' + pathParts.join('/');
    if (helpVideos[parentPath]) {
      return helpVideos[parentPath];
    }
  }
  
  // 5. Fallback на корневой роут
  if (helpVideos['/']) {
    return helpVideos['/'];
  }
  
  return []; // Если ничего не найдено
};
