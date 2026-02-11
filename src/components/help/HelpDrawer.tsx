import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useHelpDrawer } from './HelpDrawerContext';
import { getVideosForRoute } from '../../config/helpVideos';
import HelpVideoCard from './HelpVideoCard';
import HelpVideoModal from './HelpVideoModal';

const HelpDrawer: React.FC = () => {
  const { isOpen, closeDrawer } = useHelpDrawer();
  const location = useLocation();
  const [filterPanelOffset, setFilterPanelOffset] = useState(0);
  const [selectedVideo, setSelectedVideo] = useState<{ url: string; title: string } | null>(null);

  const videos = getVideosForRoute(location.pathname);

  // Проверка состояния FilterPanel и вычисление offset
  useEffect(() => {
    const checkFilterPanel = () => {
      // Ищем FilterPanel по data-атрибуту
      const filterPanel = document.querySelector('[data-filter-panel]');
      if (!filterPanel) {
        setFilterPanelOffset(0);
        return;
      }
      
      // Проверяем, что панель видима (transform не скрывает её)
      const style = window.getComputedStyle(filterPanel);
      const transform = style.transform;
      const isOpen = transform === 'none' || transform.includes('translateX(0)');
      
      if (isOpen) {
        // FilterPanel открыт, используем его ширину (65vw)
        setFilterPanelOffset(window.innerWidth * 0.65);
      } else {
        setFilterPanelOffset(0);
      }
    };
    
    // Проверяем при монтировании и при изменении состояния
    checkFilterPanel();
    
    // Подписываемся на изменения DOM (MutationObserver для отслеживания изменений стилей)
    const observer = new MutationObserver(checkFilterPanel);
    const filterPanel = document.querySelector('[data-filter-panel]');
    if (filterPanel) {
      observer.observe(filterPanel, {
        attributes: true,
        attributeFilter: ['style', 'class'],
      });
    }
    
    // Обработчик изменения размера окна (FilterPanel использует 65vw, нужно пересчитать)
    const handleResize = () => {
      checkFilterPanel();
    };
    window.addEventListener('resize', handleResize);
    
    // Также проверяем периодически (fallback)
    const interval = setInterval(checkFilterPanel, 100);
    
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
      clearInterval(interval);
    };
  }, [isOpen]);

  // Закрытие по Escape
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        closeDrawer();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, closeDrawer]);

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      closeDrawer();
    }
  };

  const handleVideoClick = (videoUrl: string, videoTitle: string) => {
    setSelectedVideo({ url: videoUrl, title: videoTitle });
  };

  const handleCloseVideo = () => {
    setSelectedVideo(null);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black bg-opacity-30"
        style={{ zIndex: 70 }}
        onClick={handleBackdropClick}
      />

      {/* Панель помощи */}
      <div
        className="fixed top-0 h-full bg-white shadow-xl transform transition-transform duration-300 ease-in-out flex flex-col rounded-tl-[8px] overflow-hidden"
        style={{
          width: '350px',
          right: filterPanelOffset,
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
          zIndex: 80,
        }}
      >
        {/* Заголовок */}
        <div className="flex items-center justify-between pl-[14px] pr-[8px] py-[20px] flex-shrink-0">
          <div className="flex items-center gap-[10px]">
            <svg
              width="22"
              height="22"
              viewBox="0 0 23 22"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-[22px] h-[22px]"
            >
              <path
                d="M13.7376 16.5013H10.071M13.7376 16.5013C13.7376 15.978 13.7376 15.7164 13.7656 15.5428C13.8556 14.983 13.8714 14.9477 14.2284 14.5072C14.3391 14.3706 14.75 14.0026 15.5719 13.2667C16.6966 12.2596 17.4043 10.7964 17.4043 9.16797C17.4043 6.1304 14.9419 3.66797 11.9043 3.66797C8.86673 3.66797 6.4043 6.1304 6.4043 9.16797C6.4043 10.7964 7.11204 12.2596 8.23672 13.2667C9.05856 14.0026 9.46953 14.3706 9.58023 14.5072C9.93722 14.9477 9.95297 14.983 10.043 15.5428C10.071 15.7164 10.071 15.978 10.071 16.5013M13.7376 16.5013C13.7376 17.1867 13.7376 17.5294 13.5903 17.7846C13.4937 17.9519 13.3549 18.0907 13.1876 18.1873C12.9324 18.3346 12.5897 18.3346 11.9043 18.3346C11.2189 18.3346 10.8762 18.3346 10.621 18.1873C10.4537 18.0907 10.3149 17.9519 10.2183 17.7846C10.071 17.5294 10.071 17.1867 10.071 16.5013"
                stroke="#FFBB38"
                strokeWidth="1.5"
              />
              <path
                d="M12.4805 8.43359L10.909 10.6336H13.109L11.5376 12.8336"
                stroke="#FFBB38"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <h2 className="font-['Montserrat'] font-semibold text-[12px] text-[#FFBB38] leading-[100%]">
              Помощь
            </h2>
          </div>
          <button
            onClick={closeDrawer}
            className="w-[20px] h-[20px] flex items-center justify-center text-[#67758F] hover:text-[#415170] hover:bg-[#EFF6FF] rounded transition-colors"
            aria-label="Закрыть"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 4L4 12M4 4L12 12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* Содержимое */}
        <div className="flex-1 overflow-y-auto pl-[14px] pr-[8px]">
          {videos.length > 0 ? (
            <div>
              {videos.map((video, index) => (
                <HelpVideoCard
                  key={index}
                  video={video}
                  onClick={() => handleVideoClick(video.videoUrl, video.title)}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center py-8">
              <svg
                width="64"
                height="64"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="mb-4 opacity-50"
              >
                <path
                  d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"
                  fill="#7685A1"
                />
              </svg>
              <p className="font-['Montserrat'] text-[14px] text-[#7F8899]">
                Видео-руководства для этого раздела пока не добавлены
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Модальное окно видео */}
      {selectedVideo && (
        <HelpVideoModal
          isOpen={!!selectedVideo}
          onClose={handleCloseVideo}
          videoUrl={selectedVideo.url}
          videoTitle={selectedVideo.title}
        />
      )}
    </>
  );
};

export default HelpDrawer;
