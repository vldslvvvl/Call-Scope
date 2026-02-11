import React, { useState, useEffect, useRef, useCallback } from "react";
import { logger } from "../../utils/logger";
import { mockPipelinesAndStatuses } from "../../services/demo/mockData";
import { fetchReportById } from "../../services/demo/reportsService";
import arrowIcon from "../../assets/icons/arrow.svg";
import checkIcon from "../../assets/icons/check.svg";
import closeIcon from "../../assets/icons/close.svg";
import closeRedIcon from "../../assets/icons/close_red.svg";

// Типы для воронок и статусов
type Pipeline = {
  id: number;
  name: string;
  checked?: boolean;
  filterMode?: "include" | "exclude";
  statuses: Status[];
};

type Status = {
  id: number | string;
  name: string;
  checked?: boolean;
  filterMode?: "include" | "exclude";
  pipeline_id?: number;
  pipeline_name?: string;
  status_id?: string;
};

// Типы для данных от сервера
type ServerPipeline = {
  id: number;
  name: string;
  statuses?: ServerStatus[];
};

type ServerStatus = {
  id: number | string;
  name: string;
  pipeline_id?: number;
  SORT?: number | string;
  STATUS_ID?: string;
  NAME?: string;
};

type SelectedPipeline = {
  id: number;
  filter_mode?: "include" | "exclude";
};

type SelectedStatus = {
  id: number | string;
  pipeline_id: number;
  filter_mode?: "include" | "exclude";
};

// Расширим тип ответа сервера для включения данных выбранных статусов/воронок
type ServerResponse = {
  pipelines?: ServerPipeline[];
  selected_pipelines?: SelectedPipeline[];
  selected_statuses?: SelectedStatus[];
  statuses_in?: (number | string)[];
  statuses_not_in?: (number | string)[];
  pipelines_in?: (number | SelectedPipeline)[];
  pipelines_not_in?: (number | SelectedPipeline)[];
};

interface PipelinesAndStatusesProps {
  currentIntegrationType: "bitrix24" | "amocrm";
  integrationId: string | undefined;
  reportId?: string | undefined;
  onDataUpdate?: (data: { pipelines: Pipeline[] }) => void;
}

// Добавляем кнопку повтора запроса для отображения в случае ошибки
const RetryButton = ({
  onClick,
  label = "Повторить",
}: {
  onClick: () => void;
  label?: string;
}) => (
  <button
    className="ml-4 px-3 py-1 bg-red-100 rounded-md text-red-600 text-xs hover:bg-red-200"
    onClick={onClick}
  >
    {label}
  </button>
);

// Отдельный компонент для дропдауна статусов
const StatusDropdown: React.FC<{
  pipeline: Pipeline;
  onStatusChange: (pipeline: Pipeline, status: Status) => void;
  onRemovePipeline: (pipeline: Pipeline) => void;
}> = ({ pipeline, onStatusChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [statusFilterMode, setStatusFilterMode] = useState<
    "include" | "exclude"
  >("include");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Обработчик изменения статуса с учетом режима
  const handleStatusSelect = (status: Status) => {
    // Создаем копию статуса вместо измененной ссылки на тот же объект
    const updatedStatus = {
      ...status,
      checked: !status.checked,
      // Устанавливаем режим фильтрации только если статус становится выбранным
      ...(status.checked ? {} : { filterMode: statusFilterMode }),
    };

    // Вызываем функцию обратного вызова с обновленным статусом
    onStatusChange(pipeline, updatedStatus);
  };

  return (
    <div className="relative w-[220px]" ref={dropdownRef}>
      <div
        className={`flex justify-between items-center p-[10px] cursor-pointer ${
          isOpen
            ? "bg-transparent border border-[#0177FB] rounded-b-[0px] rounded-t-[8px]"
            : "bg-transparent border border-[#EFF6FF] rounded-[8px]"
        }`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="text-[12px] text-[#415170]">
          {pipeline.statuses.filter((s) => s.checked).length > 0
            ? `${pipeline.name} (${
                pipeline.statuses.filter((s) => s.checked).length
              })`
            : pipeline.name}
        </span>
        <img
          src={arrowIcon}
          alt="Развернуть"
          className={`w-[22px] h-[22px] transform ${
            isOpen ? "rotate-90" : "-rotate-90"
          }`}
          style={{
            filter:
              "invert(29%) sepia(91%) saturate(1954%) hue-rotate(202deg) brightness(95%) contrast(98%)",
          }}
        />
      </div>

      {isOpen && (
        <div
          className="absolute z-10 w-full border border-[#EFF6FF] rounded-b-[8px] bg-white custom-scrollbar"
          style={{
            scrollbarWidth: "thin",
            scrollbarColor: "#0177FB #EFF6FF",
          }}
        >
          {/* Кнопки переключения режима фильтрации для статусов */}
          <div className="flex w-full px-[2px] pt-[10px]">
            <button
              className={`flex-1 py-[10px] text-[12px] font-semibold leading-[100%] ml-[8px] ${
                statusFilterMode === "include"
                  ? "bg-[#EFF6FF] rounded-[8px] text-[#0177FB]"
                  : "text-[#464646]"
              }`}
              onClick={(e) => {
                e.stopPropagation();
                setStatusFilterMode("include");
              }}
            >
              <span>Включает</span>
            </button>
            <button
              className={`flex-1 py-[10px] text-[12px] font-semibold leading-[100%] mr-[8px] ${
                statusFilterMode === "exclude"
                  ? "bg-[#fef2f2] rounded-[8px] text-[#FF4C00]"
                  : "text-[#464646]"
              }`}
              onClick={(e) => {
                e.stopPropagation();
                setStatusFilterMode("exclude");
              }}
            >
              <span>Исключает</span>
            </button>
          </div>

          {/* Разделитель */}
          <div className="h-[1px] bg-[#EFF6FF] my-[10px] mx-[10px]"></div>

          <div className="p-[10px] max-h-[300px] overflow-y-auto">
            {pipeline.statuses.map((status) => (
              <div
                key={status.id}
                className="flex items-center cursor-pointer hover:bg-[#EFF6FF] rounded-[4px]"
                onClick={(e) => {
                  e.stopPropagation();
                  handleStatusSelect(status);
                }}
              >
                <div className="w-[24px] h-[24px] flex items-center justify-center">
                  <div
                    className={`w-[14px] h-[14px] border rounded-[4px] flex items-center justify-center ${
                      status.checked
                        ? status.filterMode === "exclude"
                          ? "border-[#FF4C00]"
                          : "border-[#0177FB]"
                        : "border-[#CACACA]"
                    }`}
                  >
                    {status.checked &&
                      (status.filterMode === "exclude" ? (
                        <img
                          src={closeRedIcon}
                          alt="Исключено"
                          className="w-[8px] h-[8px]"
                        />
                      ) : (
                        <img
                          src={checkIcon}
                          alt="Выбрано"
                          className="w-[6px] h-[5px]"
                        />
                      ))}
                  </div>
                </div>
                <span
                  className={`ml-2 text-[12px] w-full ${
                    status.checked
                      ? status.filterMode === "exclude"
                        ? "text-[#FF4C00] font-semibold"
                        : "text-[#0177FB] font-semibold"
                      : "text-[#415170] font-medium"
                  }`}
                >
                  {status.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const PipelinesAndStatuses: React.FC<PipelinesAndStatusesProps> = ({
  currentIntegrationType,
  integrationId,
  reportId,
  onDataUpdate,
}) => {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [selectedPipelines, setSelectedPipelines] = useState<Pipeline[]>([]);
  const [pipelinesError, setPipelinesError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [pipelinesDropdownOpen, setPipelinesDropdownOpen] = useState(false);
  const [globalFilterMode, setGlobalFilterMode] = useState<
    "include" | "exclude"
  >("include");
  const [, setSelectedStatuses] = useState<Status[]>([]);
  const [isRetriesBlocked, setIsRetriesBlocked] = useState<boolean>(false);

  const pipelinesDropdownRef = useRef<HTMLDivElement>(null);
  const initialDataLoadedRef = useRef(false);
  const pipelinesErrorRef = useRef<boolean>(false);
  const requestsInProgressRef = useRef<Set<string>>(new Set());
  const requestsCompletedRef = useRef<Set<string>>(new Set());

  // Обработчик повторной попытки загрузки воронок
  const handleRetryFetchPipelines = useCallback(() => {
    // Сбрасываем состояние ошибок
    setPipelinesError(null);
    pipelinesErrorRef.current = false;

    // Очищаем блокировки запросов
    setIsRetriesBlocked(false);
    requestsCompletedRef.current.clear();

    // Запускаем запрос воронок заново
    fetchPipelinesAndStatuses(true).catch((error) => {
      logger.error("Ошибка при повторной загрузке воронок:", error);
    });
  }, []);

  // Загрузка воронок и статусов - упрощенная версия, единая для всех типов интеграций
  const fetchPipelinesAndStatuses = async (forceRetry: boolean = false) => {
    if (!integrationId) return;

    // Если повторные запросы заблокированы и это не принудительный повтор, отменяем
    if (isRetriesBlocked && !forceRetry) {
      return;
    }

    // Создаем ключ для отслеживания этого запроса
    const requestKey = `pipelines_${currentIntegrationType}_${integrationId}`;

    // Проверяем, не выполняется ли уже запрос
    if (requestsInProgressRef.current.has(requestKey)) {
      return;
    }

    // Проверяем, был ли запрос уже успешно выполнен ранее
    if (requestsCompletedRef.current.has(requestKey) && !forceRetry) {
      return;
    }

    // Помечаем запрос как выполняющийся
    requestsInProgressRef.current.add(requestKey);

    setIsLoading(true);
    setPipelinesError(null);

    // Снимаем блокировку при новой попытке загрузки
    if (forceRetry) {
      setIsRetriesBlocked(false);
      pipelinesErrorRef.current = false;
    }

    try {
      // ДЕМО-РЕЖИМ: Используем моковые данные вместо API запроса
      const rawData = mockPipelinesAndStatuses[String(integrationId)] || {
        pipelines: [],
        pipelines_in: [],
        pipelines_not_in: [],
        statuses_in: [],
        statuses_not_in: [],
      };

      // Обработка различных форматов данных
      let pipelinesData: ServerPipeline[] = [];
      let existingStatusesIn: (number | string)[] = [];
      let existingStatusesNotIn: (number | string)[] = [];
      let existingPipelinesIn: (number | SelectedPipeline)[] = [];
      let existingPipelinesNotIn: (number | SelectedPipeline)[] = [];

      // Проверка формата данных и извлечение нужной информации
      if (Array.isArray(rawData)) {
        // Предполагаем, что это массив воронок
        pipelinesData = rawData;
      } else if (typeof rawData === "object" && rawData !== null) {
        // Обрабатываем объект как ServerResponse
        const responseData = rawData as ServerResponse;

        // Извлекаем данные воронок
        pipelinesData = Array.isArray(responseData.pipelines)
          ? responseData.pipelines
          : [];

        // Сохраняем существующие статусы (включаемые и исключаемые)
        existingStatusesIn = Array.isArray(responseData.statuses_in)
          ? responseData.statuses_in
          : [];

        existingStatusesNotIn = Array.isArray(responseData.statuses_not_in)
          ? responseData.statuses_not_in
          : [];

        // Сохраняем существующие воронки (включаемые и исключаемые)
        existingPipelinesIn = Array.isArray(responseData.pipelines_in)
          ? responseData.pipelines_in
          : [];

        existingPipelinesNotIn = Array.isArray(responseData.pipelines_not_in)
          ? responseData.pipelines_not_in
          : [];
      }

      // Получаем данные о выбранных воронках и статусах из отчета
      if (reportId) {
        try {
          // ДЕМО-РЕЖИМ: Используем демо-сервис вместо API запроса
          const reportData = await fetchReportById(String(reportId));

          if (reportData.filters) {
            let parsedFilters;
            try {
              parsedFilters = JSON.parse(reportData.filters);

              // Добавляем данные фильтров из отчета
              if (Array.isArray(parsedFilters.pipelines_in)) {
                existingPipelinesIn = parsedFilters.pipelines_in;
              }

              if (Array.isArray(parsedFilters.pipelines_not_in)) {
                existingPipelinesNotIn = parsedFilters.pipelines_not_in;
              }

              if (Array.isArray(parsedFilters.statuses_in)) {
                existingStatusesIn = parsedFilters.statuses_in;
              }

              if (Array.isArray(parsedFilters.statuses_not_in)) {
                existingStatusesNotIn = parsedFilters.statuses_not_in;
              }
            } catch (parseError) {
              logger.error("Ошибка при разборе JSON из отчета:", parseError);
            }
          }
        } catch (error) {
          logger.error("Ошибка при получении данных отчета:", error);
        }
      }

      // Проверяем, что у нас есть хоть какие-то данные
      if (pipelinesData.length === 0) {
        logger.warn("Получен пустой список воронок с сервера");
        setPipelinesError(
          "Не удалось получить список воронок. Повторите попытку позже."
        );
        setIsLoading(false);
        // Блокируем повторные запросы при пустом ответе
        setIsRetriesBlocked(true);
        return;
      }

      // Преобразуем данные в нужный формат с учетом уже выбранных воронок и статусов
      const processedData = pipelinesData.map((pipeline: ServerPipeline) => {
        // Проверяем, выбрана ли воронка в включаемых или исключаемых
        const isPipelineInInclude = existingPipelinesIn.some((p) =>
          typeof p === "object" ? p.id === pipeline.id : p === pipeline.id
        );

        const isPipelineInExclude = existingPipelinesNotIn.some((p) =>
          typeof p === "object" ? p.id === pipeline.id : p === pipeline.id
        );

        // Определяем режим фильтрации для воронки (по умолчанию - include)
        const pipelineMode = isPipelineInExclude ? "exclude" : "include";

        // Воронка считается выбранной, если она есть в любом из списков
        const isPipelineSelected = isPipelineInInclude || isPipelineInExclude;

        // Безопасно обрабатываем статусы воронки
        const pipelineStatuses = pipeline.statuses || [];

        return {
          id: pipeline.id,
          name: pipeline.name || `Воронка ${pipeline.id}`,
          checked: isPipelineSelected,
          filterMode: pipelineMode as "include" | "exclude",
          statuses: Array.isArray(pipelineStatuses)
            ? pipelineStatuses.map((status: ServerStatus, index: number) => {
                // Извлекаем ID статуса в соответствии с типом интеграции
                let statusId: number | string;
                let statusIdForChecks: string = ""; // Строка для проверки в списках
                let statusIdValue: string | undefined; // Для хранения STATUS_ID

                if (currentIntegrationType === "bitrix24" && status.STATUS_ID) {
                  // Для Bitrix используем STATUS_ID как есть (строковый ID)
                  statusId = status.STATUS_ID;
                  statusIdForChecks = status.STATUS_ID;
                  statusIdValue = status.STATUS_ID;
                } else if (currentIntegrationType === "amocrm") {
                  // Для AmoCRM используем числовой ID
                  if (typeof status.id === "number") {
                    statusId = status.id;
                  } else if (
                    typeof status.id === "string" &&
                    !isNaN(Number(status.id))
                  ) {
                    statusId = Number(status.id);
                  } else if (status.SORT && !isNaN(Number(status.SORT))) {
                    statusId = Number(status.SORT);
                  } else {
                    statusId = index;
                  }
                  statusIdForChecks = String(statusId);
                  if (status.STATUS_ID) {
                    statusIdValue = status.STATUS_ID;
                  }
                } else {
                  // Резервный вариант для других типов
                  if (status.STATUS_ID) {
                    statusId = status.STATUS_ID;
                    statusIdForChecks = status.STATUS_ID;
                    statusIdValue = status.STATUS_ID;
                  } else if (
                    typeof status.id === "number" ||
                    typeof status.id === "string"
                  ) {
                    statusId = status.id;
                    statusIdForChecks = String(status.id);
                  } else if (status.SORT && !isNaN(Number(status.SORT))) {
                    statusId = Number(status.SORT);
                    statusIdForChecks = String(status.SORT);
                  } else {
                    statusId = index;
                    statusIdForChecks = String(index);
                  }
                }

                // Создаем типизированную вспомогательную функцию для проверки статуса
                const isStatusInList = (
                  statusIdToCheck: string,
                  statusList: (number | string | SelectedStatus)[]
                ): boolean => {
                  return statusList.some((item) => {
                    if (
                      typeof item === "object" &&
                      item !== null &&
                      "id" in item
                    ) {
                      return String(item.id) === statusIdToCheck;
                    }
                    return String(item) === statusIdToCheck;
                  });
                };

                // Используем функцию для проверки выбранных статусов
                const isStatusInInclude = isStatusInList(
                  statusIdForChecks,
                  existingStatusesIn
                );
                const isStatusInExclude = isStatusInList(
                  statusIdForChecks,
                  existingStatusesNotIn
                );

                // Статус считается выбранным, если он есть в любом из списков
                const isStatusSelected = isStatusInInclude || isStatusInExclude;

                // Определяем режим фильтрации для статуса
                const statusMode = isStatusInExclude ? "exclude" : "include";

                // Проверяем разные варианты имени
                let statusName = status.name;
                if (!statusName && status.NAME) {
                  statusName = status.NAME;
                }
                if (!statusName) {
                  statusName = `Статус ${statusId}`;
                }

                return {
                  id: statusId,
                  name: statusName,
                  checked: isStatusSelected,
                  filterMode: statusMode as "include" | "exclude",
                  pipeline_id: pipeline.id,
                  pipeline_name: pipeline.name || `Воронка ${pipeline.id}`,
                  status_id: statusIdValue, // Сохраняем STATUS_ID для Bitrix24
                };
              })
            : [],
        };
      });

      // Устанавливаем обработанные данные в состояние
      setPipelines(processedData);

      // Фильтруем выбранные воронки
      const initialSelectedPipelines = processedData.filter(
        (p: Pipeline) => p.checked
      );

      if (initialSelectedPipelines.length > 0) {
        setSelectedPipelines(initialSelectedPipelines);

        // Если у нас изменился globalFilterMode на основе загруженных данных, обновляем его
        if (
          initialSelectedPipelines.length > 0 &&
          initialSelectedPipelines[0].filterMode
        ) {
          setGlobalFilterMode(initialSelectedPipelines[0].filterMode);
        }
      }

      // Отмечаем, что данные были загружены
      initialDataLoadedRef.current = true;

      // Очищаем текущий список выбранных статусов перед его обновлением
      setSelectedStatuses([]);

      // Собираем все выбранные статусы напрямую со всех воронок
      const allSelectedStatusesArray: Status[] = [];
      const uniqueStatusIds = new Set<number | string>();

      processedData.forEach((pipeline) => {
        pipeline.statuses.forEach((status) => {
          if (status.checked && !uniqueStatusIds.has(status.id)) {
            uniqueStatusIds.add(status.id);
            allSelectedStatusesArray.push({
              ...status,
              pipeline_id: pipeline.id,
              pipeline_name: pipeline.name,
            });
          }
        });
      });

      setSelectedStatuses(allSelectedStatusesArray);

      // Если запрос успешен, отмечаем его как выполненный
      requestsCompletedRef.current.add(requestKey);
    } catch (error) {
      logger.error("Ошибка при загрузке воронок:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Неизвестная ошибка";
      setPipelinesError(errorMessage);
      pipelinesErrorRef.current = true;

      // Блокируем повторные запросы при ошибке
      setIsRetriesBlocked(true);
    } finally {
      setIsLoading(false);
      // Удаляем маркер выполнения запроса
      requestsInProgressRef.current.delete(requestKey);
    }
  };

  // Обновляем useEffect для загрузки данных только один раз при монтировании компонента
  useEffect(() => {
    if (integrationId && !initialDataLoadedRef.current && !isRetriesBlocked) {
      fetchPipelinesAndStatuses();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [integrationId, isRetriesBlocked]);

  // Обработчик клика вне дропдауна
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        pipelinesDropdownRef.current &&
        !pipelinesDropdownRef.current.contains(event.target as Node)
      ) {
        setPipelinesDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Обработка начальных данных для выбранных статусов при загрузке компонента
  useEffect(() => {
    if (initialDataLoadedRef.current && pipelines.length > 0) {
      // При первой загрузке данных обновляем список статусов из всех воронок
      const timer = setTimeout(() => {
        // Собираем все выбранные статусы со всех воронок
        const allSelectedStatusesArray: Status[] = [];
        const uniqueStatusIds = new Set<number | string>();

        pipelines.forEach((pipeline) => {
          pipeline.statuses.forEach((status) => {
            if (status.checked && !uniqueStatusIds.has(status.id)) {
              uniqueStatusIds.add(status.id);
              allSelectedStatusesArray.push({
                ...status,
                pipeline_id: pipeline.id,
                pipeline_name: pipeline.name,
              });
            }
          });
        });

        setSelectedStatuses(allSelectedStatusesArray);
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [initialDataLoadedRef.current, pipelines.length]);

  // Обработчик выбора воронки
  const handlePipelineSelect = (pipeline: Pipeline) => {
    const isAlreadySelected = selectedPipelines.some(
      (p) => p.id === pipeline.id
    );

    // Создаем новые переменные для хранения обновленных данных
    let newSelectedPipelines: Pipeline[] = [];

    if (isAlreadySelected) {
      // Удаляем воронку из выбранных
      newSelectedPipelines = selectedPipelines.filter(
        (p) => p.id !== pipeline.id
      );
      setSelectedPipelines(newSelectedPipelines);

      // Возвращаем воронку в основной список с обновленным статусом
      setPipelines((prev) => {
        // Создаем новый массив, чтобы избежать мутации
        return prev.map((p) =>
          p.id === pipeline.id
            ? { ...p, checked: false, filterMode: "include" }
            : p
        );
      });

      // Если воронка была удалена, удаляем также все ее статусы из выбранных
      setSelectedStatuses((prev) =>
        prev.filter((status) => status.pipeline_id !== pipeline.id)
      );

      // Непосредственно вызываем onDataUpdate для обновления данных в родительском компоненте
      if (onDataUpdate) {
        // Искусственно делаем задержку, чтобы вызов случился после всех обновлений состояния
        setTimeout(() => {
          onDataUpdate({ pipelines: newSelectedPipelines });
        }, 0);
      }
    } else {
      // Копируем все статусы с исходной воронки
      const updatedPipeline = {
        ...pipeline,
        checked: true,
        filterMode: globalFilterMode,
      };

      // Добавляем воронку в выбранные
      newSelectedPipelines = [...selectedPipelines, updatedPipeline];
      setSelectedPipelines(newSelectedPipelines);

      // Обновляем статус воронки в основном списке
      setPipelines((prev) => {
        return prev.map((p) =>
          p.id === pipeline.id
            ? { ...p, checked: true, filterMode: globalFilterMode }
            : p
        );
      });

      // Добавляем выбранные статусы этой воронки в общий список
      setSelectedStatuses((prev) => {
        // Сначала удаляем существующие статусы этой воронки, если они есть
        const filteredPrev = prev.filter(
          (status) => status.pipeline_id !== pipeline.id
        );

        // Добавляем новые статусы
        const newStatuses = pipeline.statuses
          .filter((status) => status.checked)
          .map((status) => ({
            ...status,
            pipeline_id: pipeline.id,
            pipeline_name: pipeline.name,
          }));

        return [...filteredPrev, ...newStatuses];
      });

      // Непосредственно вызываем onDataUpdate для обновления данных в родительском компоненте
      if (onDataUpdate) {
        // Задержка для гарантии, что все состояния обновились
        setTimeout(() => {
          onDataUpdate({ pipelines: newSelectedPipelines });
        }, 0);
      }
    }
  };

  // Отдельный useEffect для вызова onDataUpdate только когда selectedPipelines изменяется
  // Этот useEffect теперь нужен только для первоначальной инициализации,
  // так как мы вызываем onDataUpdate напрямую в обработчиках
  useEffect(() => {
    if (onDataUpdate && initialDataLoadedRef.current && pipelines.length > 0) {
      onDataUpdate({ pipelines: selectedPipelines });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDataLoadedRef.current, pipelines.length]);

  // Обновляем useEffect для вызова onDataUpdate при изменении selectedPipelines
  useEffect(() => {
    if (onDataUpdate && initialDataLoadedRef.current) {
      onDataUpdate({ pipelines: selectedPipelines });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPipelines]);

  // Обработчик изменения статуса в воронке
  const handleStatusChange = (pipeline: Pipeline, status: Status) => {
    let newSelectedPipelines: Pipeline[] = [];

    // Обновляем выбранные воронки
    setSelectedPipelines((prev) => {
      // Находим индекс воронки, которую нужно обновить
      const pipelineIndex = prev.findIndex((p) => p.id === pipeline.id);

      if (pipelineIndex === -1) {
        // Если воронка не найдена среди выбранных, нужно добавить её туда
        const pipelineFromAllPipelines = pipelines.find(
          (p) => p.id === pipeline.id
        );

        if (!pipelineFromAllPipelines) return prev; // воронка не найдена вообще

        // Создаём копию воронки с отмеченным статусом
        const newPipeline = {
          ...pipelineFromAllPipelines,
          checked: true,
          filterMode: globalFilterMode,
          statuses: pipelineFromAllPipelines.statuses.map((s) => {
            // Для Bitrix24 сравниваем по STATUS_ID, для других - по id
            if (currentIntegrationType === "bitrix24" && s.status_id) {
              return String(s.status_id) === String(status.id)
                ? { ...status }
                : s;
            }
            return String(s.id) === String(status.id) ? { ...status } : s;
          }),
        };

        newSelectedPipelines = [...prev, newPipeline];
        return newSelectedPipelines;
      }

      // Создаем копию массива
      const updatedPipelines = [...prev];
      // Создаем копию воронки
      const updatedPipeline = { ...updatedPipelines[pipelineIndex] };
      // Обновляем статусы в копии воронки
      updatedPipeline.statuses = updatedPipeline.statuses.map((s) => {
        // Для Bitrix24 сравниваем по STATUS_ID, для других - по id
        if (currentIntegrationType === "bitrix24" && s.status_id) {
          return String(s.status_id) === String(status.id) ? { ...status } : s;
        }
        return String(s.id) === String(status.id) ? { ...status } : s;
      });
      // Заменяем воронку в массиве
      updatedPipelines[pipelineIndex] = updatedPipeline;

      newSelectedPipelines = updatedPipelines;
      return newSelectedPipelines;
    });

    // Также обновим состояние в основном списке pipelines
    setPipelines((prev) => {
      return prev.map((p) => {
        if (p.id === pipeline.id) {
          return {
            ...p,
            statuses: p.statuses.map((s) => {
              // Для Bitrix24 сравниваем по STATUS_ID, для других - по id
              if (currentIntegrationType === "bitrix24" && s.status_id) {
                return String(s.status_id) === String(status.id)
                  ? { ...status }
                  : s;
              }
              return String(s.id) === String(status.id) ? { ...status } : s;
            }),
          };
        }
        return p;
      });
    });

    // Напрямую обновляем список выбранных статусов, чтобы избежать лишних рендеров
    setSelectedStatuses((prevSelectedStatuses) => {
      // Определяем, есть ли уже такой статус в списке
      const existingIndex = prevSelectedStatuses.findIndex(
        (s) => s.id === status.id
      );

      let updatedSelectedStatuses = [...prevSelectedStatuses];

      if (status.checked) {
        // Если статус выбран, добавляем или обновляем его
        const updatedStatus = {
          ...status,
          pipeline_id: pipeline.id,
          pipeline_name: pipeline.name,
        };

        if (existingIndex !== -1) {
          // Обновляем существующий статус
          updatedSelectedStatuses[existingIndex] = updatedStatus;
        } else {
          // Добавляем новый статус
          updatedSelectedStatuses = [...prevSelectedStatuses, updatedStatus];
        }
      } else {
        // Если статус снят, удаляем его из списка
        if (existingIndex !== -1) {
          updatedSelectedStatuses = prevSelectedStatuses.filter(
            (s) => s.id !== status.id
          );
        }
      }

      return updatedSelectedStatuses;
    });

    // Вызываем onDataUpdate для обновления данных в родительском компоненте с небольшой задержкой,
    // чтобы гарантировать, что обновления состояний завершились
    setTimeout(() => {
      if (onDataUpdate && newSelectedPipelines.length > 0) {
        onDataUpdate({ pipelines: newSelectedPipelines });
      }
    }, 0);
  };

  // Функция для отображения списка выбранных воронок
  const renderSelectedPipelines = () => {
    // Показываем только включенные воронки (filterMode === "include")
    const includedPipelines = selectedPipelines.filter(
      (pipeline) => pipeline.filterMode === "include"
    );

    if (includedPipelines.length === 0) {
      return (
        <span className="font-['Montserrat'] text-[12px] text-[#415170] leading-[100%] h-[28px] flex items-center ml-[6px]">
          Выбрано (0)
        </span>
      );
    }

    return (
      <div className="flex flex-wrap items-center gap-[6px]">
        {includedPipelines.map((pipeline) => {
          return (
            <div
              key={`selected-${pipeline.id}`}
              className="px-[8px] h-[28px] bg-[#EFF6FF] rounded-[6px] flex items-center gap-[6px]"
            >
              <span className="font-['Montserrat'] text-[12px] font-medium text-[#0177FB] leading-[100%]">
                {pipeline.name}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handlePipelineSelect(pipeline);
                }}
                className="flex items-center justify-center w-[16px] h-[16px] hover:bg-[#E0E0E0] rounded-[4px] transition-colors cursor-pointer"
                title="Удалить воронку"
              >
                <img
                  src={closeIcon}
                  alt="Удалить"
                  className="w-[12px] h-[12px] opacity-50 hover:opacity-80 transition-opacity"
                  style={{
                    filter: "invert(0.3)",
                  }}
                />
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {/* Секция: Воронки */}
      <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
        <div className="flex justify-between items-center">
          <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
            Воронки
          </h3>
        </div>

        <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>

        {/* Отображаем ошибку загрузки воронок с кнопкой повтора */}
        {pipelinesError && (
          <div className="flex justify-center items-center p-4 bg-red-50 rounded-md mb-4">
            <span className="text-red-500 text-sm">{pipelinesError}</span>
            <RetryButton onClick={handleRetryFetchPipelines} />
          </div>
        )}

        {/* Отображаем индикатор загрузки */}
        {isLoading && !pipelinesError && (
          <div className="flex justify-center items-center p-4 mb-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#0177FB]"></div>
            <span className="ml-2 text-sm text-[#415170]">
              Загрузка воронок...
            </span>
          </div>
        )}

        {!isLoading && !pipelinesError && (
          <div className="flex items-start gap-3 flex-wrap">
            {/* Дропдаун воронок */}
            <div className="relative w-full" ref={pipelinesDropdownRef}>
              <div
                className={`w-full min-h-[38px] rounded-[8px] px-[4px] py-[4px] flex items-center justify-between cursor-pointer ${
                  pipelinesDropdownOpen
                    ? "bg-[#ffffff] border border-[#0177FB] rounded-t-[8px] rounded-b-[0px]"
                    : "bg-[transparent] border border-[#EFF6FF]"
                }`}
                onClick={() => setPipelinesDropdownOpen(!pipelinesDropdownOpen)}
              >
                {renderSelectedPipelines()}
                <img
                  src={arrowIcon}
                  alt="Развернуть"
                  className={`w-[22px] h-[22px] transform ${
                    pipelinesDropdownOpen ? "rotate-90" : "-rotate-90"
                  }`}
                  style={{
                    filter:
                      "invert(29%) sepia(91%) saturate(1954%) hue-rotate(202deg) brightness(95%) contrast(98%)",
                  }}
                />
              </div>

              {/* Выпадающее содержимое дропдауна */}
              {pipelinesDropdownOpen && (
                <div className="absolute z-10 w-full border border-[#EFF6FF] rounded-b-[8px] bg-white">
                  {/* Кнопки переключения режима фильтрации */}
                  <div className="flex w-full px-[2px] pt-[10px]">
                    <button
                      className={`flex-1 py-[10px] text-[12px] font-semibold leading-[100%] ml-[8px] ${
                        globalFilterMode === "include"
                          ? "bg-[#EFF6FF] rounded-[8px] text-[#0177FB]"
                          : "text-[#464646]"
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setGlobalFilterMode("include");
                      }}
                    >
                      <span>Включает</span>
                    </button>
                    <button
                      className={`flex-1 py-[10px] text-[12px] font-semibold leading-[100%] mr-[8px] ${
                        globalFilterMode === "exclude"
                          ? "bg-[#fef2f2] rounded-[8px] text-[#FF4C00]"
                          : "text-[#464646]"
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setGlobalFilterMode("exclude");
                      }}
                    >
                      <span>Исключает</span>
                    </button>
                  </div>

                  {/* Разделитель */}
                  <div className="h-[1px] bg-[#EFF6FF] my-[10px] mx-[10px]"></div>

                  <div
                    className="px-[10px] max-h-[300px] overflow-y-auto gap-[6px] pb-[4px] custom-scrollbar"
                    style={{
                      scrollbarWidth: "thin",
                      scrollbarColor: "#0177FB #EFF6FF",
                    }}
                  >
                    {pipelines.map((pipeline) => (
                      <div
                        key={pipeline.id}
                        className="flex items-center cursor-pointer w-full mb-[6px] hover:bg-[#EFF6FF] rounded-[4px]"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePipelineSelect(pipeline);
                        }}
                      >
                        <div className="w-[24px] h-[24px] flex items-center justify-center">
                          <div
                            className={`w-[14px] h-[14px] border rounded-[4px] flex items-center justify-center ${
                              pipeline.checked
                                ? pipeline.filterMode === "exclude"
                                  ? "border-[#FF4C00]"
                                  : "border-[#0177FB]"
                                : "border-[#CACACA]"
                            }`}
                          >
                            {pipeline.checked &&
                              (pipeline.filterMode === "exclude" ? (
                                <img
                                  src={closeRedIcon}
                                  alt="Исключено"
                                  className="w-[8px] h-[8px]"
                                />
                              ) : (
                                <img
                                  src={checkIcon}
                                  alt="Выбрано"
                                  className="w-[6px] h-[5px]"
                                />
                              ))}
                          </div>
                        </div>
                        <span
                          className={`ml-2 text-[12px] w-full ${
                            pipeline.checked
                              ? pipeline.filterMode === "exclude"
                                ? "text-[#FF4C00] font-semibold"
                                : "text-[#0177FB] font-semibold"
                              : "text-[#415170] font-medium"
                          }`}
                        >
                          {pipeline.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Секция: Статусы (показываем только если выбрана хотя бы одна воронка в статусе "Включен") */}
      {selectedPipelines.some((pipeline) => pipeline.filterMode === "include") && (
        <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
          <div className="flex justify-between items-center">
            <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
              По этапам воронки
            </h3>
          </div>

          <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>

          <div className="flex items-start gap-3 flex-wrap">
            {/* Дропдауны статусов */}
            {selectedPipelines
              .filter((pipeline) => pipeline.filterMode === "include")
              .map((pipeline) => (
                <div key={pipeline.id} className="flex items-center gap-2">
                  <StatusDropdown
                    pipeline={pipeline}
                    onStatusChange={handleStatusChange}
                    onRemovePipeline={handlePipelineSelect}
                  />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePipelineSelect(pipeline);
                    }}
                    className="flex items-center justify-center w-[24px] h-[24px] hover:bg-[#EFF6FF] rounded-[4px] transition-colors cursor-pointer"
                    title="Удалить воронку"
                  >
                    <img
                      src={closeIcon}
                      alt="Удалить"
                      className="w-[16px] h-[16px] opacity-70 hover:opacity-100 transition-opacity"
                    />
                  </button>
                </div>
              ))}
          </div>


        </div>
      )}
    </>
  );
};

export default PipelinesAndStatuses;
