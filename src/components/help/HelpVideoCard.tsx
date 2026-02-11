import React, { useState, useEffect } from 'react';

interface HelpVideoCardProps {
  video: {
    title: string;
    thumbnail: string;
    videoUrl: string;
  };
  onClick: () => void;
}

const HelpVideoCard: React.FC<HelpVideoCardProps> = ({ video, onClick }) => {
  const [imageError, setImageError] = useState(false);

  // Сбрасываем ошибку при изменении thumbnail
  useEffect(() => {
    setImageError(false);
  }, [video.thumbnail]);

  const handleImageError = () => {
    setImageError(true);
  };

  const handleImageLoad = () => {
    setImageError(false);
  };

  return (
    <div
      className="mb-[20px] cursor-pointer group"
      onClick={onClick}
    >
      {/* Название видео над картинкой */}
      <h3 className="font-['Montserrat'] font-medium text-[12px] text-[#67758F] mb-[10px]">
        {video.title}
      </h3>
      
      {/* Превью изображение с кнопкой play */}
      <div className="relative rounded-[8px] overflow-hidden bg-[#F6F6F6] aspect-video">
        {!imageError ? (
          <img
            src={video.thumbnail}
            alt={video.title}
            className="w-full h-full object-cover block"
            onError={handleImageError}
            onLoad={handleImageLoad}
            loading="lazy"
            referrerPolicy="no-referrer"
            key={video.thumbnail}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#EBEDF1]">
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M8 5V19L19 12L8 5Z"
                fill="#7685A1"
              />
            </svg>
          </div>
        )}
        
        {/* Затемнение при hover */}
        <div 
          className="absolute inset-0 group-hover:bg-opacity-30 transition-all duration-200 pointer-events-none"
          style={{ zIndex: 1 }}
        />
        
        {/* Кнопка play поверх изображения */}
        <div 
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          style={{ zIndex: 2 }}
        >
          <svg
            width="30"
            height="30"
            viewBox="0 0 36 39"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="rounded-[6px] transform scale-100 group-hover:scale-110 transition-transform duration-200"
          >
            <path
              d="M23.3535 8.86355C31.3535 13.4824 35.3535 15.7918 35.3535 19.2559C35.3535 22.72 31.3535 25.0294 23.3535 29.6482L18.001 32.7384C10.001 37.3573 6.00097 39.6667 3.00097 37.9346C0.000970802 36.2026 0.000971004 31.5838 0.000971408 22.3462L0.000971678 16.1656C0.000972082 6.92797 0.000972284 2.30916 3.00097 0.577111C6.00097 -1.15494 10.001 1.15446 18.001 5.77326L23.3535 8.86355Z"
              fill="white"
            />
          </svg>
        </div>
      </div>
    </div>
  );
};

export default HelpVideoCard;
