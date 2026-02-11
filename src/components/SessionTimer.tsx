import React, { useState, useEffect } from 'react';
import { getTokenRemainingTime, formatRemainingTime} from '../services/authService';
import { useAuth } from '../utils/AuthContext';

interface SessionTimerProps {
  className?: string;
}

const SessionTimer: React.FC<SessionTimerProps> = ({ className = '' }) => {
  const [remainingTime, setRemainingTime] = useState<number>(getTokenRemainingTime());
  const [isExpiringSoon, setIsExpiringSoon] = useState<boolean>(false);
  const { isLoggedIn } = useAuth();

  // Обновляем оставшееся время каждую секунду
  useEffect(() => {
    // Если пользователь не авторизован, не запускаем таймер
    if (!isLoggedIn) {
      setRemainingTime(0);
      return;
    }

    // Функция для обновления оставшегося времени
    const updateRemainingTime = () => {
      const timeRemaining = getTokenRemainingTime();
      setRemainingTime(timeRemaining);

      // Если осталось меньше 5 минут (300 секунд), помечаем как скоро истекающий
      setIsExpiringSoon(timeRemaining > 0 && timeRemaining < 300);
    };

    // Сразу обновляем время
    updateRemainingTime();

    // Устанавливаем интервал обновления
    const intervalId = setInterval(updateRemainingTime, 1000);

    // Очищаем интервал при размонтировании
    return () => clearInterval(intervalId);
  }, [isLoggedIn]);

  // Не отображаем таймер, если пользователь не авторизован или токен уже истек
  if (!isLoggedIn || remainingTime <= 0) {
    return null;
  }

  // Определяем цвет текста в зависимости от оставшегося времени
  const textColorClass = isExpiringSoon ? 'text-red-500' : 'text-gray-500';

  return (
    <div className={`flex items-center ${className}`}>
      <svg
        className={`h-4 w-4 mr-2 ${textColorClass}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
      <span className={`text-sm font-medium ${textColorClass}`}>
        Сессия: {formatRemainingTime(remainingTime)}
      </span>
    </div>
  );
};

export default SessionTimer; 