import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import { postToApi } from "../services/apiClient";
import audioIcon from "../assets/icons/reports/audio.svg";
import transcriptionIcon from "../assets/icons/reports/transcription.svg";

interface AudioSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: {
    type: "file" | "transcript";
    value: File | string;
    uploadedFileId?: string;
    uploadedFileUrl?: string;
  }) => void;
  anchorElement?: HTMLElement | null;
  initialSelectedFile?: File | null;
  initialUploadedFileId?: string | null;
  initialUploadedFileUrl?: string | null;
}

const AudioSelectionModal: React.FC<AudioSelectionModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  anchorElement,
  initialSelectedFile = null,
  initialUploadedFileId = null,
  initialUploadedFileUrl = null,
}) => {
  const [transcriptId, setTranscriptId] = useState<string>("");
  const [transcriptError, setTranscriptError] = useState<string>("");
  const [fileError, setFileError] = useState<string>("");
  const [selectedFile, setSelectedFile] = useState<File | null>(
    initialSelectedFile
  );
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadedFileId, setUploadedFileId] = useState<string | null>(
    initialUploadedFileId
  );
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string | null>(
    initialUploadedFileUrl
  );
  const modalRef = useRef<HTMLDivElement>(null);
  const transcriptInputRef = useRef<HTMLInputElement>(null);
  const [modalPosition, setModalPosition] = useState<{
    top: number;
    left: number;
    right?: number;
  }>({ top: 0, left: 0 });
  const selectionStartRef = useRef<{ element: Node | null; time: number } | null>(null);

  // Вычисляем позицию модального окна при открытии (синхронно, чтобы избежать мерцания)
  useLayoutEffect(() => {
    if (isOpen && anchorElement) {
      const updatePosition = () => {
        if (!anchorElement) return;

        const rect = anchorElement.getBoundingClientRect();
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        const modalWidth = 700; // Ширина модального окна
        const modalHeight = 300; // Примерная высота модального окна
        const gap = 8; // Отступ от кнопки

        let left = rect.left;
        let top = rect.bottom + gap;

        // Проверяем, не выходит ли модальное окно за правый край
        if (left + modalWidth > viewportWidth) {
          // Если выходит справа, открываем слева от кнопки
          left = rect.right - modalWidth;
          // Если и слева не помещается, прижимаем к правому краю экрана
          if (left < 0) {
            left = viewportWidth - modalWidth - 10; // 10px отступ от края
          }
        }

        // Проверяем, не выходит ли модальное окно за нижний край
        if (top + modalHeight > viewportHeight) {
          // Если выходит снизу, открываем сверху от кнопки
          top = rect.top - modalHeight - gap;
          // Если и сверху не помещается, прижимаем к верхнему краю экрана
          if (top < 0) {
            top = 10; // 10px отступ от края
          }
        }

        // Проверяем, не выходит ли модальное окно за левый край
        if (left < 0) {
          left = 10; // 10px отступ от края
        }

        setModalPosition({ top, left });
      };

      updatePosition();
      
      // Обновляем позицию при изменении размера окна или скролле
      window.addEventListener('resize', updatePosition);
      window.addEventListener('scroll', updatePosition, true);

      return () => {
        window.removeEventListener('resize', updatePosition);
        window.removeEventListener('scroll', updatePosition, true);
      };
    }
  }, [isOpen, anchorElement]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      
      // Не закрываем, если клик был внутри модального окна
      if (modalRef.current && modalRef.current.contains(target)) {
        return;
      }
      
      // Не закрываем, если клик был на кнопке, которая открывает модальное окно
      // (кнопка обрабатывает toggle сама)
      if (anchorElement && anchorElement.contains(target)) {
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
          if (timeSinceStart < 3000 && element && modalRef.current && modalRef.current.contains(element)) {
            return;
          }
        }
        
        // Дополнительная проверка: проверяем, где находится начало выделения
        if (selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          const startContainer = range.startContainer;
          // Если начало выделения внутри модального окна, не закрываем
          if (modalRef.current && modalRef.current.contains(startContainer)) {
            return;
          }
        }
      }
      
      // Закрываем только если клик был вне модального окна и вне кнопки
      onClose();
    };

    if (isOpen) {
      // Используем mouseup вместо mousedown для более точного определения клика
      document.addEventListener("mouseup", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mouseup", handleClickOutside);
    };
  }, [isOpen, onClose, anchorElement]);

  useEffect(() => {
    if (!isOpen) {
      setTranscriptId("");
      setTranscriptError("");
      setFileError("");
      selectionStartRef.current = null;
    }
  }, [isOpen]);

  // Отслеживание начала выделения текста через события браузера
  useEffect(() => {
    const handleSelectStart = (e: Event) => {
      const target = e.target as Node;
      if (modalRef.current && modalRef.current.contains(target)) {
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

    if (isOpen) {
      document.addEventListener('selectstart', handleSelectStart);
      document.addEventListener('selectionchange', handleSelectionChange);
    }

    return () => {
      document.removeEventListener('selectstart', handleSelectStart);
      document.removeEventListener('selectionchange', handleSelectionChange);
    };
  }, [isOpen]);

  // Обработчик для отслеживания начала выделения текста
  const handleTextSelectionStart = (e: React.MouseEvent) => {
    const target = e.target as Node;
    // Записываем, где началось выделение (внутри модального окна или нет)
    if (modalRef.current && modalRef.current.contains(target)) {
      selectionStartRef.current = {
        element: target,
        time: Date.now()
      };
    }
  };

  // Обработчик для очистки информации о выделении после его завершения
  const handleTextSelectionEnd = () => {
    setTimeout(() => {
      const selection = window.getSelection();
      if (!selection || selection.toString().length === 0) {
        selectionStartRef.current = null;
      }
    }, 300);
  };

  // Обработчик для модального окна
  const handleModalMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    handleTextSelectionStart(e);
  };

  const handleModalMouseUp = () => {
    handleTextSelectionEnd();
  };

  useEffect(() => {
    setSelectedFile(initialSelectedFile);
    setUploadedFileId(initialUploadedFileId);
    setUploadedFileUrl(initialUploadedFileUrl);
  }, [initialSelectedFile, initialUploadedFileId, initialUploadedFileUrl]);

  if (!isOpen) {
    return null;
  }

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

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) {
      setFileError("Файл не выбран");
      return;
    }

    if (!file.name.toLowerCase().endsWith(".mp3")) {
      setFileError("Поддерживаются только MP3 файлы");
      setSelectedFile(null);
      setUploadedFileId(null);
      setUploadedFileUrl(null);
      return;
    }

    if (!file.type.includes("audio/mp3") && !file.type.includes("audio/mpeg")) {
      setFileError("Поддерживаются только MP3 файлы");
      setSelectedFile(null);
      setUploadedFileId(null);
      setUploadedFileUrl(null);
      return;
    }

    setSelectedFile(file);
    setFileError("");
    setIsUploading(true);

    try {
      const uploadResult = await uploadFileToServer(file);
      setUploadedFileId(uploadResult.id);
      setUploadedFileUrl(uploadResult.url);
      setIsUploading(false);
    } catch (error) {
      setIsUploading(false);
      setFileError(
        error instanceof Error ? error.message : "Ошибка загрузки файла"
      );
      setSelectedFile(null);
      setUploadedFileId(null);
      setUploadedFileUrl(null);
    }
  };

  const handleTranscriptSubmit = () => {
    if (!transcriptId.trim()) {
      setTranscriptError("Введите ID транскрипта");
      return;
    }

    if (transcriptId.includes("*") || transcriptId.length < 5) {
      setTranscriptError("Неверный ID");
      return;
    }

    setTranscriptError("");
    onConfirm({ type: "transcript", value: transcriptId });
  };

  const handleTranscriptChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTranscriptId(e.target.value);
    if (transcriptError) {
      setTranscriptError("");
    }
  };

  const handleFileConfirm = () => {
    if (selectedFile && uploadedFileId && uploadedFileUrl) {
      onConfirm({
        type: "file",
        value: selectedFile,
        uploadedFileId: uploadedFileId,
        uploadedFileUrl: uploadedFileUrl,
      });
    } else if (selectedFile && !uploadedFileId) {
      setFileError("Файл еще загружается, подождите");
    } else if (transcriptId.trim() && !transcriptError) {
      // Если выбран транскрипт, подтверждаем его
      onConfirm({
        type: "transcript",
        value: transcriptId,
      });
    } else {
      setFileError("Файл не загружен или ID транскрипта не введен");
    }
  };

  const getAudioIconColor = () => {
    if (fileError) return "#FF4C00";
    if (uploadedFileId) return "#0177FB";
    if (isUploading) return "#FFA500";
    return "#415170";
  };

  const getTranscriptIconColor = () => {
    if (transcriptError) return "#FF4C00";
    if (transcriptId.trim()) return "#0177FB";
    return "#415170";
  };

  const handleModalClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      ref={modalRef}
      onClick={handleModalClick}
      onMouseDown={handleModalMouseDown}
      onMouseUp={handleModalMouseUp}
      className="fixed bg-white rounded-[16px] border border-[#EBEDF1] z-50 overflow-hidden shadow-lg"
      style={{ 
        width: "700px",
        top: `${modalPosition.top}px`,
        left: `${modalPosition.left}px`,
      }}
    >
      <div className="flex items-center gap-[12px] mb-[18px] px-[10px] py-[15px] bg-[#F3F7FF]">
        <p className="font-['Montserrat'] font-semibold text-[14px] leading-[100%] text-[#415170]">
          Редактор звонков
        </p>
      </div>

      <div className="bg-[#EFF6FF] rounded-[12px] p-[10px] flex gap-[20px] mx-[10px]">
        <div className="flex flex-col gap-[10px] bg-[#FFFFFF] rounded-[12px] py-[10px]">
          <div className="flex items-center gap-[12px] px-[10px]">
            <span className="font-['Montserrat'] font-regular text-[14px] leading-[100%] text-[#415170]">
              Загрузить аудиофайл (MP3)
            </span>
          </div>
          <div className="w-full h-[1px] bg-[#EBEDF1]"></div>
          <div className="flex flex-col items-start px-[10px]">
            <div className="flex items-center gap-[8px]">
              <img
                src={audioIcon}
                alt="Audio"
                className="w-[30px] h-[30px]"
                style={{
                  filter:
                    getAudioIconColor() === "#0177FB"
                      ? "brightness(0) saturate(100%) invert(27%) sepia(87%) saturate(3025%) hue-rotate(217deg) brightness(93%) contrast(101%)"
                      : getAudioIconColor() === "#FF4C00"
                      ? "brightness(0) saturate(100%) invert(39%) sepia(98%) saturate(3207%) hue-rotate(12deg) brightness(100%) contrast(105%)"
                      : getAudioIconColor() === "#FFA500"
                      ? "brightness(0) saturate(100%) invert(60%) sepia(100%) saturate(1000%) hue-rotate(15deg) brightness(100%) contrast(100%)"
                      : "brightness(0) saturate(100%) invert(31%) sepia(11%) saturate(933%) hue-rotate(194deg) brightness(91%) contrast(86%)",
                }}
              />
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept=".mp3,audio/mp3,audio/mpeg"
                  onChange={handleFileUpload}
                  disabled={isUploading}
                  className="hidden"
                />
                <div
                  className={`px-[12px] py-[15px] rounded-[8px] font-['Montserrat'] font-medium text-[12px] leading-[100%] transition-colors ${
                    isUploading
                      ? "bg-[#FFA500] text-white cursor-not-allowed"
                      : fileError
                      ? "bg-[#FF4C00] text-white hover:bg-[#E63E00]"
                      : "bg-[#0177FB] text-white hover:bg-[#0159C7]"
                  }`}
                >
                  {isUploading ? "Загружается..." : "Загрузить файл"}
                </div>
              </label>
            </div>
            {selectedFile && !fileError && (
              <p className="font-['Montserrat'] font-medium text-[12px] leading-[120%] text-[#0177FB] mt-[8px] text-center">
                {selectedFile.name} {uploadedFileId && "✅ Загружен"}
              </p>
            )}
            {isUploading && (
              <p className="font-['Montserrat'] font-medium text-[12px] leading-[120%] text-[#FFA500] mt-[8px] text-center">
                Загрузка файла...
              </p>
            )}
            {fileError && (
              <p className="font-['Montserrat'] font-medium text-[12px] leading-[120%] text-[#FF4C00] mt-[8px] text-center">
                {fileError}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-[10px] bg-[#FFFFFF] rounded-[12px] py-[10px]">
          <div className="flex items-center gap-[12px] px-[10px]">
            <span className="font-['Montserrat'] font-regular text-[14px] leading-[100%] text-[#415170]">
              Введите ID транскрипта
            </span>
          </div>
          <div className="w-full h-[1px] bg-[#EBEDF1]"></div>
          <div className="flex px-[10px]">
            <div className="flex-1 flex items-center gap-[10px]">
              <img
                src={transcriptionIcon}
                alt="Transcription"
                className="w-[30px] h-[30px]"
                style={{
                  filter:
                    getTranscriptIconColor() === "#0177FB"
                      ? "brightness(0) saturate(100%) invert(27%) sepia(87%) saturate(3025%) hue-rotate(217deg) brightness(93%) contrast(101%)"
                      : getTranscriptIconColor() === "#FF4C00"
                      ? "brightness(0) saturate(100%) invert(39%) sepia(98%) saturate(3207%) hue-rotate(12deg) brightness(100%) contrast(105%)"
                      : "brightness(0) saturate(100%) invert(31%) sepia(11%) saturate(933%) hue-rotate(194deg) brightness(91%) contrast(86%)",
                }}
              />
              <div className="flex-1">
                <input
                  ref={transcriptInputRef}
                  type="text"
                  value={transcriptId}
                  onChange={handleTranscriptChange}
                  onClick={handleModalClick}
                  onMouseDown={handleModalMouseDown}
                  onMouseUp={handleModalMouseUp}
                  placeholder="Введите ID транскрипта"
                  className={`w-[250px] px-[16px] py-[12px] rounded-[8px] border font-['Montserrat'] text-[14px] leading-[100%] transition-colors ${
                    transcriptError
                      ? "border-[#FF4C00] bg-[#FFF8F8] text-[#FF4C00] placeholder-[#FF4C00]/50"
                      : "border-[transparent] bg-[#F6F6F6] text-[#415170] placeholder-[#BCBCBC] focus:border-[#0177FB] focus:outline-none"
                  }`}
                />
                {transcriptError && (
                  <p className="font-['Montserrat'] font-medium text-[12px] leading-[120%] text-[#FF4C00] mt-[8px]">
                    {transcriptError}
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={(e) => {
                handleModalClick(e);
                handleTranscriptSubmit();
              }}
              onMouseDown={handleModalMouseDown}
              className={`px-[24px] py-[12px] rounded-[8px] font-['Montserrat'] font-medium text-[14px] leading-[120%] transition-colors ${
                transcriptError
                  ? "bg-[#FF4C00] text-white hover:bg-[#E63E00]"
                  : "bg-[#0177FB] text-white hover:bg-[#0159C7]"
              }`}
            >
              Ок
            </button>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-[12px] mb-[10px] mt-[10px] px-[10px]">
        <button
          onClick={(e) => {
            handleModalClick(e);
            handleFileConfirm();
          }}
          onMouseDown={handleModalMouseDown}
          disabled={
            (!selectedFile ||
              isUploading ||
              !uploadedFileId ||
              !uploadedFileUrl) &&
            (!transcriptId.trim() || !!transcriptError)
          }
          className={`p-[10px] rounded-[8px] font-['Montserrat'] font-medium text-[12px] leading-[100%] transition-colors ${
            (selectedFile &&
              uploadedFileId &&
              uploadedFileUrl &&
              !isUploading) ||
            (transcriptId.trim() && !transcriptError)
              ? "bg-[#0177FB] text-white hover:bg-[#0159C7]"
              : "bg-[#EBEDF1] text-[#BCBCBC] cursor-not-allowed"
          }`}
        >
          {isUploading ? "Загрузка..." : "ОК"}
        </button>
      </div>
    </div>
  );
};

export default AudioSelectionModal;