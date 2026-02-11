import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import closeIcon from "../assets/icons/close.svg";
import { getFromApi } from "../services/apiClient";
import { logger } from "../utils/logger";

// Интерфейс для данных задачи
interface TaskData {
  id: number;
  created: string;
  user_id: number;
  deal_id: number | null;
  mode_id: number;
  step: string;
  status: string;
  error_details: string | null;
  is_archived: boolean;
  transcript_id: string;
  analyze_id: string;
  analyze_data: string;
  analyze_input_tokens: number;
  analyze_output_tokens: number;
  assembly_duration: number;
  initial_duration: number | null;
  duration_sec: number;
  file_url: string;
  data: string;
}

// Интерфейс для ответа API транскрипта
interface TranscriptResponse {
  task_id: number;
  transcript: string;
}

interface TranscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  callId?: string;
  taskId?: number; // Добавляем новый проп для task_id
  initialPosition?: { x: number; y: number };
}

const TranscriptionModal: React.FC<TranscriptionModalProps> = ({
  isOpen,
  onClose,
  callId = "Unknown",
  taskId,
  initialPosition = { x: 100, y: 100 },
}) => {
  const [position, setPosition] = useState(initialPosition);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const modalRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  // Состояния для загрузки данных
  const [isLoading, setIsLoading] = useState(false);
  const [taskData, setTaskData] = useState<TaskData | null>(null);
  const [transcript, setTranscript] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  // Функция для декодирования Unicode escape последовательностей
  const decodeUnicodeEscapes = (str: string): string => {
    try {
      // Заменяем \\u на \u для правильного декодирования
      const normalizedStr = str.replace(/\\\\u/g, "\\u");
      // Декодируем Unicode escape последовательности
      return JSON.parse(`"${normalizedStr}"`);
    } catch (e) {
      logger.error("Ошибка декодирования Unicode:", e);
      return str; // Возвращаем исходную строку в случае ошибки
    }
  };

  // Функция для загрузки данных задачи
  const fetchTaskData = async (taskId: number) => {
    try {
      setIsLoading(true);
      setError(null);

      // Получаем транскрипт через новый API endpoint
      const transcriptData = await getFromApi<TranscriptResponse>(
        `/tasks/${taskId}/transcript`
      );

      if (transcriptData.transcript) {
        const decodedTranscript = decodeUnicodeEscapes(
          transcriptData.transcript
        );
        setTranscript(decodedTranscript);
      } else {
        setTranscript("Транскрипт не найден");
      }

      // Также загружаем основные данные задачи для отображения дополнительной информации
      try {
        const taskDataResponse = await getFromApi<TaskData>(`/tasks/${taskId}`);
        setTaskData(taskDataResponse);
      } catch (taskErr) {
        logger.warn(
          "Не удалось загрузить дополнительные данные задачи:",
          taskErr
        );
        // Не устанавливаем ошибку, так как основной транскрипт загружен
      }
    } catch (err) {
      logger.error("Ошибка загрузки транскрипта:", err);
      setError(err instanceof Error ? err.message : "Неизвестная ошибка");
      setTranscript("");
    } finally {
      setIsLoading(false);
    }
  };

  // Загружаем данные при открытии модалки и наличии taskId
  useEffect(() => {
    if (isOpen && taskId) {
      fetchTaskData(taskId);
    }
  }, [isOpen, taskId]);

  // Сброс позиции при открытии модального окна
  useEffect(() => {
    if (isOpen) {
      setPosition(initialPosition);
    }
  }, [isOpen, initialPosition]);

  // Обработчики для перетаскивания
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!modalRef.current) return;

    const rect = modalRef.current.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
    setIsDragging(true);

    // Предотвращаем выделение текста
    e.preventDefault();
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;

    const newX = e.clientX - dragOffset.x;
    const newY = e.clientY - dragOffset.y;

    // Ограничиваем перемещение границами окна
    const maxX = window.innerWidth - 400; // ширина модального окна
    const maxY = window.innerHeight - 300; // примерная высота модального окна

    setPosition({
      x: Math.max(0, Math.min(newX, maxX)),
      y: Math.max(0, Math.min(newY, maxY)),
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Добавляем и убираем глобальные обработчики событий
  useEffect(() => {
    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.userSelect = "none";

      return () => {
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
        document.body.style.userSelect = "";
      };
    }
  }, [isDragging, dragOffset]);

  // Закрытие по Escape
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      return () => document.removeEventListener("keydown", handleEscape);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 pointer-events-none">
      <div
        ref={modalRef}
        className="absolute rounded-[8px] shadow-xl pointer-events-auto overflow-hidden bg-[#9DA8AF40]/25 backdrop-blur-[5px]"
        style={{
          left: position.x,
          top: position.y,
          width: "500px",
          maxHeight: "600px",
          cursor: isDragging ? "grabbing" : "default",
        }}
      >
        {/* Заголовок модального окна с возможностью перетаскивания */}
        <div
          ref={headerRef}
          onMouseDown={handleMouseDown}
          className="flex items-center justify-between p-[10px] border-b border-[#E6E8EB] cursor-grab active:cursor-grabbing select-none bg-[#F3F7FF]"
        >
          <div className="flex items-center gap-[8px]">
            <h2 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170]">
              Транскрипт
            </h2>
            <span className="font-['Montserrat'] font-normal text-[10px] text-[#67758F]">
              ({taskId ? `Task ${taskId}` : callId})
            </span>
          </div>

          <div className="flex items-center gap-[8px]">
            {/* Кнопка закрытия */}
            <button
              onClick={onClose}
              className="w-[22px] h-[22px] rounded-[8px] hover:bg-[#F3F4F6] flex items-center justify-center transition-colors"
            >
              <img
                src={closeIcon}
                alt="Закрыть"
                className="w-[16px] h-[16px]"
              />
            </button>
          </div>
        </div>

        {/* Содержимое транскрипта */}
        <div className="flex flex-col h-[500px]">
          {/* Область с транскриптом */}
          <div className="flex-1 overflow-y-auto p-[16px]">
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <div className="flex items-center gap-[8px]">
                  <div className="w-[20px] h-[20px] border-2 border-[#0177FB] border-t-transparent rounded-full animate-spin"></div>
                  <span className="font-['Montserrat'] font-normal text-[14px] text-[#67758F]">
                    Загрузка транскрипта...
                  </span>
                </div>
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center h-full gap-[12px]">
                <div className="w-[48px] h-[48px] bg-[#FEE2E2] rounded-full flex items-center justify-center">
                  <svg
                    className="w-[24px] h-[24px] text-[#DC2626]"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                    />
                  </svg>
                </div>
                <div className="text-center">
                  <h3 className="font-['Montserrat'] font-medium text-[16px] text-[#111111] mb-[4px]">
                    Ошибка загрузки
                  </h3>
                  <p className="font-['Montserrat'] font-normal text-[14px] text-[#67758F]">
                    {error}
                  </p>
                </div>
                <button
                  onClick={() => taskId && fetchTaskData(taskId)}
                  className="px-[16px] py-[8px] bg-[#0177FB] hover:bg-[#0159C7] text-white rounded-[6px] font-['Montserrat'] font-medium text-[14px] transition-colors"
                >
                  Попробовать еще раз
                </button>
              </div>
            ) : transcript ? (
              <div className="bg-[#F9FAFB] rounded-[8px] p-[16px]">
                <pre className="font-['Montserrat'] font-normal text-[14px] text-[#111111] leading-[1.6] whitespace-pre-wrap">
                  {transcript}
                </pre>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <h3 className="font-['Montserrat'] font-medium text-[16px] text-[#111111] mb-[4px]">
                    Транскрипт недоступен
                  </h3>
                  <p className="font-['Montserrat'] font-normal text-[14px] text-[#67758F]">
                    {taskId
                      ? "Данные транскрипта не найдены для этой задачи"
                      : "ID задачи не указан"}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Нижняя панель с информацией о задаче */}
          {taskData && (
            <div className="border-t border-[#E6E8EB] p-[12px] bg-[#F9FAFB]">
              <div className="flex items-center justify-between text-[12px]">
                <div className="flex items-center gap-[16px]">
                  <span className="font-['Montserrat'] font-normal text-[#67758F]">
                    Статус:{" "}
                    <span className="text-[#111111]">{taskData.status}</span>
                  </span>
                  <span className="font-['Montserrat'] font-normal text-[#67758F]">
                    Длительность:{" "}
                    <span className="text-[#111111]">
                      {taskData.duration_sec}с
                    </span>
                  </span>
                </div>
                <span className="font-['Montserrat'] font-normal text-[#67758F]">
                  {new Date(taskData.created).toLocaleString("ru-RU")}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default TranscriptionModal;
