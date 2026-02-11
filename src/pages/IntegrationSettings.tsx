import React, { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import arrowIcon from "../assets/icons/arrow.svg";
import closeIcon from "../assets/icons/close.svg";
import Sidebar from "../components/Sidebar";
import { KeysAccessSection } from "../components/IntegrationSections";
import { getFromApi, putToApi } from "../services/apiClient";
import { logger } from "../utils/logger";

// Интерфейс для ответа API интеграции
interface IntegrationApiResponse {
  id: number | string;
  service_name:
    | "bitrix24"
    | "amocrm"
    | "beeline"
    | "sipuni"
    | "mango"
    | "zoom"
    | "onlinepbx"
    | "telegram"
    | "custom";
  user_id?: string;
  // @deprecated Поле user больше не используется, вместо него используется telegram_id
  user?: {
    tg_id: number | string;
  };
  telegram_id?: number | string;
  account_id: string;
  company_id?: string | number;
  data: string;
  name?: string;
  created_at?: string;
  updated_at?: string;
}

// Интерфейс для распарсенных данных из поля data
interface IntegrationDataStruct {
  access: {
    application_token?: string;
    webhook_url?: string;
    client_secret?: string;
    client_id?: string;
    code?: string;
    subdomain?: string;
    redirect_uri?: string;
    // Добавляем новые поля для Zoom и Mango
    account_id?: string;
    api_key?: string;
    api_salt?: string;
    token?: string;
    // Добавляем поле для Telegram
    telegram_ids?: string;
  };
  settings: {
    entity_deal_number?: "first" | "last" | "specific" | string | number;
  };
  filters: {
    min_duration?: number;
    max_duration?: number;
    pipelines_in?: any[];
    pipelines_not_in?: any[];
    statuses_in?: any[];
    statuses_not_in?: any[];
    bitrix_entities_in?: any[];
    responsible_users?: any[];
    responsible_users_not_in?: any[];
    write_note?: boolean;
    only_first_call?: boolean;
    restricted_phones?: string[];
    allowed_call_types?: string[];
    custom_fields?: Array<{
      // для bitrix
      name?: string;
      description?: string;
      value_in?: any[];
      value_not_in?: any[];
    }>;
  };
  crm_data?: {
    // Делаем поле необязательным
    system_fields?: any[];
    user_fields?: any[]; // для bitrix
    crm_fields?: any[];
  };
}

// Импорт логотипов интеграций
import bitrixLogo from "../assets/integrations/logos/bitrix.svg";
import amoLogo from "../assets/integrations/logos/amocrm.svg";
import beelineLogo from "../assets/integrations/logos/beeline.svg";
import sipuniLogo from "../assets/integrations/logos/sipuni.svg";
import mangoLogo from "../assets/integrations/logos/mango.svg";
import zoomLogo from "../assets/integrations/logos/zoom.svg";
import onlinepbxLogo from "../assets/integrations/logos/onlinepbx.svg";
import telegramLogo from "../assets/integrations/logos/telegram.svg";

// Типы интеграций
type IntegrationType =
  | "amocrm"
  | "bitrix24"
  | "beeline"
  | "sipuni"
  | "mango"
  | "zoom"
  | "onlinepbx"
  | "telegram"
  | "custom";

// Словарь интеграций
const integrationData: Record<
  string,
  {
    name: string;
    logo: string | null;
    isIntegrated: boolean;
    type: IntegrationType;
  }
> = {
  bitrix24: {
    name: "Bitrix24",
    logo: bitrixLogo,
    isIntegrated: true,
    type: "bitrix24",
  },
  amocrm: {
    name: "amoCRM",
    logo: amoLogo,
    isIntegrated: true,
    type: "amocrm",
  },
  beeline: {
    name: "Beeline",
    logo: beelineLogo,
    isIntegrated: true,
    type: "beeline",
  },
  sipuni: {
    name: "SIPUNI",
    logo: sipuniLogo,
    isIntegrated: true,
    type: "sipuni",
  },
  mango: {
    name: "Mango",
    logo: mangoLogo,
    isIntegrated: true,
    type: "mango",
  },
  zoom: {
    name: "Zoom",
    logo: zoomLogo,
    isIntegrated: true,
    type: "zoom",
  },
  onlinepbx: {
    name: "OnlinePBX",
    logo: onlinepbxLogo,
    isIntegrated: true,
    type: "onlinepbx",
  },
  telegram: {
    name: "Telegram",
    logo: telegramLogo,
    isIntegrated: true,
    type: "telegram",
  },
  custom: {
    name: "Своё API",
    logo: null,
    isIntegrated: false,
    type: "custom",
  },
};

// Компонент для страницы настроек интеграций
const IntegrationSettings: React.FC = () => {
  const { integrationId } = useParams<{ integrationId: string }>();
  const navigate = useNavigate();

  // Добавляем состояния для уведомлений
  const [toastVisible, setToastVisible] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>("");

  const [isIntegrated, setIsIntegrated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  // Переименовываем error -> apiError, чтобы не было конфликта с другими переменными
  // const [apiError, setApiError] = useState<string | null>(null);
  const [apiData, setApiData] = useState<IntegrationApiResponse | null>(null);

  // Динамическая форма для всех полей
  const [integrationForm, setIntegrationForm] = useState<
    Record<string, string>
  >({});

  // Состояние для хранения структуры полей из access
  const [accessFields, setAccessFields] = useState<Record<string, any>>({});

  // Состояние для account_id (особое поле для AmoCRM)
  const [accountId, setAccountId] = useState<string>("");

  // Добавим состояние для отображения структуры данных
  const [showDataStructure, setShowDataStructure] = useState<boolean>(false);
  const [dataStructureContent, setDataStructureContent] = useState<string>("");

  // Функция загрузки данных интеграции из API
  const fetchIntegrationData = async () => {
    if (!integrationId) return;
    setIsLoading(true);
    // setApiError(null);

    try {
      const data: IntegrationApiResponse = await getFromApi<IntegrationApiResponse>(
        `/integrations/${integrationId}`
      );
      setApiData(data);

      // Пытаемся распарсить данные из поля data
      try {
        // Проверяем, что поле data существует и не пустое
        if (!data.data) {
          logger.warn("Поле data отсутствует или пустое в ответе API");
          throw new Error("Отсутствуют данные в поле data");
        }

        const parsedData = JSON.parse(data.data);

        // Проверяем формат данных - если данные находятся в additionalProp1
        let actualData = parsedData;
        if (parsedData.additionalProp1) {
          actualData = parsedData.additionalProp1;
        }

        // Сохраняем структуру полей из access
        setAccessFields(actualData.access || {});

        // Динамически создаем объект формы из всех полей access
        const formData: Record<string, string> = {};
        
        // Проходим по всем полям в access и добавляем их в форму
        if (actualData.access && typeof actualData.access === "object") {
          Object.entries(actualData.access).forEach(([key, value]) => {
            formData[key] = value ? String(value) : "";
          });
        }

        // Заполняем форму данными из API
        setIntegrationForm(formData);
      } catch (parseError) {
        logger.error("Ошибка при разборе JSON из поля data:", parseError);

        // Устанавливаем пустые данные, если не удалось распарсить
        setIntegrationForm({});
        setAccessFields({});
      }
    } catch (err) {
      logger.error("Ошибка при получении данных интеграции:", err);
      // const errorMessage = err instanceof Error ? err.message : 'Произошла ошибка при получении данных интеграции';
      // setApiError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Определение текущего типа интеграции
  const currentIntegrationType =
    apiData?.service_name ||
    (integrationId && integrationId in integrationData
      ? integrationData[integrationId].type
      : "custom");

  // Загрузка данных интеграции при монтировании компонента и при изменении integrationId
  useEffect(() => {
    const loadIntegrationData = async () => {
      if (!integrationId) return;

      try {
        setIsLoading(true);
        // setApiError(null);

        const data = await getFromApi<IntegrationApiResponse>(`/integrations/${integrationId}`);

        // Проверяем, что данные существуют и имеют ожидаемый формат
        if (!data) {
          throw new Error("Получены пустые данные от API");
        }

        // Устанавливаем API данные
        setApiData(data);

        // Устанавливаем account_id для AmoCRM
        if (data.service_name === "amocrm" || data.service_name === "bitrix24" && data.account_id) {
          setAccountId(data.account_id);
        }

        // Устанавливаем состояние интеграции на основе параметра active
        setIsIntegrated(true);

        // Пытаемся распарсить данные из поля data
        try {
          // Проверяем, что поле data существует и не пустое
          if (!data.data) {
            logger.warn("Поле data отсутствует или пустое в ответе API");
            throw new Error("Отсутствуют данные в поле data");
          }

          const parsedData = JSON.parse(data.data);

          // Проверяем формат данных - если данные находятся в additionalProp1
          let actualData = parsedData;
          if (parsedData.additionalProp1) {
            actualData = parsedData.additionalProp1;
          }

          // Сохраняем структуру полей из access
          setAccessFields(actualData.access || {});

          // Динамически создаем объект формы из всех полей access
          const formData: Record<string, string> = {};
          
          // Проходим по всем полям в access и добавляем их в форму
          if (actualData.access && typeof actualData.access === "object") {
            Object.entries(actualData.access).forEach(([key, value]) => {
              formData[key] = value ? String(value) : "";
            });
          }

          // Заполняем форму данными из API
          setIntegrationForm(formData);
        } catch (parseError) {
          logger.error("Ошибка при разборе JSON из поля data:", parseError);

          // Устанавливаем пустые данные, если не удалось распарсить
          setIntegrationForm({});
          setAccessFields({});
        }
      } catch (err) {
        logger.error("Ошибка при получении данных интеграции:", err);
        // const errorMessage = err instanceof Error ? err.message : 'Произошла ошибка при получении данных интеграции';
        // setApiError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    loadIntegrationData();
  }, [integrationId]);

  // Обработчик переключения активности

  // Обработчик возвращения назад
  const handleBack = () => {
    navigate("/integrations");
  };

  // Обработчик изменения полей формы
  const handleInputChange = (field: string, value: string) => {
    setIntegrationForm({
      ...integrationForm,
      [field]: value,
    });
  };

  // Обработчик изменения account_id
  const handleAccountIdChange = (value: string) => {
    setAccountId(value);
  };

  // Проверяем заполнены ли все поля формы
  const isFormValid = (): boolean => {
    // Проверяем, что все поля из accessFields заполнены
    const allFieldsFilled = Object.keys(accessFields).every((fieldName) => {
      const value = integrationForm[fieldName];
      return Boolean(value && value.trim() !== "");
    });

    // Для AmoCRM дополнительно проверяем account_id
    const isAmoCrm = currentIntegrationType === "amocrm";
    const accountIdValid = !isAmoCrm || Boolean(accountId && accountId.trim() !== "");

    return allFieldsFilled && Object.keys(accessFields).length > 0 && accountIdValid;
  };

  // Определение имени интеграции для отображения
  const integrationName = useMemo(() => {
    // Приоритетно используем данные из API
    if (apiData?.service_name) {
      // Получаем красивое название из словаря или сервисного имени
      const serviceName = apiData.service_name;

      if (serviceName in integrationData) {
        return integrationData[serviceName].name;
      }

      // Если нет в словаре, формируем из service_name
      return serviceName.charAt(0).toUpperCase() + serviceName.slice(1);
    }

    // Fallback на данные из URL
    if (integrationId && integrationId in integrationData) {
      return integrationData[integrationId].name;
    }

    // Если ничего не подошло
    return "Интеграция";
  }, [apiData, integrationId]);

  // Функция для сбора всех данных интеграции для отправки на сервер
  const prepareIntegrationData = (): any => {
    // Базовая структура данных интеграции
    const integrationData: IntegrationDataStruct = {
      access: {},
      settings: {},
      filters: {},
      crm_data: {
        user_fields: [],
        system_fields: [],
        crm_fields: [],
      },
    };

    // Динамически собираем все поля из integrationForm в access
    integrationData.access = { ...integrationForm };

    return integrationData;
  };

  // Функция для сохранения настроек интеграции
  const saveIntegrationData = async () => {
    if (!integrationId) {
      logger.error("Отсутствует ID интеграции");
      return;
    }

    // Отображаем индикатор загрузки
    setIsLoading(true);

    try {

      // Получаем обновленные данные для сохранения
      const integrationData = prepareIntegrationData();

      // Получаем telegram_id из формы или из текущих данных API
      const telegramId =
        integrationForm.telegramId ||
        (apiData?.telegram_id
          ? apiData.telegram_id
          : apiData?.user?.tg_id
          ? apiData.user.tg_id
          : "");

      // Создаем полную структуру для отправки
      const fullDataStructure = {
        telegram_id: telegramId ? Number(telegramId) : undefined,
        account_id: currentIntegrationType === "amocrm" || currentIntegrationType === "bitrix24" ? accountId : apiData?.account_id,
        company_id: apiData?.company_id,
        name: apiData?.name,
        data: integrationData,
      };

      await putToApi(`/integrations/${integrationId}`, fullDataStructure);

      // Перезагружаем данные интеграции
      await fetchIntegrationData();

      // Показываем уведомление об успешном сохранении
      setToastMessage("Интеграция успешно сохранена");
      setToastVisible(true);
    } catch (error) {
      logger.error("Ошибка при сохранении интеграции:", error);
      setToastMessage(
        `Ошибка при сохранении интеграции: ${
          error instanceof Error ? error.message : "Неизвестная ошибка"
        }`
      );
      setToastVisible(true);
    } finally {
      setIsLoading(false);
    }
  };

  // Функция для отображения структуры данных
  const showIntegrationDataStructure = () => {
    // Получаем данные интеграции
    const dataStructure = prepareIntegrationData();

    // Получаем telegram_id из формы или из текущих данных API
    const telegramId =
      integrationForm.telegramId ||
      (apiData?.telegram_id
        ? apiData.telegram_id
        : apiData?.user?.tg_id
        ? apiData.user.tg_id
        : "");

    // Создаем полную структуру для отправки
    const fullDataStructure = {
      telegram_id: telegramId ? Number(telegramId) : undefined,
      account_id: currentIntegrationType === "amocrm" ? accountId : apiData?.account_id,
      company_id: apiData?.company_id,
      name: apiData?.name,
      data: dataStructure,
    };

    // Устанавливаем полную структуру для отображения
    setDataStructureContent(JSON.stringify(fullDataStructure, null, 2));
    setShowDataStructure(true);
  };

  // Функция для закрытия модального окна структуры данных
  const hideDataStructure = () => {
    setShowDataStructure(false);
  };

  // Загружаем данные при изменении ID интеграции
  useEffect(() => {
    fetchIntegrationData();

    return () => {
      // Очистка перед размонтированием компонента
    };
  }, [integrationId]);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#f9f9f9]">
      <Sidebar
        onMenuChange={(menu) => navigate(`/${menu}`)}
        activeMenu="integrations"
        selectedReportId={undefined}
      />
      <div className="flex-1 overflow-auto bg-[#f9f9f9] pt-[10px] px-[10px] pb-[78px]">
        {/* Шапка с индикатором справа */}
        <div className="flex items-center mb-[10px]">
          {/* Шапка */}
          <div className="flex items-center justify-between h-[46px] bg-white rounded-[8px] flex-grow">
            <div className="flex items-center h-full pl-[10px]">
              <button
                onClick={handleBack}
                className="w-[22px] h-[22px] flex items-center justify-center"
              >
                <img
                  src={arrowIcon}
                  alt="Назад"
                  className="w-[22px] h-[22px]"
                />
              </button>
              <div className="w-[1px] h-[24px] bg-[#EBEDF1] mx-[10px]"></div>
              <span className="font-['Montserrat'] font-semibold text-[12px] text-[#415170] leading-[100%]">
                {integrationName}
              </span>
              <div className="ml-[2px] flex items-center">
                <img
                  src={arrowIcon}
                  alt="Развернуть"
                  className="w-[20px] h-[20px] transform -rotate-90"
                />
              </div>
            </div>
          </div>

          {/* Индикатор состояния (вынесен за пределы шапки) */}
        </div>

        {/* Основное содержимое страницы */}
        {isLoading ? (
          // Лоадер при загрузке данных
          <div className="bg-white rounded-[8px] p-[20px] min-h-[200px] flex flex-col items-center justify-center">
            <div className="animate-spin rounded-full h-[40px] w-[40px] border-b-2 border-[#0177FB] mb-[20px]"></div>
            <p className="font-['Montserrat'] text-[14px] text-[#51607D] leading-[100%]">
              Загрузка данных интеграции...
            </p>
          </div>
        ) : isIntegrated ? (
          // Контент для интегрированного состояния со структурированными настройками
          <div className="pt-[35px]">
            {/* Категория: Основные настройки */}
            <div className="mb-[20px]">
              <h2 className="font-['Montserrat'] font-semibold text-[16px] text-[#415170] ml-[10px] mb-[15px] leading-[100%]">
                Основные настройки
              </h2>

              {/* Секция: Ключи и доступы */}
              <KeysAccessSection
                integrationForm={integrationForm}
                handleInputChange={handleInputChange}
                isFormValid={isFormValid}
                saveIntegrationData={saveIntegrationData}
                isLoading={isLoading}
                currentIntegrationType={currentIntegrationType}
                accessFields={accessFields}
                accountId={accountId}
                onAccountIdChange={handleAccountIdChange}
              />
            </div>
          </div>
        ) : null}

        {/* Фиксированный контейнер с кнопкой сохранения */}
        {!isLoading && isIntegrated && (
          <div className="fixed bottom-0 left-0 right-0 h-[58px] bg-white border-t border-[#EFF6FF] flex justify-end items-center px-[20px] z-[0]">
            <button
              className="w-[200px] h-[40px] bg-[#F6F6F6] text-[#415170] font-medium text-[14px] rounded-[8px] mr-[15px]"
              onClick={showIntegrationDataStructure}
            >
              Показать структуру
            </button>
            <button
              className="w-[200px] h-[40px] bg-[#0177FB] text-white font-medium text-[14px] rounded-[8px] z-10"
              onClick={saveIntegrationData}
              disabled={isLoading}
            >
              {isLoading ? "Сохранение..." : "Сохранить"}
            </button>
          </div>
        )}
      </div>

      {/* Toast-уведомление */}
      <Toast
        message={toastMessage}
        visible={toastVisible}
        onClose={() => setToastVisible(false)}
      />

      {/* Отображаем модальное окно со структурой данных, если showDataStructure === true */}
      {showDataStructure && (
        <DataStructureModal
          content={dataStructureContent}
          onClose={hideDataStructure}
        />
      )}
    </div>
  );
};

// Компонент Toast-уведомления
const Toast = ({
  message,
  visible,
  onClose,
}: {
  message: string;
  visible: boolean;
  onClose: () => void;
}) => {
  useEffect(() => {
    if (visible) {
      const timer = setTimeout(() => {
        onClose();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [visible, onClose]);

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-[#0177FB] text-white py-2 px-4 rounded-md shadow-lg z-50 animate-fade-in">
      {message}
    </div>
  );
};

// Модальное окно для отображения структуры данных
const DataStructureModal: React.FC<{
  content: string;
  onClose: () => void;
}> = ({ content, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-[8px] w-[800px] max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-[20px] border-b border-[#EFF6FF]">
          <h3 className="font-['Montserrat'] font-semibold text-[18px] text-[#415170]">
            Структура данных для обновления
          </h3>
          <button
            className="text-[#415170] hover:text-[#0177FB]"
            onClick={onClose}
          >
            <img src={closeIcon} alt="Закрыть" className="w-[20px] h-[20px]" />
          </button>
        </div>
        <div className="p-[20px] overflow-auto flex-1">
          <p className="font-mono text-[14px] whitespace-pre-wrap bg-[#F6F6F6] p-[15px] rounded-[8px] line-break-anywhere">
            {content}
          </p>
        </div>
        <div className="p-[20px] border-t border-[#EFF6FF] flex justify-end">
          <button
            className="h-[40px] px-[20px] bg-[#0177FB] text-white font-medium text-[14px] rounded-[8px]"
            onClick={onClose}
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};

export default IntegrationSettings;
