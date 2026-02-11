import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import checkIcon from "../../assets/icons/check.svg";
import arrowIcon from "../../assets/icons/arrow.svg";
import closeIcon from "../../assets/icons/delete.svg";
import TabSelector from "../ui/TabSelector";
import { logger } from "../../utils/logger";
import { mockIntegrationFields } from "../../services/demo/mockData";

// Определяю интерфейс для оператора
interface AmoCRMOperator {
  id: number;
  name: string;
}

// Определяю интерфейс для правила фильтрации
interface AmoCRMFilterRule {
  id: number;
  fieldId: number | string;
  operatorId: number;
  value: string;
  exportType?: string;
  description?: string;
}

// Интерфейс для таба
interface TabData {
  id: string;
  amoName: string;
  bitrixName: string;
  amoLink: string;
  bitrixLink: string;
  entityType: string;
  inAmo: boolean;
  bitrixHide?: boolean;
}

// Интерфейс для API поля
interface ApiField {
  id: string | number;
  name: string;
  options?: { ID: string; VALUE: string }[] | null;
  value?: string;
}

// Интерфейс для ошибки API
interface ApiError {
  message: string;
  code: number;
  retry?: boolean;
}

// Интерфейс для пропсов компонента
interface CustomFieldsSectionProps {
  currentIntegrationType: string;
  integrationId?: string;
  onRulesUpdate?: (rules: AmoCRMFilterRule[]) => void;
  savedRules?: AmoCRMFilterRule[];
}

const CustomFieldsSection: React.FC<CustomFieldsSectionProps> = ({
  currentIntegrationType,
  integrationId,
  onRulesUpdate,
  savedRules,
}) => {
  // Состояние для отображения выпадающего списка
  const [isDropdownOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeTab, setActiveTab] = useState<string>("tab1");

  // Состояния для API запросов
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<ApiError | null>(null);
  const [apiSuccess, setApiSuccess] = useState<boolean>(false);
  const [retryCount, setRetryCount] = useState<number>(0);
  const [requestSucceeded, setRequestSucceeded] = useState<boolean>(false);
  const [apiFields, setApiFields] = useState<ApiField[]>([]); // Состояние для хранения полей от API
  const maxRetries = 3; // Максимальное количество попыток повторного запроса

  // Состояние для правил фильтрации
  const [amoCRMFilterRules, setAmoCRMFilterRules] = useState<
    AmoCRMFilterRule[]
  >([]);

  // Состояние для открытых дропдаунов
  const [openFieldDropdown, setOpenFieldDropdown] = useState<number | null>(
    null
  );
  const [openOperatorDropdown, setOpenOperatorDropdown] = useState<
    number | null
  >(null);
  const [openValueDropdown, setOpenValueDropdown] = useState<number | null>(
    null
  );

  // Состояние для значений инпутов - ключ это ID правила
  const [inputValues, setInputValues] = useState<{ [key: number]: string }>({});

  // Добавляем дебаунс для обновления правил
  const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Глобальное состояние для отслеживания последних отправленных правил
  const lastSentRulesRef = useRef<string>("");

  // Реф для отслеживания первоначальной инициализации
  const isInitialMountRef = useRef<boolean>(true);

  // Функция для нормализации и фильтрации правил перед отправкой
  const normalizeFilterRules = useCallback((rules: AmoCRMFilterRule[]) => {
    // Проверяем, пустой ли массив правил
    if (!rules || rules.length === 0) {
      return [];
    }

    // Фильтруем правила перед отправкой, удаляя пустые или невалидные
    const validRules = rules.filter((rule) => {
      // Проверяем, что правило имеет заполненное значение и валидные поля
      const isValueValid = rule.value && rule.value.trim() !== "";
      const isFieldIdValid =
        rule.fieldId &&
        rule.fieldId !== 1 &&
        rule.fieldId !== "1" &&
        String(rule.fieldId).trim() !== "";
      const isOperatorValid = rule.operatorId && rule.operatorId > 0;

      return isValueValid && isFieldIdValid && isOperatorValid;
    });

    // Убедимся, что все поля имеют правильные типы
    return validRules.map((rule) => ({
      ...rule,
      // Преобразуем числовые значения в строки если нужно
      fieldId: String(rule.fieldId),
      operatorId: rule.operatorId,
      value: rule.value.trim(),
      exportType: rule.exportType,
      description: rule.description,
    }));
  }, []);

  // Функция для немедленной отправки правил (без дебаунса)
  const updateRulesImmediately = useCallback(
    (rules: AmoCRMFilterRule[]) => {
      if (onRulesUpdate) {
        const normalizedRules = normalizeFilterRules(rules);

        // Если нет валидных правил, отправляем пустой массив
        onRulesUpdate(normalizedRules.length > 0 ? normalizedRules : []);

        // Обновляем lastSentRulesRef
        lastSentRulesRef.current = JSON.stringify(normalizedRules);
      }
    },
    [onRulesUpdate, normalizeFilterRules]
  );

  // Дебаунсированная функция для обновления правил
  const debouncedUpdateRules = useCallback(
    (rules: AmoCRMFilterRule[]) => {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }

      debounceTimeout.current = setTimeout(() => {
        updateRulesImmediately(rules);
      }, 300); // Задержка в 300 мс
    },
    [updateRulesImmediately]
  );

  // Инициализируем и обновляем значения инпутов при изменении правил
  useEffect(() => {
    const newValues: { [key: number]: string } = {};
    amoCRMFilterRules.forEach((rule) => {
      newValues[rule.id] = rule.value;
    });
    setInputValues(newValues);
  }, [amoCRMFilterRules]);

  // Обработчик для изменения значения инпута
  const handleInputValueChange = useCallback(
    (ruleId: number, value: string) => {
      // Обновляем локальное состояние для инпута
      setInputValues((prev) => ({
        ...prev,
        [ruleId]: value,
      }));

      // Сразу обновляем правило и отправляем изменения
      setAmoCRMFilterRules((prevRules) => {
        const updatedRules = prevRules.map((rule) =>
          rule.id === ruleId ? { ...rule, value } : rule
        );
        // Немедленно отправляем обновленные правила в родительский компонент
        debouncedUpdateRules(updatedRules);
        return updatedRules;
      });
    },
    [debouncedUpdateRules]
  );

  // Операторы для сравнения
  const [amoCRMOperatorsData] = useState<AmoCRMOperator[]>([
    { id: 1, name: "Равно" },
    { id: 2, name: "Не равно" },
  ]);

  // Определяем табы
  const allTabs: TabData[] = [
    {
      id: "tab1",
      amoName: "Сделки",
      bitrixName: "Лиды",
      amoLink: "leads",
      bitrixLink: "lead",
      entityType: "LEAD",
      inAmo: true,
    },
    {
      id: "tab2",
      amoName: "Компании",
      bitrixName: "Компании",
      amoLink: "companies",
      bitrixLink: "company",
      entityType: "COMPANY",
      inAmo: true,
      bitrixHide: true, // Скрыть для Bitrix24
    },
    {
      id: "tab3",
      amoName: "Контакты",
      bitrixName: "Контакты",
      amoLink: "contacts",
      bitrixLink: "contact",
      entityType: "CONTACT",
      inAmo: true,
      bitrixHide: true, // Скрыть для Bitrix24
    },
    {
      id: "tab4",
      amoName: "Сделки",
      bitrixName: "Сделки",
      amoLink: "deals",
      bitrixLink: "deal",
      entityType: "DEAL",
      inAmo: false,
    },
  ];

  // Фильтруем табы в зависимости от типа интеграции
  const visibleTabs = useMemo(() => {
    if (currentIntegrationType === "amocrm") {
      // Для AmoCRM отображаем только те табы, у которых inAmo = true
      return allTabs.filter((tab) => tab.inAmo);
    } else {
      // Для Bitrix24 отображаем только те табы, у которых нет флага bitrixHide
      return allTabs.filter((tab) => !tab.bitrixHide);
    }
  }, [currentIntegrationType]);

  // Преобразуем TabData в TabItem для компонента TabSelector
  const tabItems = useMemo(() => {
    return visibleTabs.map((tab) => ({
      id: tab.id,
      label: currentIntegrationType === "amocrm" ? tab.amoName : tab.bitrixName,
    }));
  }, [visibleTabs, currentIntegrationType]);

  // Инициализируем правила из сохраненных данных при монтировании компонента
  useEffect(() => {
    // Проверяем, это первое монтирование компонента
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;

      if (savedRules && savedRules.length > 0) {
        // Фильтруем правила, чтобы игнорировать невалидные
        const validSavedRules = savedRules.filter(
          (rule) =>
            rule.value &&
            rule.value.trim() !== "" &&
            rule.fieldId &&
            rule.fieldId !== 1 &&
            rule.fieldId !== "1" &&
            String(rule.fieldId).trim() !== "" &&
            rule.operatorId &&
            rule.operatorId > 0
        );

        // Добавляем поле description для правил, где оно отсутствует
        const rulesWithDescriptions = validSavedRules.map((rule) => {
          if (!rule.description) {
            // Находим соответствующее поле в apiFields
            const field = apiFields.find(
              (field) => String(field.id) === String(rule.fieldId)
            );
            // Если поле найдено, берем его name как description
            return {
              ...rule,
              description: field?.name || "",
            };
          }
          return rule;
        });

        // Создаем новые значения для inputValues на основе отфильтрованных savedRules
        const newInputValues: { [key: number]: string } = {};
        rulesWithDescriptions.forEach((rule) => {
          newInputValues[rule.id] = rule.value;
        });

        // Обновляем состояния
        setAmoCRMFilterRules(rulesWithDescriptions);
        setInputValues(newInputValues);

        // Явно отправляем правила в родительский компонент без дебаунса
        updateRulesImmediately(rulesWithDescriptions);
      } else {
        // Для первоначального рендера не создаем правила по умолчанию
        // Оставляем пустой массив правил
        setAmoCRMFilterRules([]);

        // Отправляем пустой массив правил в родительский компонент
        updateRulesImmediately([]);
      }
    }
  }, [
    savedRules,
    currentIntegrationType,
    visibleTabs,
    activeTab,
    apiFields,
    updateRulesImmediately,
  ]);

  // Отправляем обновленные правила в родительский компонент при изменении
  useEffect(() => {
    // Фильтруем правила, чтобы получить только заполненные
    // Проверяем дополнительно наличие валидных значений fieldId и operatorId
    const filledRules = amoCRMFilterRules.filter(
      (rule) =>
        rule.value &&
        rule.value.trim() !== "" &&
        rule.fieldId &&
        rule.fieldId !== 1 &&
        rule.fieldId !== "1" &&
        String(rule.fieldId).trim() !== "" &&
        rule.operatorId &&
        rule.operatorId > 0
    );

    // Преобразуем правила в строку JSON для сравнения
    const currentRulesJSON = JSON.stringify(filledRules);

    // Если правила не изменились по сравнению с последними отправленными, не отправляем их снова
    if (currentRulesJSON === lastSentRulesRef.current) {
      return;
    }

    // Проверяем изменилось ли количество правил с 1 до 0 (удален последний элемент)
    const wasLastElementDeleted =
      amoCRMFilterRules.length === 0 && lastSentRulesRef.current !== "[]";

    // Проверяем, есть ли базовые правила для сравнения
    if (savedRules && filledRules.length > 0) {
      // Проверка на реальные изменения в правилах
      // Фильтруем savedRules также для уверенности, что сравниваем только заполненные правила
      const filteredSavedRules = savedRules.filter(
        (rule) =>
          rule.value &&
          rule.value.trim() !== "" &&
          rule.fieldId &&
          rule.fieldId !== 1 &&
          rule.fieldId !== "1" &&
          String(rule.fieldId).trim() !== "" &&
          rule.operatorId &&
          rule.operatorId > 0
      );
      const rulesChanged =
        currentRulesJSON !== JSON.stringify(filteredSavedRules);

      if (rulesChanged) {
        debouncedUpdateRules(amoCRMFilterRules);
        lastSentRulesRef.current = currentRulesJSON;
      }
    } else {
      // Если savedRules отсутствуют или все правила пустые
      if (
        filledRules.length === 0 &&
        (lastSentRulesRef.current !== "[]" || wasLastElementDeleted)
      ) {
        // Если нет заполненных правил, но ранее были, отправляем пустой массив
        debouncedUpdateRules([]);
        lastSentRulesRef.current = "[]";
      } else if (filledRules.length > 0) {
        // Если есть заполненные правила, отправляем их
        debouncedUpdateRules(amoCRMFilterRules);
        lastSentRulesRef.current = currentRulesJSON;
      }
    }

    // Очистка таймера при размонтировании
    return () => {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
    };
  }, [amoCRMFilterRules, savedRules, debouncedUpdateRules]);

  // Функция для получения правильной ссылки на API для текущего таба
  const getCurrentTabLink = (): string => {
    const currentTab =
      visibleTabs.find((tab) => tab.id === activeTab) || visibleTabs[0];

    // Проверяем тип интеграции и возвращаем соответствующую ссылку
    if (currentIntegrationType === "amocrm") {
      return currentTab.amoLink;
    } else {
      return currentTab.bitrixLink;
    }
  };

  // Функция для получения полей по API
  const fetchFieldsByTab = useCallback(
    async (forceRetry: boolean = false) => {
      // Если запрос уже был успешным и это не форсированный повтор, не делаем запрос
      if (requestSucceeded && !forceRetry) {
        return;
      }

      if (!integrationId) {
        setApiError({ message: "ID интеграции не указан", code: 400 });
        return;
      }

      // Если уже загружаем, не запускаем повторно
      if (isLoading) return;

      // Если достигнуто максимальное количество попыток и это не принудительный повтор
      if (retryCount >= maxRetries && !forceRetry) {
        setApiError({
          message: `Превышено максимальное количество попыток (${maxRetries})`,
          code: 429,
          retry: false,
        });
        return;
      }

      // Если это принудительный повтор, сбрасываем счетчик и флаг успешного запроса
      if (forceRetry) {
        setRetryCount(0);
        setRequestSucceeded(false);
      }

      setIsLoading(true);
      setApiError(null);
      setApiSuccess(false);

      try {
        const tabLink = getCurrentTabLink();
        
        // ДЕМО-РЕЖИМ: Используем моковые данные вместо API запроса
        // Получаем моковые данные для этой интеграции и таба
        const integrationFields = mockIntegrationFields[String(integrationId)];
        const data = integrationFields?.[tabLink] || [];
        
        try {
          // Обрабатываем полученные поля
          const processedFields = data.map((field: any) => ({
            id: field.id || field.ID,
            name: field.name || field.id || field.ID,
            value: field.value || field.name || field.id || field.ID,
            options: field.options || [],
          }));

          // Сохраняем полученные данные в состоянии
          setApiFields(processedFields);

          // Сохраняем данные в sessionStorage для последующего использования
          const tabKey = `${integrationId}_${activeTab}_${currentIntegrationType}_fields`;
          sessionStorage.setItem(
            `tab_fields_${tabKey}`,
            JSON.stringify(processedFields)
          );

          // Если всё успешно, показываем уведомление об успехе
          setApiSuccess(true);

          // Через 3 секунды скрываем уведомление
          setTimeout(() => {
            setApiSuccess(false);
          }, 3000);

          // Устанавливаем флаг успешного запроса
          setRequestSucceeded(true);

          // Сбрасываем счетчик попыток при успешном запросе
          setRetryCount(0);

          // Помечаем, что запрос был успешно выполнен для этого таба
          sessionStorage.setItem(`tab_request_${tabKey}`, "true");
        } catch (error) {
          logger.error("Ошибка при получении полей", error);

          // Подготавливаем объект ошибки
          const errorObj: ApiError = {
            message:
              error instanceof Error ? error.message : "Неизвестная ошибка",
            code: 500, // Для необработанных ошибок используем код 500
            retry: false, // В демо-режиме не делаем повторные попытки
          };

          setApiError(errorObj);
        }
      } catch (error) {
        logger.error("Ошибка при получении полей", error);

        // Подготавливаем объект ошибки
        const errorObj: ApiError = {
          message:
            error instanceof Error ? error.message : "Неизвестная ошибка",
          code: 500, // Для необработанных ошибок используем код 500
          retry: false, // В демо-режиме не делаем повторные попытки
        };

        setApiError(errorObj);
      } finally {
        setIsLoading(false);
      }
    },
    [
      integrationId,
      isLoading,
      retryCount,
      maxRetries,
      currentIntegrationType,
      activeTab,
      visibleTabs,
      requestSucceeded,
    ]
  );

  // Функция для явного повторного запроса (для кнопки Повторить)
  const handleRetry = () => {
    if (activeTab && integrationId) {
      // Сбрасываем флаг успешного выполнения запроса для этого таба
      const tabKey = `${integrationId}_${activeTab}_${currentIntegrationType}_fields`;
      sessionStorage.removeItem(`tab_request_${tabKey}`);

      // Запускаем запрос заново
      fetchFieldsByTab(true);
    }
  };

  // При изменении таба загружаем данные для него
  useEffect(() => {
    // При изменении таба сбрасываем состояния
    setApiError(null);
    setApiSuccess(false);

    // Сбрасываем флаг успешного запроса
    setRequestSucceeded(false);

    // При смене таба проверяем, есть ли сохраненные данные
    if (activeTab && integrationId) {
      const tabKey = `${integrationId}_${activeTab}_${currentIntegrationType}_fields`;

      // Пытаемся восстановить сохраненные данные
      const savedFields = sessionStorage.getItem(`tab_fields_${tabKey}`);
      if (savedFields) {
        try {
          const parsedFields = JSON.parse(savedFields);
          setApiFields(parsedFields);
        } catch (e) {
          logger.error("Ошибка при парсинге сохраненных полей", e);
          // Если не удалось загрузить сохраненные данные, делаем новый запрос
          fetchFieldsByTab();
        }
      } else {
        // Проверяем, нужно ли выполнить запрос для нового таба
        const alreadyFetched =
          sessionStorage.getItem(`tab_request_${tabKey}`) === "true";

        if (!alreadyFetched && !isLoading) {
          // Выполняем запрос для нового таба
          fetchFieldsByTab();
        }
      }
    }
  }, [
    activeTab,
    integrationId,
    currentIntegrationType,
    fetchFieldsByTab,
    isLoading,
  ]);

  // Обработчик для изменения типа экспорта правила
  const handleExportTypeChange = (ruleId: number, exportType: string) => {
    setAmoCRMFilterRules((prev) =>
      prev.map((rule) => (rule.id === ruleId ? { ...rule, exportType } : rule))
    );
  };

  // Обработчики для правил фильтрации
  const handleFieldChange = useCallback(
    (ruleId: number, fieldId: number | string) => {
      // Находим информацию о выбранном поле
      const selectedField = apiFields.find(
        (field) => String(field.id) === String(fieldId)
      );

      // Обновляем правило с новым fieldId и добавляем description на основе name поля
      setAmoCRMFilterRules((prev) =>
        prev.map((rule) =>
          rule.id === ruleId
            ? {
                ...rule,
                fieldId,
                // Сохраняем имя выбранного поля как description, если оно доступно
                description: selectedField?.name || "",
                // Сбрасываем значение при смене поля, чтобы избежать несоответствий
                value: "",
              }
            : rule
        )
      );

      // Сбрасываем значение инпута при смене поля
      setInputValues((prev) => ({
        ...prev,
        [ruleId]: "",
      }));

      // Закрываем дропдаун после выбора
      setOpenFieldDropdown(null);
    },
    [apiFields]
  );

  const handleOperatorChange = useCallback(
    (ruleId: number, operatorId: number) => {
      setAmoCRMFilterRules((prevRules) =>
        prevRules.map((rule) =>
          rule.id === ruleId ? { ...rule, operatorId } : rule
        )
      );
      setOpenOperatorDropdown(null);
    },
    []
  );

  const handleValueChange = useCallback(
    (ruleId: number, value: string) => {
      // Сравниваем значение с текущим значением, чтобы избежать лишних обновлений
      const currentRule = amoCRMFilterRules.find((rule) => rule.id === ruleId);

      // Обновляем правило только если значение не пустое или если текущее значение отличается
      if (currentRule && currentRule.value !== value) {
        setAmoCRMFilterRules((prevRules) => {
          const updatedRules = prevRules.map((rule) =>
            rule.id === ruleId ? { ...rule, value } : rule
          );
          // Немедленно отправляем обновленные правила в родительский компонент
          debouncedUpdateRules(updatedRules);
          return updatedRules;
        });
      }

      // Обновляем также локальное состояние для инпута
      setInputValues((prev) => ({
        ...prev,
        [ruleId]: value,
      }));

      setOpenValueDropdown(null);
    },
    [amoCRMFilterRules, debouncedUpdateRules]
  );

  const handleDeleteRule = useCallback(
    (ruleId: number) => {
      // Удаляем правило из списка правил
      setAmoCRMFilterRules((prevRules) => {
        const updatedRules = prevRules.filter((rule) => rule.id !== ruleId);

        // Если удалили последнее правило, немедленно отправляем пустой массив
        if (updatedRules.length === 0) {
          updateRulesImmediately([]);
        } else {
          // В противном случае просто обновляем через дебаунс
          debouncedUpdateRules(updatedRules);
        }

        return updatedRules;
      });

      // Также удаляем значение из inputValues
      setInputValues((prev) => {
        const newValues = { ...prev };
        delete newValues[ruleId];
        return newValues;
      });
    },
    [debouncedUpdateRules, updateRulesImmediately]
  );

  const handleAddRule = useCallback(() => {
    // Определяем новый ID для правила
    const newId =
      amoCRMFilterRules.length > 0
        ? Math.max(0, ...amoCRMFilterRules.map((rule) => rule.id)) + 1
        : 1;

    // Получаем текущий таб для установки exportType
    const currentTab =
      visibleTabs.find((tab) => tab.id === activeTab) || visibleTabs[0];
    const exportType =
      currentIntegrationType === "amocrm"
        ? currentTab.amoLink
        : currentTab.bitrixLink;

    // Убедимся, что для нового правила есть валидный fieldId
    const defaultFieldId = apiFields.length > 0 ? apiFields[0].id : null;

    // Если нет доступных полей, не создаем правило
    if (!defaultFieldId) {
      logger.warn("Не удалось создать правило: отсутствуют поля для выбора");
      return;
    }

    // Находим информацию о выбранном поле для description
    const selectedField = apiFields.find(
      (field) => String(field.id) === String(defaultFieldId)
    );

    // Создаем новое правило с текущим типом экспорта
    const newRule = {
      id: newId,
      fieldId: defaultFieldId,
      operatorId: 1, // Значение по умолчанию для оператора
      value: "", // Пустое значение для начала
      exportType,
      description: selectedField?.name || "", // Добавляем описание из имени поля
    };

    // Обновляем состояние правил
    setAmoCRMFilterRules((prevRules) => {
      const updatedRules = [...prevRules, newRule];
      // Немедленно отправляем обновленные правила в родительский компонент
      debouncedUpdateRules(updatedRules);
      return updatedRules;
    });

    // Обновляем также состояние inputValues для нового правила
    setInputValues((prev) => ({
      ...prev,
      [newId]: "",
    }));

    // Автоматически открываем дропдаун для выбора значения
    setOpenValueDropdown(newId);
  }, [
    amoCRMFilterRules,
    apiFields,
    activeTab,
    currentIntegrationType,
    visibleTabs,
    debouncedUpdateRules,
  ]);

  // Автоматически скрываем уведомление об успехе через 3 секунды
  useEffect(() => {
    if (apiSuccess) {
      const timer = setTimeout(() => {
        setApiSuccess(false);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [apiSuccess]);


  // Функция для рендеринга селектора поля
  const renderFieldSelect = useCallback(
    (rule: AmoCRMFilterRule) => {
      // Находим выбранное поле по ID
      const selectedField = apiFields.find(
        (field) => String(field.id) === String(rule.fieldId)
      );

      // Фильтруем поля по поисковому запросу
      const filteredFields = apiFields.filter(
        (field) =>
          !searchQuery ||
          field.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          String(field.id).toLowerCase().includes(searchQuery.toLowerCase())
      );

      return (
        <div className="relative w-[550px]">
          <div
            className={`h-[38px] ${
              openFieldDropdown === rule.id
                ? "bg-transparent border border-[#0177FB] rounded-tl-[8px] rounded-bl-[8px]"
                : "bg-[#EFF6FF] border border-[#D9E7FF] rounded-tl-[8px] rounded-bl-[8px]"
            } px-[10px] py-[8px] flex justify-between items-center cursor-pointer`}
            onClick={() =>
              setOpenFieldDropdown(
                openFieldDropdown === rule.id ? null : rule.id
              )
            }
          >
            <span
              className={`font-medium text-[12px] leading-[100%] ${
                openFieldDropdown === rule.id
                  ? "text-[#0177FB]"
                  : "text-[#415170]"
              }`}
            >
              {selectedField
                ? selectedField.name
                : rule.description || "Параметр"}
            </span>
            <img
              src={arrowIcon}
              alt="Развернуть"
              className={`w-[22px] h-[22px] transform ${
                openFieldDropdown === rule.id ? "rotate-90" : "-rotate-90"
              }`}
              style={{
                filter:
                  "invert(29%) sepia(91%) saturate(1954%) hue-rotate(202deg) brightness(95%) contrast(98%)",
              }}
            />
          </div>

          {openFieldDropdown === rule.id && (
            <div className="w-full border border-[#EFF6FF] border-t-0 rounded-b-[8px] bg-white overflow-hidden">
              {/* Табы для типов сущностей */}
              <div
                className="px-[10px] pt-[10px]"
                style={{ width: "fit-content" }}
              >
                <TabSelector
                  tabs={tabItems}
                  activeTab={activeTab}
                  onChange={(tabId: string) => {
                    // Используем существующую функцию handleTabChange
                    handleTabChange(tabId);

                    // Также установим exportType для текущего правила
                    const currentTab =
                      visibleTabs.find((tab) => tab.id === tabId) ||
                      visibleTabs[0];
                    const exportType =
                      currentIntegrationType === "amocrm"
                        ? currentTab.amoLink
                        : currentTab.bitrixLink;

                    // Обновляем только текущее правило
                    handleExportTypeChange(rule.id, exportType);
                  }}
                />
              </div>

              {/* Поиск */}
              <div className="p-[10px]">
                <div className="relative w-full">
                  <div className="absolute left-[10px] top-[30%] transform -translate-y-1/2] z-10">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M7 13C10.3137 13 13 10.3137 13 7C13 3.68629 10.3137 1 7 1C3.68629 1 1 3.68629 1 7C1 10.3137 3.68629 13 7 13Z"
                        stroke="#8F8F8F"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M15 15L11 11"
                        stroke="#8F8F8F"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <input
                    type="text"
                    className="w-full h-[38px] bg-[#F6F6F6] rounded-[8px] pl-[35px] pr-[10px] outline-none text-[14px]"
                    placeholder="Поиск"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              {/* Разделитель */}
              <div className="h-[1px] bg-[#EFF6FF] mx-0 my-[10px]"></div>

              {/* Скроллируемый список полей */}
              <div
                className="max-h-[300px] overflow-y-auto pr-[4px] pb-[10px] custom-scrollbar"
                style={{
                  scrollbarWidth: "thin",
                  scrollbarColor: "#0177FB #EFF6FF",
                }}
              >
                {isLoading ? (
                  <div className="text-center text-[#51607D] text-[14px] py-[10px]">
                    Загрузка полей...
                  </div>
                ) : filteredFields.length > 0 ? (
                  filteredFields.map((field) => (
                    <div
                      key={field.id}
                      className="flex items-center py-[2px] cursor-pointer"
                      onClick={() => {
                        handleFieldChange(rule.id, field.id);
                      }}
                    >
                      <div className="w-[24px] h-[24px] flex items-center justify-center ml-[10px]">
                        <div className="w-[14px] h-[14px] border border-[#0177FB] rounded-[4px] flex items-center justify-center">
                          {String(field.id) === String(rule.fieldId) && (
                            <img
                              src={checkIcon}
                              alt="Выбрано"
                              className="w-[6px] h-[5px]"
                            />
                          )}
                        </div>
                      </div>
                      <div className="flex items-center ml-[2px] px-[6px] h-[24px] hover:bg-[#EFF6FF] hover:rounded-[8px]">
                        <span
                          className={`text-[12px] leading-[100%] ${
                            String(field.id) === String(rule.fieldId)
                              ? "font-bold text-[#0177FB]"
                              : "font-semibold text-[#415170]"
                          }`}
                        >
                          {field.name}{" "}
                          <span className="text-[8px] text-[#8F8F8F] font-normal">
                            ({field.id})
                          </span>
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-[#51607D] text-[14px] py-[10px]">
                    {searchQuery
                      ? "Не найдено полей по вашему запросу"
                      : "Список полей пуст"}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      );
    },
    [
      apiFields,
      searchQuery,
      openFieldDropdown,
      activeTab,
      visibleTabs,
      currentIntegrationType,
      handleExportTypeChange,
      handleFieldChange,
    ]
  );

  // Функция для рендеринга селектора оператора
  const renderOperatorSelect = useCallback(
    (rule: AmoCRMFilterRule) => {
      // Находим выбранный оператор по ID
      const selectedOperator = amoCRMOperatorsData.find(
        (operator) => operator.id === rule.operatorId
      );

      return (
        <div className="relative w-[150px]">
          <div
            className={`h-[38px] ${
              openOperatorDropdown === rule.id
                ? "bg-transparent border border-[#0177FB]"
                : "bg-[#EFF6FF] border border-[#D9E7FF]"
            } px-[10px] py-[8px] flex justify-between items-center cursor-pointer`}
            onClick={() =>
              setOpenOperatorDropdown(
                openOperatorDropdown === rule.id ? null : rule.id
              )
            }
          >
            <span
              className={`font-medium text-[12px] leading-[100%] ${
                openOperatorDropdown === rule.id
                  ? "text-[#0177FB]"
                  : "text-[#415170]"
              }`}
            >
              {selectedOperator ? selectedOperator.name : "Равно"}
            </span>
            <img
              src={arrowIcon}
              alt="Развернуть"
              className={`w-[22px] h-[22px] transform ${
                openOperatorDropdown === rule.id ? "rotate-90" : "-rotate-90"
              }`}
              style={{
                filter:
                  "invert(29%) sepia(91%) saturate(1954%) hue-rotate(202deg) brightness(95%) contrast(98%)",
              }}
            />
          </div>

          {openOperatorDropdown === rule.id && (
            <div className="w-full border border-[#EFF6FF] border-t-0 rounded-b-[8px] bg-white overflow-hidden">
              <div className="px-[2px] pt-[10px] pb-[10px]">
                {/* Скроллируемый список операторов */}
                <div
                  className="max-h-[250px] overflow-y-auto pr-[4px] custom-scrollbar"
                  style={{
                    scrollbarWidth: "thin",
                    scrollbarColor: "#0177FB #EFF6FF",
                  }}
                >
                  {amoCRMOperatorsData.map((op) => (
                    <div
                      key={op.id}
                      className="flex items-center py-[2px] cursor-pointer mb-[2px]"
                      onClick={() => {
                        handleOperatorChange(rule.id, op.id);
                      }}
                    >
                      <div className="w-[24px] h-[24px] flex items-center ml-[10px]">
                        <div className="w-[14px] h-[14px] border border-[#0177FB] rounded-full flex items-center justify-center">
                          {op.id === rule.operatorId && (
                            <div className="w-[8px] h-[8px] rounded-full bg-[#0177FB]" />
                          )}
                        </div>
                      </div>

                      <div className="flex items-center ml-[2px] px-[6px] py-[8px] hover:bg-[#EFF6FF] hover:rounded-[8px]">
                        <span
                          className={`text-[12px] font-semibold leading-[100%] ${
                            op.id === rule.operatorId
                              ? "text-[#0177FB]"
                              : "text-[#415170]"
                          }`}
                        >
                          {op.name}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      );
    },
    [amoCRMOperatorsData, openOperatorDropdown, handleOperatorChange]
  );

  // Функция для рендеринга поля ввода значения
  const renderValueInput = useCallback(
    (rule: AmoCRMFilterRule) => {
      // Находим выбранное поле по ID
      const selectedField = apiFields.find(
        (field) => String(field.id) === String(rule.fieldId)
      );

      // Проверяем, есть ли у поля опции
      const hasOptions =
        selectedField?.options && selectedField.options.length > 0;

      // Если у поля есть options, находим выбранную опцию по ID
      const selectedOption = selectedField?.options?.find(
        (option) => option.ID === rule.value
      );

      // Получаем текущее значение из inputValues
      const currentInputValue = inputValues[rule.id] || "";

      // Если опций нет, показываем просто инпут без дропдауна
      if (!hasOptions) {
        return (
          <div className="relative w-[300px]">
            <input
              type="text"
              className="w-full h-[38px] bg-[#ffffff] border border-[#D9E7FF] rounded-tr-[8px] rounded-br-[8px] px-[10px] outline-none text-[12px] font-medium text-[#415170]"
              placeholder="Введите значение"
              value={currentInputValue}
              onChange={(e) => {
                const newValue = e.target.value;
                handleInputValueChange(rule.id, newValue);
              }}
            />
          </div>
        );
      }

      // Если есть опции, показываем дропдаун
      const displayValue = selectedOption?.VALUE || "Значение";

      return (
        <div className="relative w-[300px]">
          <div
            className={`h-[38px] ${
              openValueDropdown === rule.id
                ? "bg-transparent border border-[#0177FB] rounded-tr-[8px] rounded-br-[8px]"
                : "bg-[#EFF6FF] border border-[#D9E7FF] rounded-tr-[8px] rounded-br-[8px]"
            } px-[10px] py-[8px] flex justify-between items-center cursor-pointer`}
            onClick={() =>
              setOpenValueDropdown(
                openValueDropdown === rule.id ? null : rule.id
              )
            }
          >
            <span
              className={`font-medium text-[12px] leading-[100%] truncate max-w-[200px] ${
                openValueDropdown === rule.id
                  ? "text-[#0177FB]"
                  : "text-[#415170]"
              }`}
            >
              {displayValue}
            </span>
            <img
              src={arrowIcon}
              alt="Развернуть"
              className={`w-[22px] h-[22px] transform ${
                openValueDropdown === rule.id ? "rotate-90" : "-rotate-90"
              }`}
              style={{
                filter:
                  "invert(29%) sepia(91%) saturate(1954%) hue-rotate(202deg) brightness(95%) contrast(98%)",
              }}
            />
          </div>

          {openValueDropdown === rule.id && (
            <div className="w-full border border-[#EFF6FF] border-t-0 rounded-b-[8px] bg-white overflow-hidden">
              <div className="px-[2px] pt-[10px] pb-[10px]">
                <div
                  className="max-h-[250px] overflow-y-auto pr-[4px] custom-scrollbar"
                  style={{
                    scrollbarWidth: "thin",
                    scrollbarColor: "#0177FB #EFF6FF",
                  }}
                >
                  {selectedField?.options?.map((option) => (
                    <div
                      key={option.ID}
                      className="flex items-center py-[2px] cursor-pointer mb-[2px]"
                      onClick={() => {
                        handleValueChange(rule.id, option.ID);
                        setOpenValueDropdown(null);
                      }}
                    >
                      <div className="w-[24px] h-[24px] flex items-center ml-[10px]">
                        <div className="w-[14px] h-[14px] border border-[#0177FB] rounded-full flex items-center justify-center">
                          {option.ID === rule.value && (
                            <div className="w-[8px] h-[8px] rounded-full bg-[#0177FB]" />
                          )}
                        </div>
                      </div>

                      <div className="flex items-center ml-[2px] px-[6px] py-[8px] hover:bg-[#EFF6FF] hover:rounded-[8px]">
                        <span
                          className={`text-[12px] font-semibold leading-[100%] ${
                            option.ID === rule.value
                              ? "text-[#0177FB]"
                              : "text-[#415170]"
                          }`}
                        >
                          {option.VALUE}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      );
    },
    [
      apiFields,
      inputValues,
      openValueDropdown,
      handleInputValueChange,
      handleValueChange,
    ]
  );

  // Обработчик изменения активного таба
  const handleTabChange = useCallback(
    (tabId: string) => {
      setActiveTab(tabId);

      // Находим данные таба
      const currentTab =
        visibleTabs.find((tab) => tab.id === tabId) || visibleTabs[0];

      // Определяем exportType для текущего таба и типа интеграции
      const exportType =
        currentIntegrationType === "amocrm"
          ? currentTab.amoLink
          : currentTab.bitrixLink;

      // Обновляем exportType во всех правилах
      setAmoCRMFilterRules((prevRules) =>
        prevRules.map((rule) => ({
          ...rule,
          exportType,
        }))
      );
    },
    [visibleTabs, currentIntegrationType]
  );

  return (
    <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
      <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%] mb-[10px]">
        По полям
      </h3>

      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>

      {/* Отображаем уведомление об успехе */}
      {apiSuccess && (
        <div className="mb-[15px] p-[10px] bg-[#EFF6FF] border border-[#0177FB] rounded-[8px] text-[#0177FB] text-[14px] flex items-center justify-between">
          <div className="flex items-center">
            <span className="mr-[5px]">✅</span>
            Данные полей успешно получены
          </div>
          <div className="text-[12px] opacity-80">
            Полей: {apiFields.length}
          </div>
        </div>
      )}

      {/* Отображаем ошибку, если она есть */}
      {apiError && (
        <div className="mb-[15px] p-[10px] bg-[#FFF1F0] border border-[#FF4C00] rounded-[8px] text-[#FF4C00] text-[14px]">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <span className="mr-[5px]">❌</span>
              {apiError.message} (Код: {apiError.code})
            </div>
            {apiError.retry && (
              <button
                className="px-[10px] py-[5px] bg-[#FF4C00] text-white rounded-[4px] hover:bg-[#E64300] transition-colors"
                onClick={handleRetry}
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center">
                    <div className="w-[14px] h-[14px] border-2 border-white border-t-transparent rounded-full animate-spin mr-[5px]"></div>
                    Загрузка...
                  </div>
                ) : (
                  "Повторить"
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Индикатор загрузки, если данные загружаются */}
      {isLoading && !apiError && !apiSuccess && (
        <div className="mb-[15px] p-[10px] bg-[#EFF6FF] border border-[#0177FB] rounded-[8px] text-[#0177FB] text-[14px] flex items-center">
          <div className="w-[20px] h-[20px] border-2 border-[#0177FB] border-t-transparent rounded-full animate-spin mr-[10px]"></div>
          Загрузка полей...
        </div>
      )}

      {/* Выпадающий список */}
      <div className="w-full mb-[15px]">
        {isDropdownOpen && (
          <div className="w-full border border-[#EFF6FF] border-t-0 rounded-b-[8px] bg-white overflow-hidden">
            {/* Табы */}
            <div className="p-[10px]">
              <TabSelector
                tabs={tabItems}
                activeTab={activeTab}
                onChange={handleTabChange}
              />
            </div>

            {/* Разделитель */}
            <div className="h-[1px] bg-[#EFF6FF] mx-0 my-[10px]"></div>
          </div>
        )}
      </div>

      {/* Список правил фильтрации */}
      <div className="space-y-[10px]">
        {amoCRMFilterRules.length > 0 ? (
          amoCRMFilterRules.map((rule) => (
            <div key={rule.id} className="flex items-start">
              {/* Селектор поля */}
              {renderFieldSelect(rule)}

              {/* Селектор оператора */}
              {renderOperatorSelect(rule)}

              {/* Поле ввода значения */}
              {renderValueInput(rule)}

              {/* Кнопка удаления правила */}
              <button
                className="w-[38px] h-[38px] flex items-center justify-center bg-[#F6F6F6] rounded-[8px] ml-[6px]"
                onClick={() => handleDeleteRule(rule.id)}
              >
                <img
                  src={closeIcon}
                  alt="Удалить"
                  className="w-[20px] h-[20px]"
                />
              </button>
            </div>
          ))
        ) : (
          <div className="text-center text-[#51607D] text-[14px] py-[10px]">
            Нет правил фильтрации. Добавьте правило с помощью кнопки ниже.
          </div>
        )}
      </div>

      {/* Кнопка добавления правила */}
      <div className="mt-[15px] border-t border-[#D9E7FF] pt-[15px]">
      <button
        className="h-[38px] flex items-center gap-[8px] text-[#0177FB] font-medium text-[14px] rounded-[8px]"
        onClick={handleAddRule}
      >
       <svg width="16" height="16" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M10.5 2.66406V17.6641" stroke="#0177FB" stroke-width="2" stroke-linecap="round"/>
<path d="M18 10.1641L3 10.1641" stroke="#0177FB" stroke-width="2" stroke-linecap="round"/>
</svg>

        <span className="font-medium text-[14px] leading-[100%] text-[#0177FB]">
          Добавить фильтр
        </span>
      </button>
      </div>
    </div>
  );
};

export default CustomFieldsSection;
