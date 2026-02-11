import React, { useRef, useEffect, useState } from "react";

// Интерфейсы для данных
interface ModeApiResponse {
  id: number;
  name: string | null;
  description?: string;
  settings?: string;
  created?: string;
  updated?: string;
  data?: string;
  full_json?: any;
  insert_row?: number;
  mode_id?: number | null;
  params?: string | null;
  sheet_id?: string | null;
  tg_link?: string | null;
  [key: string]: any;
}

interface ModeParams {
  context?: string;
  final_model?: string;
  max_output_size?: number;
  questions?: Array<{
    name: string;
    index: number;
    question: string;
    context?: string;
    answer_format?: string;
    answer_type?: string;
    answer_options?: string[];
    coloring_enabled?: boolean;
    variant_colors?: Record<string, string>;
    data?: {
      frontend?: {
        css?: {
          width?: number;
          fixed?: boolean;
          filled?: boolean;
          inversion?: boolean;
        };
      };
    };
  }>;
}

interface ReportApiResponse {
  id: number;
  created: string;
  name: string;
  description: string;
  priority: number;
  integration_id: number;
  mode_id: number;
  mode?: {
    id: number;
    name: string;
  };
  settings: string;
  filters: string;
  crm_data: string;
  context?: string;
  active: boolean;
}

interface CrmQuestion {
  entity_type: string;
  crm_id: string;
  name: string;
  options: Array<{
    VALUE: string;
    ID?: string;
  }>;
}

// Интерфейс для пропсов компонента
interface GeneralSettingsTabProps {
  // Состояния для промпта и sheet_id
  currentPrompt: string;
  setCurrentPrompt: (prompt: string) => void;
  sheetId: string | null;
  setSheetId: (sheetId: string | null) => void;

  // Данные для предпросмотра
  modeData: ModeApiResponse | null;
  modeParams: ModeParams | null;
  questions: any[];
  reportData: ReportApiResponse | null;
  crmQuestions: CrmQuestion[];
}

const GeneralSettingsTab: React.FC<GeneralSettingsTabProps> = ({
  currentPrompt,
  setCurrentPrompt,
  sheetId,
  setSheetId,
  modeData,
  modeParams,
  questions,
  reportData,
}) => {
  const promptTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Состояния для модальных окон
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isReportPreviewModalOpen, setIsReportPreviewModalOpen] =
    useState(false);

  // Функция для автоматического изменения высоты textarea
  const adjustTextareaHeight = (element: HTMLTextAreaElement) => {
    element.style.height = "auto";
    const newHeight = Math.max(120, Math.min(400, element.scrollHeight));
    element.style.height = `${newHeight}px`;
  };

  // Обработчик изменения текста в textarea с автоматическим изменением высоты
  const handlePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCurrentPrompt(e.target.value);
    adjustTextareaHeight(e.target);
  };

  // Обработчик изменения sheet_id
  const handleSheetIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSheetId(e.target.value ? e.target.value : null);
  };

  // useEffect для автоматического изменения высоты textarea при изменении currentPrompt
  useEffect(() => {
    if (promptTextareaRef.current) {
      adjustTextareaHeight(promptTextareaRef.current);
    }
  }, [currentPrompt]);

  // useEffect для инициализации высоты textarea при первом рендере
  useEffect(() => {
    if (promptTextareaRef.current && currentPrompt) {
      adjustTextareaHeight(promptTextareaRef.current);
    }
  }, []);

  // Обработчики модальных окон
  const handleOpenPreview = () => {
    setIsPreviewModalOpen(true);
  };

  const handleClosePreview = () => {
    setIsPreviewModalOpen(false);
  };

  const handleOpenReportPreview = () => {
    setIsReportPreviewModalOpen(true);
  };

  const handleCloseReportPreview = () => {
    setIsReportPreviewModalOpen(false);
  };

  // Функция для получения тела запроса обновления режима (для предпросмотра)
  const getUpdateRequestBody = () => {
    if (!modeData || !modeParams) return null;

    const updatedParams: ModeParams = {
      ...modeParams,
      questions: questions,
    };

    // Парсим поле data как объект для предпросмотра
    let parsedData = {};
    if (modeData.data) {
      try {
        parsedData = JSON.parse(modeData.data);
      } catch {
        parsedData = {}; // Если не удается распарсить, используем пустой объект
      }
    }

    return {
      ...modeData,
      sheet_id: sheetId, // sheet_id передается в основном теле сущности
      data: JSON.stringify(parsedData),
      params: JSON.stringify(updatedParams),
    };
  };

  // Функция для получения данных предпросмотра репорта
  const getReportPreviewData = () => {
    if (!reportData) return null;

    return {
      ...reportData,
      context: currentPrompt, // Используем текущий промпт
    };
  };

  return (
    <div className="h-full flex flex-col">
      {/* Секция "Текущий промт" */}
      <div className="bg-[#F6F6F6] rounded-[8px] p-[10px] mb-[10px]">
        {/* Заголовок */}
        <div className="border-b border-[#EBEDF1] pb-[10px] mb-[10px]">
          <div className="flex items-center justify-between">
            <h3 className="font-['Montserrat'] font-medium text-[14px] leading-[100%] text-[#415170]">
              Текущий промт
            </h3>
            <div className="flex gap-[8px]">
              <button
                onClick={handleOpenPreview}
                className="px-[12px] py-[6px] bg-[#EFF6FF] text-[#415170] font-['Montserrat'] font-medium text-[12px] leading-[100%] rounded-[6px] hover:bg-[#D9E7FF] transition-colors"
              >
                Предпросмотр мода
              </button>
              <button
                onClick={handleOpenReportPreview}
                className="px-[12px] py-[6px] bg-[#0177FB] text-white font-['Montserrat'] font-medium text-[12px] leading-[100%] rounded-[6px] hover:bg-[#0159C7] transition-colors"
              >
                Предпросмотр репорта
              </button>
            </div>
          </div>
        </div>

        {/* Инпут и кнопка */}
        <div className="space-y-[16px]">
          <div>
            <textarea
              ref={promptTextareaRef}
              value={currentPrompt}
              onChange={handlePromptChange}
              placeholder="Введите значение"
              className="bg-transparent w-full min-h-[120px] max-h-[400px] font-['Montserrat'] text-[14px] text-[#415170] placeholder-[#BCBCBC] focus:outline-none focus:border-[#0177FB] transition-colors resize-y overflow-y-auto"
              style={{
                height: "auto",
                minHeight: "120px",
                maxHeight: "400px",
              }}
            />
          </div>

          {/* Инпут для sheet_id */}
          <div>
            <label className="block text-[12px] font-['Montserrat'] font-medium text-[#67758F] mb-[8px]">
              Sheet ID
            </label>
            <input
              type="text"
              value={sheetId || ""}
              onChange={handleSheetIdChange}
              placeholder="Введите Sheet ID"
              className="bg-transparent w-full h-[40px] px-[12px] border border-[#E0E0E0] rounded-[6px] font-['Montserrat'] text-[14px] text-[#415170] placeholder-[#BCBCBC] focus:outline-none focus:border-[#0177FB] transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Модальное окно предпросмотра */}
      {isPreviewModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-[10px] max-w-[800px] w-full max-h-[80vh] overflow-hidden">
            <div className="p-[20px] border-b border-[#EBEDF1]">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-['Montserrat'] font-semibold text-[16px] leading-[100%] text-[#415170]">
                    Предпросмотр данных режима
                  </h2>
                  <p className="text-[12px] text-[#67758F] mt-[4px]">
                    Создано колонок: {questions.length}
                  </p>
                </div>
                <button
                  onClick={handleClosePreview}
                  className="w-[24px] h-[24px] flex items-center justify-center hover:bg-[#F6F6F6] rounded-[4px] transition-colors"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 14 14"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M13 1L1 13M1 1L13 13"
                      stroke="#67758F"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            </div>
            <div className="p-[20px] overflow-auto max-h-[60vh]">
              <pre className="bg-[#F6F6F6] rounded-[8px] p-[15px] text-[12px] font-mono overflow-auto whitespace-pre-wrap break-words">
                {JSON.stringify(getUpdateRequestBody(), null, 2)}
              </pre>
            </div>
            <div className="p-[20px] border-t border-[#EBEDF1] flex justify-end gap-[12px]">
              <button
                onClick={handleClosePreview}
                className="px-[16px] py-[8px] bg-[#EFF6FF] text-[#415170] font-['Montserrat'] font-medium text-[12px] leading-[100%] rounded-[6px] hover:bg-[#D9E7FF] transition-colors"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно предпросмотра репорта */}
      {isReportPreviewModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-[10px] max-w-[800px] w-full max-h-[80vh] overflow-hidden">
            <div className="p-[20px] border-b border-[#EBEDF1]">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-['Montserrat'] font-semibold text-[16px] leading-[100%] text-[#415170]">
                    Предпросмотр данных репорта
                  </h2>
                  <p className="text-[12px] text-[#67758F] mt-[4px]">
                    Текущее состояние репорта с учетом изменений
                  </p>
                </div>
                <button
                  onClick={handleCloseReportPreview}
                  className="w-[24px] h-[24px] flex items-center justify-center hover:bg-[#F6F6F6] rounded-[4px] transition-colors"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 14 14"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M13 1L1 13M1 1L13 13"
                      stroke="#67758F"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            </div>
            <div className="p-[20px] overflow-auto max-h-[60vh]">
              <pre className="bg-[#F6F6F6] rounded-[8px] p-[15px] text-[12px] font-mono overflow-auto whitespace-pre-wrap break-words">
                {JSON.stringify(getReportPreviewData(), null, 2)}
              </pre>
            </div>
            <div className="p-[20px] border-t border-[#EBEDF1] flex justify-end gap-[12px]">
              <button
                onClick={handleCloseReportPreview}
                className="px-[16px] py-[8px] bg-[#EFF6FF] text-[#415170] font-['Montserrat'] font-medium text-[12px] leading-[100%] rounded-[6px] hover:bg-[#D9E7FF] transition-colors"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GeneralSettingsTab;
