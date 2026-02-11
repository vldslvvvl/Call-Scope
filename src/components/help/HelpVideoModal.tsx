import React, { useEffect } from 'react';

interface HelpVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoUrl: string;
  videoTitle: string;
}

// Функция для нормализации YouTube URL в embed формат
const normalizeYouTubeUrl = (url: string): string => {
  // Если уже embed URL, возвращаем как есть
  if (url.includes('/embed/')) {
    return url;
  }
  
  // Извлекаем video ID из разных форматов
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
    /youtube\.com\/embed\/([^&\n?#]+)/
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return `https://www.youtube.com/embed/${match[1]}`;
    }
  }
  
  return url; // Если не удалось распознать, возвращаем как есть
};

const HelpVideoModal: React.FC<HelpVideoModalProps> = ({
  isOpen,
  onClose,
  videoUrl,
  videoTitle,
}) => {
  // Закрытие по Escape
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const embedUrl = normalizeYouTubeUrl(videoUrl);

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center"
      style={{ zIndex: 9999 }}
      onClick={handleBackdropClick}
    >
      {/* Модальное окно */}
      <div
        className="bg-white rounded-[16px] shadow-xl max-w-4xl w-full mx-4 relative"
        onClick={(e) => e.stopPropagation()}
        style={{ zIndex: 10000 }}
      >
        {/* Заголовок с кнопкой закрытия */}
        <div className="flex items-center justify-between p-4 border-b border-[#EBEDF1]">
          <h3 className="font-['Montserrat'] font-semibold text-[16px] text-[#415170]">
            {videoTitle}
          </h3>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-[#67758F] hover:text-[#415170] hover:bg-[#F3F7FF] rounded transition-colors"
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

        {/* Видео-плеер */}
        <div className="p-4">
          <div className="relative aspect-video bg-black rounded-[8px] overflow-hidden">
            <iframe
              src={embedUrl}
              title={videoTitle}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpVideoModal;
