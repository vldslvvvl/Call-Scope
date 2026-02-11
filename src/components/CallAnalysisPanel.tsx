import React, { useRef, useState } from "react";
import { postToApi } from "../services/apiClient";
import { limits } from "../config/limits";
import { useAuth } from "../utils/AuthContext";
import WarningBanner from "./ui/WarningBanner";
import recordIcon from "../assets/icons/reports/Record.svg";

interface CallAnalysisPanelProps {
  // Аудио состояния
  selectedAudioFile: File | null;
  selectedAudioFileUrl: string | null;
  // Анализ состояния
  isAnalyzing: boolean;
  isPollingAnalysis: boolean;
  // Обработчики
  onAudioFileSelected: (file: File, fileUrl: string) => void;
  // Функция анализа
  onAnalyzeCall: () => void;
  // Контекст отчета
  context?: string;
  onUpdateContext?: (context: string) => void;
}

const CallAnalysisPanel: React.FC<CallAnalysisPanelProps> = ({
  selectedAudioFile,
  selectedAudioFileUrl,
  isAnalyzing,
  isPollingAnalysis,
  onAudioFileSelected,
  onAnalyzeCall,
  context,
  onUpdateContext,
}) => {
  const { userData } = useAuth();
  const isAdmin = userData?.is_admin === true;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const contextModalRef = useRef<HTMLDivElement>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string>("");
  
  // Состояние для модального окна редактирования контекста
  const [isContextModalOpen, setIsContextModalOpen] = React.useState<boolean>(false);
  const [editingContext, setEditingContext] = React.useState<string>("");
  const [isResizing, setIsResizing] = React.useState<boolean>(false);
  const lastResizeEndTimeRef = React.useRef<number>(0);
  const selectionStartRef = React.useRef<{ element: Node | null; time: number } | null>(null);

  // Обработчики для модального окна контекста
  const handleOpenContextModal = () => {
    setEditingContext(context || "");
    setIsContextModalOpen(true);
  };

  const handleCloseContextModal = () => {
    setIsContextModalOpen(false);
    setEditingContext("");
  };

  const handleSaveContext = () => {
    // Блокируем сохранение для не-админов при превышении лимита
    if (!isAdmin && editingContext.length > limits.reportContext) {
      return;
    }
    
    if (onUpdateContext) {
      onUpdateContext(editingContext);
    }
    setIsContextModalOpen(false);
  };

  // Обработчик клика вне модального окна
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as Node;
    
    // Не закрываем, если клик был внутри модального окна
    if (contextModalRef.current && contextModalRef.current.contains(target)) {
      return;
    }
    
    // Не закрываем модальное окно, если происходит изменение размера textarea
    if (isResizing) {
      return;
    }
    // Не закрываем, если изменение размера только что завершилось (в течение 200ms)
    const timeSinceResizeEnd = Date.now() - lastResizeEndTimeRef.current;
    if (timeSinceResizeEnd < 200) {
      return;
    }
    
    // Проверяем, есть ли активное выделение текста
    const selection = window.getSelection();
    const hasSelection = selection && selection.toString().length > 0;
    
    // Если есть выделение текста, проверяем, началось ли оно внутри модального окна
    if (hasSelection) {
      // Проверяем через selectionStartRef
      if (selectionStartRef.current) {
        const { element, time } = selectionStartRef.current;
        const timeSinceStart = Date.now() - time;
        // Если выделение началось недавно (в течение 3 секунд) и внутри модального окна
        if (timeSinceStart < 3000 && element && contextModalRef.current && contextModalRef.current.contains(element)) {
          return;
        }
      }
      
      // Дополнительная проверка: проверяем, где находится начало выделения
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const startContainer = range.startContainer;
        // Если начало выделения внутри модального окна, не закрываем
        if (contextModalRef.current && contextModalRef.current.contains(startContainer)) {
          return;
        }
      }
    }
    
    if (contextModalRef.current && !contextModalRef.current.contains(target)) {
      handleCloseContextModal();
    }
  };

  // Обработчики для отслеживания изменения размера textarea
  const handleTextareaMouseDown = (e: React.MouseEvent<HTMLTextAreaElement>) => {
    // Проверяем, что клик произошел на элементе resize (обычно в правом нижнем углу)
    const target = e.target as HTMLTextAreaElement;
    const rect = target.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const width = rect.width;
    const height = rect.height;
    
    // Если клик в области resize-handle (правый нижний угол, примерно 20x20px)
    if (x > width - 20 && y > height - 20) {
      setIsResizing(true);
    } else {
      // Если это не ресайз, то это может быть начало выделения текста
      // Записываем информацию о начале выделения
      if (contextModalRef.current && contextModalRef.current.contains(target)) {
        selectionStartRef.current = {
          element: target,
          time: Date.now()
        };
      }
    }
  };

  const handleTextareaMouseUp = () => {
    if (isResizing) {
      // Записываем время завершения изменения размера
      lastResizeEndTimeRef.current = Date.now();
      // Сбрасываем флаг
      setIsResizing(false);
    }
  };

  // Обработчик для глобального mouseup (на случай, если курсор вышел за границы)
  React.useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (isResizing) {
        // Записываем время завершения изменения размера
        lastResizeEndTimeRef.current = Date.now();
        // Сбрасываем флаг
        setIsResizing(false);
      }
    };
    
    document.addEventListener('mouseup', handleGlobalMouseUp);
    return () => {
      document.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [isResizing]);

  // Отслеживание начала выделения текста через события браузера
  React.useEffect(() => {
    const handleSelectStart = (e: Event) => {
      const target = e.target as Node;
      if (contextModalRef.current && contextModalRef.current.contains(target)) {
        selectionStartRef.current = {
          element: target,
          time: Date.now()
        };
      }
    };

    const handleSelectionChange = () => {
      const selection = window.getSelection();
      // Если выделение очищено, сбрасываем через небольшую задержку
      if (!selection || selection.toString().length === 0) {
        setTimeout(() => {
          const currentSelection = window.getSelection();
          if (!currentSelection || currentSelection.toString().length === 0) {
            selectionStartRef.current = null;
          }
        }, 100);
      }
    };

    if (isContextModalOpen) {
      document.addEventListener('selectstart', handleSelectStart);
      document.addEventListener('selectionchange', handleSelectionChange);
    }

    return () => {
      document.removeEventListener('selectstart', handleSelectStart);
      document.removeEventListener('selectionchange', handleSelectionChange);
    };
  }, [isContextModalOpen]);

  // Очистка состояния выделения при закрытии модального окна
  React.useEffect(() => {
    if (!isContextModalOpen) {
      selectionStartRef.current = null;
    }
  }, [isContextModalOpen]);

  // Функция для форматирования названия файла
  const formatFileName = (fileName: string, maxLength: number = 25) => {
    if (fileName.length <= maxLength) {
      return fileName;
    }

    const extension = fileName.split(".").pop() || "";
    const nameWithoutExtension = fileName.substring(
      0,
      fileName.lastIndexOf(".")
    );

    const maxNameLength = maxLength - extension.length - 4; // 4 символа для "..." и точки
    const halfLength = Math.floor(maxNameLength / 2);

    return `${nameWithoutExtension.substring(
      0,
      halfLength
    )}...${nameWithoutExtension.substring(
      nameWithoutExtension.length - halfLength
    )}.${extension}`;
  };

  // Функция загрузки файла на сервер
  const uploadFileToServer = async (
    _file: File
  ): Promise<{ id: string; url: string }> => {
    const result = await postToApi<{ id?: string; url?: string }>('/upload_files', {});
    const fileUrl = result.url || '';
    const fileId = fileUrl || `uploaded_${Date.now()}`;
    if (!fileUrl) {
      throw new Error("URL файла не получен от сервера");
    }
    return { id: fileId, url: fileUrl };
  };

  // Обработчик выбора файла
  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    // Проверка формата файла
    if (!file.name.toLowerCase().endsWith(".mp3")) {
      setUploadError("Поддерживаются только MP3 файлы");
      return;
    }

    if (!file.type.includes("audio/mp3") && !file.type.includes("audio/mpeg")) {
      setUploadError("Поддерживаются только MP3 файлы");
      return;
    }

    setUploadError("");
    setIsUploading(true);

    try {
      const uploadResult = await uploadFileToServer(file);
      onAudioFileSelected(file, uploadResult.url);
      setIsUploading(false);
    } catch (error) {
      setIsUploading(false);
      setUploadError(
        error instanceof Error ? error.message : "Ошибка загрузки файла"
      );
    }

    // Сбрасываем значение input, чтобы можно было выбрать тот же файл снова
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Обработчик клика на кнопку "Выбрать аудио"
  const handleSelectAudioClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <>
      <div className="px-[10px] pt-[10px] flex-shrink-0">
        <div className="flex items-center justify-between">
          {/* Левая часть - настройка анализа (контекст) */}
          <div className="flex items-center gap-[12px]">
            {/* Контейнер с контекстом отчета */}
            <div 
              onClick={handleOpenContextModal}
              className="w-[450px] flex items-center gap-[8px] pl-[10px] h-[38px] rounded-[8px] relative cursor-pointer"
              style={{
                border: '1px solid transparent',
              }}
            >
              {/* Пунктирная обводка через псевдоэлемент */}
              <svg 
                className="absolute inset-0 pointer-events-none rounded-[8px]"
                style={{ width: '100%', height: '100%' }}
              >
                <rect
                  x="0.5"
                  y="0.5"
                  width="calc(100% - 1px)"
                  height="calc(100% - 1px)"
                  rx="7.5"
                  fill="none"
                  stroke="#0177FB"
                  strokeWidth="1"
                  strokeDasharray="6 6"
                />
              </svg>
              <span 
                className={`font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#415170] truncate flex-1 relative z-10 ${context ? "text-[#C3C3C3]" : "text-[#C3C3C3]"}`}
                title={context || "Задайте общий контекст звонка"}
              >
                {context || "Задайте общий контекст звонка"}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenContextModal();
                }}
                className="flex-shrink-0 px-[10px] h-[38px] text-[#0177FB] rounded-[6px] hover:text-[#0159C7] transition-colors font-['Montserrat'] font-medium text-[11px] leading-[100%] relative z-10"
              >
                Изм
              </button>
            </div>
          </div>

          {/* Правая часть - анализ (выбор аудио + кнопка анализа) */}
          <div className="flex items-center gap-[6px]">
            {/* Скрытый input для выбора файла */}
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/mp3,audio/mpeg,.mp3"
              onChange={handleFileSelect}
              className="hidden"
            />

            {/* Кнопка "Выбрать аудио" */}
            <button
              onClick={handleSelectAudioClick}
              disabled={isUploading}
              className={`flex items-center gap-[6px] px-[12px] h-[38px] bg-[#EFF6FF] text-[#415170] rounded-[8px] hover:bg-[#D9E7FF] transition-colors max-w-[200px] ${
                isUploading ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%] truncate">
                {isUploading
                  ? "Загрузка..."
                  : selectedAudioFile
                  ? formatFileName(selectedAudioFile.name, 25)
                  : "Выбрать аудио"}
              </span>
            </button>

            {/* Сообщение об ошибке */}
            {uploadError && (
              <span className="font-['Montserrat'] font-medium text-[11px] text-[#FF4B55]">
                {uploadError}
              </span>
            )}

          {/* Кнопка "Анализировать" с иконкой Record */}
          <button
            onClick={onAnalyzeCall}
            disabled={
              !selectedAudioFileUrl ||
              isAnalyzing ||
              isPollingAnalysis
            }
            className={`flex items-center gap-[6px] px-[12px] h-[38px] rounded-[8px] transition-colors ${
              !selectedAudioFileUrl ||
              isAnalyzing ||
              isPollingAnalysis
                ? "bg-[#E0E0E0] text-[#BCBCBC] cursor-not-allowed"
                : "bg-[#0177FB] text-white hover:bg-[#0159C7]"
            }`}
          >
            {isAnalyzing || isPollingAnalysis ? (
              <svg
                className="animate-spin h-5 w-5"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            ) : (
              <img
                src={recordIcon}
                alt="Record"
                className="w-[20px] h-[20px]"
              />
            )}
            <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%]">
              {isPollingAnalysis
                ? "Идет анализ..."
                : isAnalyzing
                ? "Запуск анализа..."
                : "Анализировать"}
            </span>
          </button>
          </div>
        </div>
      </div>

    {/* Модальное окно редактирования контекста */}
    {isContextModalOpen && (
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
        onClick={handleBackdropClick}
      >
        <div 
          ref={contextModalRef}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-[10px] w-[700px] max-h-[80vh] overflow-hidden flex flex-col"
        >
          {/* Заголовок */}
          <div className="p-[10px] flex items-center justify-between border-b border-[#EBEDF1]">
            <p className="font-['Montserrat'] font-semibold text-[14px] leading-[100%] text-[#415170]">
            Текущий промт
            </p>
          </div>

          {/* Содержимое */}
          <div className="flex-1 overflow-y-auto p-[10px]">
            <div className="flex items-center justify-between mb-[4px]">
              <label className="block font-['Montserrat'] font-regular text-[14px] leading-[100%] text-[#415170] ml-[6px] font-light">
                Контекст отчета
              </label>
              <span className="text-[11px] font-['Montserrat'] text-[#67758F]">
                <span className={
                  editingContext.length > limits.reportContext 
                    ? (isAdmin ? 'text-[#0177FB]' : 'text-[#FF4B55]')
                    : ''
                }>
                  {editingContext.length}
                </span>
                /{limits.reportContext}
              </span>
            </div>
            <textarea
              value={editingContext}
              onChange={(e) => setEditingContext(e.target.value)}
              onMouseDown={handleTextareaMouseDown}
              onMouseUp={handleTextareaMouseUp}
              placeholder="Введите контекст отчета"
              rows={8}
              className={`w-full px-[12px] py-[12px] rounded-[8px] bg-[#F6F6F6] text-[#415170] placeholder-[#BCBCBC] font-['Montserrat'] text-[14px] leading-[140%] focus:outline-none transition-colors resize-y border ${
                editingContext.length > limits.reportContext 
                  ? (isAdmin 
                      ? 'border-[#FFCD60] focus:border-[#FFCD60]' 
                      : 'border-[#FF4B55] focus:border-[#FF4B55]')
                  : 'border-transparent focus:border-[#0177FB]'
              }`}
            />
            {/* Предупреждение при приближении к лимиту (80%+) или превышении */}
            <WarningBanner
              show={editingContext.length >= limits.reportContext * 0.8}
              message={
                editingContext.length > limits.reportContext
                  ? "Превышен лимит символов"
                  : "Приближаетесь к лимиту символов"
              }
              variant={
                editingContext.length > limits.reportContext
                  ? "criticalWarn"
                  : "warn"
              }
            />
          </div>

          {/* Кнопки */}
          <div className="px-[10px] py-[10px] border-t border-[#EBEDF1] flex justify-between gap-[10px]">
            <button
              onClick={handleCloseContextModal}
              className="px-[10px] py-[8px] bg-[#EFF6FF] text-[#415170] font-['Montserrat'] font-medium text-[12px] leading-[100%] rounded-[8px] hover:bg-[#D9E7FF] transition-colors"
            >
              Закрыть
            </button>
            <button
              onClick={handleSaveContext}
              disabled={!isAdmin && editingContext.length > limits.reportContext}
              className={`px-[10px] py-[8px] font-['Montserrat'] font-medium text-[12px] leading-[100%] rounded-[8px] transition-colors ${
                !isAdmin && editingContext.length > limits.reportContext
                  ? "bg-[#EBEDF1] text-[#BCBCBC] cursor-not-allowed"
                  : "bg-[#0177FB] text-white hover:bg-[#0159C7]"
              }`}
            >
              Сохранить
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
};

export default CallAnalysisPanel;

