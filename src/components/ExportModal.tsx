import React, { useEffect, useRef } from "react";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalCount: number;
  isLoading?: boolean;
  fileName: string;
  onFileNameChange: (value: string) => void;
  onExport: (fileName: string) => void;
  viewName?: string | null;
  isExporting?: boolean;
  exportProgress?: number;
  exportSuccess?: boolean;
  exportedFileUrl?: string | null;
}

const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  totalCount,
  isLoading = false,
  fileName,
  onFileNameChange,
  onExport,
  viewName = null,
  isExporting = false,
  exportProgress = 0,
  exportSuccess = false,
  exportedFileUrl = null,
}) => {
  const modalRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isExporting) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, isExporting]);

  if (!isOpen) {
    return null;
  }

  const handleOverlayClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (modalRef.current && !modalRef.current.contains(event.target as Node) && !isExporting) {
      onClose();
    }
  };

  // Функция для генерации названия файла
  const generateFileName = (): string => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, "0");
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const year = today.getFullYear();
    const dateStr = `${day}.${month}.${year}`;
    
    const viewNameStr = viewName || "Текущий";
    return `Экспорт "${viewNameStr}" ${dateStr}`;
  };

  const handleFileNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onFileNameChange(event.target.value);
  };

  const handleExport = () => {
    if (isLoading || totalCount === 0 || isExporting) {
      return;
    }

    // Если название файла пустое, используем автогенерацию
    const finalFileName = fileName.trim() || generateFileName();
    if (!fileName.trim()) {
      onFileNameChange(finalFileName);
    }

    // Передаем финальное название файла в колбэк экспорта
    onExport(finalFileName);
  };

  const handleDownloadFile = () => {
    if (exportedFileUrl) {
      const link = document.createElement("a");
      link.href = exportedFileUrl;
      link.download = `${fileName || generateFileName()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#050810]/60  p-4"
      onMouseDown={handleOverlayClick}
    >
      <div
        ref={modalRef}
        className="w-[430px] rounded-[12px] bg-white shadow-xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between p-[10px] bg-[#F3F7FF] rounded-t-[8px]">
          <p className="font-['Montserrat'] text-[14px] font-semibold text-[#415170]">
            Экспорт в CSV
          </p>
          <button
            onClick={onClose}
            className="flex w-[20px] h-[20px] items-center justify-center rounded-[6px] text-[#67758F] transition-colors hover:bg-[#F3F7FF] hover:text-[#0177FB]"
            aria-label="Закрыть"
            type="button"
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

        <div className="flex flex-col gap-[10px] px-[10px] py-[10px]">
          {exportSuccess ? (
            <>
              <div className="flex flex-col items-center justify-center gap-[16px] py-[20px]">
                <div className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#10B981]/10">
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M20 6L9 17L4 12"
                      stroke="#10B981"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="flex flex-col items-center gap-[4px]">
                  <span className="font-['Montserrat'] text-[16px] font-semibold text-[#415170]">
                    Экспорт завершен!
                  </span>
                  <span className="font-['Montserrat'] text-[12px] text-[#67758F]">
                    Выгружено {totalCount} {totalCount === 1 ? 'задача' : totalCount < 5 ? 'задачи' : 'задач'}
                  </span>
                </div>
                <button
                  onClick={handleDownloadFile}
                  className="flex items-center gap-[8px] rounded-[8px] bg-[#0177FB] px-[16px] py-[10px] font-['Montserrat'] text-[12px] font-semibold text-white transition-colors hover:bg-[#0159C7]"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M7 10L12 15L17 10"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M12 15V3"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Скачать файл
                </button>
              </div>
            </>
          ) : isExporting ? (
            <>
              <div className="flex flex-col items-center justify-center gap-[16px] py-[20px]">
                <div className="flex h-[60px] w-[60px] items-center justify-center">
                  <svg
                    className="h-[60px] w-[60px] animate-spin text-[#0177FB]"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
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
                </div>
                <div className="flex flex-col items-center gap-[4px]">
                  <span className="font-['Montserrat'] text-[16px] font-semibold text-[#415170]">
                    Экспортируем данные...
                  </span>
                  <span className="font-['Montserrat'] text-[12px] text-[#67758F]">
                    {Math.round(exportProgress)}%
                  </span>
                </div>
                <div className="w-full px-[20px]">
                  <div className="h-[6px] w-full rounded-full bg-[#EFF6FF]">
                    <div
                      className="h-full rounded-full bg-[#0177FB] transition-all duration-300"
                      style={{ width: `${exportProgress}%` }}
                    />
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <div className="flex flex-wrap gap-[10px]">
                  <div className="flex items-center gap-[6px] rounded-[8px] bg-[#F3F7FF] px-[10px] py-[8px]">
                    <span className="font-['Montserrat'] text-[12px] font-medium text-[#67758F]">
                      Задач:
                    </span>
                    <span className="font-['Montserrat'] text-[12px] font-medium text-[#415170]">
                      {isLoading ? "..." : totalCount}
                    </span>
                  </div>
                </div>
              </div>

              <div className="h-[1px] w-full bg-[#EFF6FF]" />

              <div className="flex flex-col">
                <label className="font-['Montserrat'] text-[14px] font-regular text-[#415170] ml-[6px]">
                  Название файла <span className="text-[#A9B3C1]">(опционально)</span>
                </label>
                <input
                  value={fileName}
                  onChange={handleFileNameChange}
                  placeholder="Введите название файла"
                  className="h-[38px] rounded-[8px] border border-[transparent] bg-[#F6F6F6] px-[10px] font-['Montserrat'] text-[12px] text-[#415170] outline-none transition-colors placeholder:text-[#A9B3C1] placeholder:font-semibold focus:border-[#0177FB]"
                />
              </div>
            </>
          )}
        </div>

        {!isExporting && !exportSuccess && (
          <div className="flex items-center justify-between border-t border-[#EFF6FF] mx-[10px] py-[10px]">
            {isLoading ? (
              <div className="flex items-center gap-[8px] text-[#67758F]">
                <svg
                  className="h-[16px] w-[16px] animate-spin text-[#0177FB]"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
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
                <span className="font-['Montserrat'] text-[12px] text-[#67758F]">
                  Загружаем данные...
                </span>
              </div>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-[12px]">
              <button
                onClick={onClose}
                disabled={isLoading}
                className={`h-[28px] rounded-[8px] px-[10px] font-['Montserrat'] text-[12px] font-semibold transition-colors ${
                  isLoading
                    ? "bg-[#C5D5F5] text-white cursor-not-allowed"
                    : "bg-[#F3F7FF] text-[#415170] hover:bg-[#EFF6FF]"
                }`}
                type="button"
              >
                Отмена
              </button>
              <button
                onClick={handleExport}
                disabled={isLoading || totalCount === 0}
                className={`h-[28px] rounded-[8px] px-[10px] font-['Montserrat'] text-[12px] font-semibold text-white transition-colors ${
                  isLoading || totalCount === 0
                    ? "bg-[#C5D5F5] cursor-not-allowed"
                    : "bg-[#0177FB] hover:bg-[#0159C7]"
                }`}
                type="button"
              >
                Экспорт
              </button>
            </div>
          </div>
        )}

        {exportSuccess && (
          <div className="flex items-center justify-center border-t border-[#EFF6FF] mx-[10px] py-[10px]">
            <button
              onClick={onClose}
              className="h-[28px] rounded-[8px] px-[10px] font-['Montserrat'] text-[12px] font-semibold bg-[#F3F7FF] text-[#415170] hover:bg-[#EFF6FF] transition-colors"
              type="button"
            >
              Закрыть
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExportModal;

