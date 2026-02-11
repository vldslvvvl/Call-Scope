import React, { useState, useRef, useEffect } from "react";
import donwnloadIcon from "../../assets/icons/profile/download.svg";
import deleteIcon from "../../assets/icons/delete.svg";

interface UploadPhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (file: File) => void;
  onShowToast?: (message: string) => void;
}

const UploadPhotoModal: React.FC<UploadPhotoModalProps> = ({
  isOpen,
  onClose,
  onUpload,
  onShowToast,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);

  // Закрытие модального окна при клике вне его
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        modalRef.current &&
        !modalRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  // Очистка состояния при открытии/закрытии модального окна
  useEffect(() => {
    if (isOpen) {
      setSelectedFile(null);
      setFilePreview(null);
    } else {
      // Очищаем URL для предотвращения утечек памяти
      if (filePreview) {
        URL.revokeObjectURL(filePreview);
        setFilePreview(null);
      }
    }
  }, [isOpen]);

  // Форматирование размера файла
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Б";
    const k = 1024;
    const sizes = ["Б", "КБ", "МБ"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  // Валидация файла
  const validateFile = (file: File): string | null => {
    const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/gif"];
    const maxSize = 3 * 1024 * 1024; // 3MB

    if (!allowedTypes.includes(file.type)) {
      return "Поддерживаются только форматы PNG, JPEG и GIF";
    }

    if (file.size > maxSize) {
      return "Размер файла не должен превышать 3MB";
    }

    return null;
  };

  // Обработка выбора файла
  const handleFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const file = files[0];
    const error = validateFile(file);

    if (error) {
      alert(error);
      return;
    }

    // Устанавливаем выбранный файл и создаем превью
    setSelectedFile(file);
    const previewUrl = URL.createObjectURL(file);
    setFilePreview(previewUrl);
  };

  // Обработка drag & drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  // Обработка клика на кнопку выбора файла
  const handleChooseFileClick = () => {
    fileInputRef.current?.click();
  };

  // Обработка клика на кнопку с предотвращением всплытия
  const handleButtonClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Предотвращаем всплытие события
    handleChooseFileClick();
  };

  // Сохранение файла
  const handleSaveFile = () => {
    if (!selectedFile) return;

    onUpload(selectedFile);
    onClose();

    // Показываем toast сообщение
    if (onShowToast) {
      onShowToast("Фотография успешно загружена");
    }
  };

  // Удаление выбранного файла
  const handleDeleteFile = () => {
    if (filePreview) {
      URL.revokeObjectURL(filePreview);
    }
    setSelectedFile(null);
    setFilePreview(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div
        ref={modalRef}
        className="bg-white rounded-[16px] shadow-lg mx-[20px] overflow-hidden"
      >
        {/* Заголовок */}
        <div className="flex justify-between items-center w-full p-[10px] bg-[#F3F7FF]">
          <h2 className="text-[16px] font-semibold text-[#415170]">
            Изменить фото профиля
          </h2>
          <button
            onClick={onClose}
            className="w-[24px] h-[24px] flex items-center justify-center text-[#7685A1] hover:text-[#6B7280] transition-colors"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M18 6L6 18M6 6L18 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* Основная область */}
        <div className="p-[20px]">
          {!selectedFile ? (
            /* Первый шаг: Загрузка файла */
            <>
              {/* Область drag & drop */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`
                  w-[300px] py-[16px] px-[10px] border-2 border-dashed rounded-[12px] flex flex-col items-center justify-center cursor-pointer transition-colors
                  ${
                    isDragOver
                      ? "border-[#0177FB] bg-[#EFF6FF]"
                      : "border-[transparent] bg-[#F3F7FF]"
                  }
                `}
                onClick={handleChooseFileClick}
              >
                {/* Иконка загрузки */}
                <div className="w-[24px] h-[24px] mb-[10px] flex items-center justify-center">
                  <img
                    src={donwnloadIcon}
                    alt="download"
                    className="w-[24px] h-[24px]"
                  />
                </div>

                {/* Текст */}
                <p className="text-[12px] text-[#51607D] mb-[10px] font-regular leading-[100%]">
                  Перетащите фото сюда
                </p>
                <p className="text-[12px] text-[#51607D] mb-[10px] font-regular leading-[100%]">
                  Или
                </p>

                {/* Кнопка выбора файла */}
                <button
                  onClick={handleButtonClick}
                  className="bg-[#0177FB] text-white p-[10px] rounded-[8px] font-semibold text-[12px] leading-[100%] hover:bg-[#0159C7] transition-colors"
                >
                  Выбрать фото
                </button>
              </div>

              {/* Информация о ограничениях */}
              <p className="text-[10px] text-[#6B7280] mt-[6px] w-[300px]">
                загрузите файл в формате{" "}
                <span className="font-medium">PNG, JPEG</span> или{" "}
                <span className="font-medium">GIF</span>. Файл не должен
                превышать размер <span className="font-medium">3mb</span>
              </p>
            </>
          ) : (
            /* Второй шаг: Превью и сохранение */
            <div className="">
              <div className="flex items-start gap-[12px] mb-[20px]">
                {/* Превью изображения */}
                <div className="w-[300px] px-[10px] py-[16px] bg-[#F3F7FF] rounded-[12px] flex items-center gap-[12px]">
                  <div className="w-[70px] h-[70px] rounded-full overflow-hidden flex-shrink-0 bg-gray-200">
                    {filePreview && (
                      <img
                        src={filePreview}
                        alt="Превью фото"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>

                  {/* Информация о файле */}
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-regular text-[#51607D] truncate mb-[1px]">
                      {selectedFile.name}
                    </p>
                    <p className="text-[10px] text-[#51607D]">
                      {formatFileSize(selectedFile.size)}
                    </p>
                  </div>

                  {/* Кнопка удаления */}
                  <button
                    onClick={handleDeleteFile}
                    className="w-[30px] h-[30px] bg-[#FFFFFF] flex items-center justify-center flex-shrink-0 hover:bg-gray-100 rounded transition-colors"
                  >
                    <img
                      src={deleteIcon}
                      alt="Удалить"
                      className="w-[20px] h-[20px]"
                    />
                  </button>
                </div>
              </div>
              {/* Кнопка сохранения */}
              <button
                onClick={handleSaveFile}
                className="w-full bg-[#0177FB] text-white py-[12px] rounded-[8px] font-semibold text-[12px] leading-[100%] hover:bg-[#0159C7] transition-colors"
              >
                Сохранить
              </button>
            </div>
          )}

          {/* Скрытый input для выбора файлов */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/gif"
            onChange={(e) => handleFileSelect(e.target.files)}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
};

export default UploadPhotoModal;
