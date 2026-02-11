import React, { useState, useEffect } from "react";
import { getFromApi } from "../services/apiClient";
import arrowIcon from "../assets/icons/arrow.svg";
import checkIcon from "../assets/icons/check.svg";
import closeIcon from "../assets/icons/close.svg";
import { logger } from "../utils/logger";

// Типы данных
type StageType = {
  id: number;
  name: string;
  checked: boolean;
};

type StagesStateType = {
  [key: number]: StageType[];
};

// Компонент для выбора воронки
const FunnelItem: React.FC<{
  name: string;
  checked: boolean;
  onChange: () => void;
}> = ({ name, checked, onChange }) => {
  return (
    <div
      className="flex items-center mb-[8px] cursor-pointer"
      onClick={onChange}
    >
      <div
        className={`w-[16px] h-[16px] mr-[10px] rounded flex items-center justify-center ${
          checked ? "bg-[#0177FB]" : "border border-[#EBEDF1]"
        }`}
      >
        {checked && (
          <img
            src={checkIcon}
            alt="Выбрано"
            className="w-[12px] h-[12px]"
            style={{ filter: "invert(100%)" }}
          />
        )}
      </div>
      <span className="font-['Montserrat'] font-medium text-[12px] text-[#415170] leading-[100%]">
        {name}
      </span>
    </div>
  );
};

// Компонент для выбора этапа
const StageItem: React.FC<{
  name: string;
  checked: boolean;
  onChange: () => void;
}> = ({ name, checked, onChange }) => {
  return (
    <div
      className="flex items-center mb-[8px] cursor-pointer"
      onClick={onChange}
    >
      <div
        className={`w-[16px] h-[16px] mr-[10px] rounded flex items-center justify-center ${
          checked ? "bg-[#0177FB]" : "border border-[#EBEDF1]"
        }`}
      >
        {checked && (
          <img
            src={checkIcon}
            alt="Выбрано"
            className="w-[12px] h-[12px]"
            style={{ filter: "invert(100%)" }}
          />
        )}
      </div>
      <span className="font-['Montserrat'] font-medium text-[12px] text-[#415170] leading-[100%]">
        {name}
      </span>
    </div>
  );
};

// Компонент для работы с воронками
const BitrixPipelinesFix: React.FC<{
  integrationId: string;
  isVisible: boolean;
}> = ({ integrationId, isVisible }) => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [funnelData, setFunnelData] = useState<
    Array<{ id: number; name: string; checked: boolean }>
  >([]);
  const [stagesData, setStagesData] = useState<StagesStateType>({});
  const [filterModes, setFilterModes] = useState<
    Record<number, "include" | "exclude">
  >({});

  // Функция для загрузки воронок и этапов
  const fetchPipelinesAndStages = async () => {
    if (!integrationId || !isVisible) return;

    setIsLoading(true);
    setError(null);

    try {
      const data = await getFromApi<any[]>(`/crm/bitrix24/pipelines_and_statuses/${integrationId}`);

      if (!Array.isArray(data)) {
        throw new Error("Данные воронок имеют неверный формат");
      }

      // Преобразуем данные в нужный формат
      const pipelinesData = data.map((pipeline: any) => ({
        id: pipeline.id,
        name: pipeline.name,
        checked: false,
      }));

      setFunnelData(pipelinesData);

      // Создаем структуру для этапов
      const stagesMap: StagesStateType = {};

      data.forEach((pipeline: any) => {
        try {
          if (!Array.isArray(pipeline.stages)) {
            stagesMap[pipeline.id] = [];
            return;
          }

          stagesMap[pipeline.id] = pipeline.stages.map((stage: any) => ({
            id: stage.ID
              ? parseInt(String(stage.ID))
              : stage.SORT
              ? parseInt(String(stage.SORT))
              : 0,
            name: stage.NAME || "Без названия",
            checked: false,
          }));
        } catch (err) {
          logger.error(
            `Ошибка обработки этапов для воронки ${pipeline.id}:`,
            err
          );
          stagesMap[pipeline.id] = [];
        }
      });

      setStagesData(stagesMap);

      // Инициализируем режимы фильтрации для всех воронок
      const initialFilterModes: Record<number, "include" | "exclude"> = {};
      data.forEach((pipeline: any) => {
        initialFilterModes[pipeline.id] = "include";
      });

      setFilterModes(initialFilterModes);
    } catch (error) {
      logger.error("Ошибка при загрузке воронок Bitrix24:", error);
      setError(error instanceof Error ? error.message : "Неизвестная ошибка");
    } finally {
      setIsLoading(false);
    }
  };

  // Загружаем данные при монтировании компонента или изменении параметров
  useEffect(() => {
    if (isVisible) {
      fetchPipelinesAndStages();
    }
  }, [integrationId, isVisible]);

  // Обработчик изменения выбора воронки
  const handleFunnelChange = (funnelId: number) => {
    setFunnelData(
      funnelData.map((funnel) =>
        funnel.id === funnelId
          ? { ...funnel, checked: !funnel.checked }
          : funnel
      )
    );
  };

  // Обработчик изменения выбора этапа
  const handleStageChange = (funnelId: number, stageId: number) => {
    setStagesData((prevStages) => ({
      ...prevStages,
      [funnelId]: prevStages[funnelId].map((stage) =>
        stage.id === stageId ? { ...stage, checked: !stage.checked } : stage
      ),
    }));
  };

  // Обработчик изменения режима фильтрации
  const handleFilterModeChange = (
    funnelId: number,
    mode: "include" | "exclude"
  ) => {
    setFilterModes((prevModes) => ({
      ...prevModes,
      [funnelId]: mode,
    }));
  };

  // Компонент для отображения ошибки
  const ErrorMessage: React.FC<{
    message: string;
    onRetry: () => void;
  }> = ({ message, onRetry }) => {
    return (
      <div className="py-4 text-center">
        <p className="font-['Montserrat'] text-[12px] text-[#FF4C00] mb-2">
          {message}
        </p>
        <button
          className="bg-[#0177FB] text-white py-1 px-4 rounded text-sm font-medium"
          onClick={onRetry}
        >
          Попробовать снова
        </button>
      </div>
    );
  };

  // Компонент для отображения дропдауна с этапами
  const StageDropdown: React.FC<{
    funnelId: number;
    funnelName: string;
    stages: StageType[];
    filterMode: "include" | "exclude";
    onFilterModeChange: (funnelId: number, mode: "include" | "exclude") => void;
    onStageChange: (stageId: number) => void;
  }> = ({
    funnelId,
    funnelName,
    stages,
    filterMode,
    onFilterModeChange,
    onStageChange,
  }) => {
    const [isExpanded, setIsExpanded] = useState<boolean>(false);

    return (
      <div className="mt-[15px] mr-[15px]">
        <div
          className={`flex items-center justify-between w-[220px] h-[38px] rounded-[6px] cursor-pointer px-[10px] border ${
            filterMode === "exclude" ? "border-[#FF4C00]" : "border-[#EBEDF1]"
          }`}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-center">
            <div className="flex items-center justify-center w-[18px] h-[18px] mr-[10px]">
              <img
                src={filterMode === "include" ? checkIcon : closeIcon}
                alt={filterMode === "include" ? "Включает" : "Исключает"}
                className="w-[16px] h-[16px]"
                style={{
                  filter:
                    filterMode === "include"
                      ? "invert(22%) sepia(99%) saturate(1659%) hue-rotate(97deg) brightness(93%) contrast(103%)"
                      : "invert(37%) sepia(75%) saturate(1906%) hue-rotate(348deg) brightness(100%) contrast(107%)",
                }}
              />
            </div>
            <span className="font-['Montserrat'] font-medium text-[12px] text-[#415170] leading-[100%]">
              {funnelName}
            </span>
          </div>
          <div className="flex items-center">
            <div className="flex items-center justify-center w-[18px] h-[18px]">
              <img
                src={arrowIcon}
                alt="Развернуть"
                className={`w-[18px] h-[18px] transition-transform ${
                  isExpanded ? "rotate-90" : "-rotate-90"
                }`}
                style={{
                  filter:
                    "invert(29%) sepia(15%) saturate(780%) hue-rotate(179deg) brightness(91%) contrast(88%)",
                }}
              />
            </div>
          </div>
        </div>

        {isExpanded && (
          <div className="mt-[10px] pl-[10px]">
            <div className="flex items-center mb-[10px]">
              <button
                className={`flex items-center justify-center py-[5px] px-[10px] rounded-[4px] mr-[5px] ${
                  filterMode === "include"
                    ? "bg-[#0177FB] text-white"
                    : "bg-[#F9F9F9] text-[#415170]"
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  onFilterModeChange(funnelId, "include");
                }}
              >
                <span className="font-['Montserrat'] font-medium text-[10px] leading-[100%]">
                  Включать
                </span>
              </button>
              <button
                className={`flex items-center justify-center py-[5px] px-[10px] rounded-[4px] ${
                  filterMode === "exclude"
                    ? "bg-[#FF4C00] text-white"
                    : "bg-[#F9F9F9] text-[#415170]"
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  onFilterModeChange(funnelId, "exclude");
                }}
              >
                <span className="font-['Montserrat'] font-medium text-[10px] leading-[100%]">
                  Исключать
                </span>
              </button>
            </div>

            <div className="flex flex-col max-h-[200px] overflow-y-auto">
              {stages.map((stage) => (
                <StageItem
                  key={stage.id}
                  name={stage.name}
                  checked={stage.checked}
                  onChange={() => onStageChange(stage.id)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (!isVisible) return null;

  return (
    <div className="mb-[20px]">
      <h2 className="font-['Montserrat'] font-semibold text-[16px] text-[#415170] ml-[10px] mb-[15px] leading-[100%]">
        Фильтры по этапам/воронкам
      </h2>
      <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
        <div className="flex justify-between items-center">
          <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
            Воронки и этапы
          </h3>
          {isLoading && (
            <span className="font-['Montserrat'] text-[12px] text-[#92929D] leading-[100%]">
              Загрузка...
            </span>
          )}
        </div>

        <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>

        {error ? (
          <ErrorMessage
            message={`Ошибка при загрузке воронок: ${error}`}
            onRetry={fetchPipelinesAndStages}
          />
        ) : funnelData.length > 0 ? (
          <div className="flex flex-col">
            {/* Отображение для выбора воронок */}
            <div className="mb-4">
              <div className="font-['Montserrat'] text-[12px] text-[#7F8899] mb-2">
                Выберите воронки для фильтрации:
              </div>
              <div className="max-h-[200px] overflow-y-auto">
                {funnelData.map((funnel) => (
                  <FunnelItem
                    key={funnel.id}
                    name={funnel.name}
                    checked={funnel.checked}
                    onChange={() => handleFunnelChange(funnel.id)}
                  />
                ))}
              </div>
            </div>

            {/* Отображение для выбранных воронок */}
            {funnelData.filter((f) => f.checked).length > 0 && (
              <div className="mt-2">
                <div className="h-[1px] bg-[#F6F6F6] w-full my-[10px]"></div>

                <div className="font-['Montserrat'] text-[12px] text-[#7F8899] mb-2">
                  Настройка этапов выбранных воронок:
                </div>

                <div className="flex flex-wrap">
                  {funnelData
                    .filter((funnel) => funnel.checked)
                    .map(
                      (funnel) =>
                        stagesData[funnel.id] && (
                          <StageDropdown
                            key={funnel.id}
                            funnelId={funnel.id}
                            funnelName={funnel.name}
                            stages={stagesData[funnel.id]}
                            onStageChange={(stageId) =>
                              handleStageChange(funnel.id, stageId)
                            }
                            filterMode={filterModes[funnel.id] || "include"}
                            onFilterModeChange={handleFilterModeChange}
                          />
                        )
                    )}
                </div>
              </div>
            )}
          </div>
        ) : !isLoading ? (
          <div className="text-center py-4">
            <p className="font-['Montserrat'] text-[12px] text-[#7F8899]">
              Нет доступных воронок. Проверьте настройки интеграции.
            </p>
          </div>
        ) : (
          <div className="text-center py-4">
            <p className="font-['Montserrat'] text-[12px] text-[#7F8899]">
              Загрузка воронок...
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default BitrixPipelinesFix;
