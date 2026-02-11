import React, { useState, useEffect, useRef } from "react";
import checkIcon from "../../assets/icons/check.svg";
import closeIcon from "../../assets/icons/close.svg";
import TabSelector, { TabItem } from "../ui/TabSelector";
import { logger } from "../../utils/logger";
import { mockIntegrationFields } from "../../services/demo/mockData";

// Определение типов выгрузки
export interface ExportTypeConfig {
  exportType: string;
  label: string;
  supportedIntegrations: string[];
  systemName: string;
  integrationSpecificNames: {
    amocrm?: string;
    bitrix24?: string;
  };
  integrationSpecificLabels?: {
    amocrm?: string;
    bitrix24?: string;
  };
}

// Массив конфигураций типов выгрузки
export const exportTypes: ExportTypeConfig[] = [
  {
    exportType: "leads",
    label: "Лиды",
    supportedIntegrations: ["amocrm", "bitrix24"],
    systemName: "LEAD",
    integrationSpecificNames: {
      amocrm: "leads",
      bitrix24: "lead",
    },
    integrationSpecificLabels: {
      amocrm: "Сделки",
      bitrix24: "Лиды",
    },
  },
  {
    exportType: "companies",
    label: "Компании",
    supportedIntegrations: ["amocrm", "bitrix24"],
    systemName: "COMPANY",
    integrationSpecificNames: {
      amocrm: "companies",
      bitrix24: "company",
    },
  },
  {
    exportType: "deals",
    label: "Сделки",
    supportedIntegrations: ["bitrix24"],
    systemName: "DEAL",
    integrationSpecificNames: {
      bitrix24: "deal",
    },
  },
  {
    exportType: "contacts",
    label: "Контакты",
    supportedIntegrations: ["amocrm", "bitrix24"],
    systemName: "CONTACT",
    integrationSpecificNames: {
      amocrm: "contacts",
      bitrix24: "contact",
    },
  },
];



interface CrmFieldOption {
  id: string;
  value: string;
  ID?: string; // Для совместимости с бэком
  VALUE?: string; // Для совместимости с бэком
}

interface CrmCustomField {
  id: number | string;
  name: string;
  value: string;
  options?: CrmFieldOption[];
  ID?: number | string; // Для совместимости с бэком
}

// Новый интерфейс для crm_questions
interface CrmQuestion {
  entity_type: string;
  crm_id: string;
  name: string;
  options: Array<{
    VALUE: string;
    ID?: string;
  }>;
}

// Новый интерфейс
interface ExportFieldsSectionProps {
  systemFields?: {
    entityLink?: boolean;
    phoneNumber?: boolean;
    callType?: boolean;
    callCounter?: boolean;
    pipeline?: boolean;
    stage?: boolean;
    writeNote?: boolean;
  };
  onFieldToggle?: (fieldName: string, value: boolean) => void;
  currentIntegrationType: string;
  integrationId?: string;
  crm_data?: {
    system_fields?: any[];
    user_fields?: any[];
    crm_fields?: any[];
  };
  onCrmFieldsUpdate?: (fields: any[]) => void;
  // Новые пропсы для crm_questions
  crmQuestions?: CrmQuestion[];
  onCrmQuestionsUpdate?: (questions: CrmQuestion[]) => void;
}

const ExportFieldsSection: React.FC<ExportFieldsSectionProps> = ({
  systemFields = {},
  onFieldToggle = () => {},
  currentIntegrationType,
  integrationId,
  crm_data,
  onCrmFieldsUpdate,
  crmQuestions = [],
  onCrmQuestionsUpdate,
}) => {
  // Добавляем состояния для управления загрузкой полей
  const [crmCustomFields, setCrmCustomFields] = useState<CrmCustomField[]>([]);
  const [isFetchingCustomFields, setIsFetchingCustomFields] =
    useState<boolean>(false);
  const [customFieldsError, setCustomFieldsError] = useState<string | null>(
    null
  );
  const [isCustomFieldsDropdownOpen, setIsCustomFieldsDropdownOpen] =
    useState<boolean>(false);
  const [amoCRMFieldsSearchQuery, setAmoCRMFieldsSearchQuery] =
    useState<string>("");

  // Новое состояние для crm_questions
  const [localCrmQuestions, setLocalCrmQuestions] =
    useState<CrmQuestion[]>(crmQuestions);

  // Кэш для хранения загруженных полей по типам сущностей
  const fieldsCache = useRef<Record<string, CrmCustomField[]>>({});

  // Отслеживаем, был ли уже сделан начальный вызов обновления полей
  const initialUpdateDone = useRef<boolean>(false);

  // Состояние для принудительного ререндеринга после изменения полей
  const [selectedFieldsUpdateCounter, setSelectedFieldsUpdateCounter] =
    useState<number>(0);

  // Локальное состояние для отслеживания выбранных полей (для быстрой реакции UI)
  // Изменяем структуру на комбинацию типа сущности и ID поля
  const [localSelectedFields, setLocalSelectedFields] = useState<
    Record<string, boolean>
  >({});

  // useEffect для синхронизации crm_questions с пропсами
  useEffect(() => {
    if (crmQuestions && crmQuestions.length > 0) {
      setLocalCrmQuestions(crmQuestions);
    }
  }, [crmQuestions]);

  // Вспомогательная функция для создания уникального ключа для поля
  const getFieldKey = (fieldId: string, entityType: string): string => {
    return `${entityType}:${fieldId}`;
  };

  // Вспомогательная функция для безопасного доступа к полям
  const isFieldChecked = (fieldName: string): boolean => {
    return Boolean(
      systemFields && systemFields[fieldName as keyof typeof systemFields]
    );
  };

  // Обновленный обработчик переключения чекбоксов
  const handleCheckboxChange = (name: string) => {
    onFieldToggle(name, !isFieldChecked(name));
  };

  // Обработчик изменения типа экспорта (необходим для TabSelector)
  const handleExportTypeChange = (newExportType: string) => {
    // Сначала проверим, изменился ли тип и нужно ли что-то делать
    if (newExportType === internalActiveExportType) {
      return;
    }

    // Если выбран таб "Системные поля", не делаем API запрос
    if (newExportType === "system_fields") {
      setInternalActiveExportType(newExportType);
      setCrmCustomFields([]); // Очищаем список полей CRM
      return;
    }

    // Сохраняем тип экспорта
    setInternalActiveExportType(newExportType);

    // Загружаем поля для нового типа экспорта, если необходимо
    if (integrationId) {
      // Загружаем новые поля для отображения пользователю
      fetchCustomFields(
        getApiExportType(newExportType, currentIntegrationType)
      );
    }

    // Обновление локального состояния выбранных полей произойдет автоматически
    // через useEffect с зависимостью от activeExportType
  };

  // Функция для получения правильного названия типа для API
  const getApiExportType = (
    exportType: string,
    integrationType: string
  ): string => {
    // Корректные значения для amoCRM: leads, contacts, companies
    // Корректные значения для Bitrix24: lead, deal, contact, company
    if (integrationType === "amocrm") {
      // Для AmoCRM маппинг:
      switch (exportType) {
        case "leads":
          return "leads";
        case "contacts":
          return "contacts";
        case "companies":
          return "companies";
        default:
          return "leads"; // По умолчанию leads
      }
    } else if (integrationType === "bitrix24") {
      // Для Bitrix24 маппинг:
      // Специальная обработка для "leads" -> "lead" в Bitrix24
      if (exportType === "leads") {
        return "lead";
      }

      switch (exportType) {
        case "lead":
        case "leads":
          return "lead";
        case "deals":
          return "deal";
        case "contacts":
          return "contact";
        case "companies":
          return "company";
        default:
          return "lead"; // По умолчанию lead
      }
    }
    return exportType;
  };

  // Функция для получения дефолтного типа экспорта
  const getDefaultExportType = (integrationType: string): string => {
    // Для Bitrix24 тоже используем "leads" для совместимости с интерфейсом
    if (integrationType === "bitrix24") return "leads";
    // Для AmoCRM и других интеграций
    return "leads";
  };

  // Определяем доступные типы выгрузки для текущей интеграции
  const availableExportTypes = exportTypes.filter((type) =>
    type.supportedIntegrations.includes(currentIntegrationType)
  );

  // Конфигурация системных полей
  const systemFieldsConfig = [
    { id: "entityLink", label: "Ссылка на сущность звонка" },
    { id: "phoneNumber", label: "Номер телефона" },
    { id: "callType", label: "Тип звонка" },
    { id: "callCounter", label: "Номер звонка по счету" },
    ...(currentIntegrationType === "bitrix24"
      ? [
          { id: "pipeline", label: "Воронки" },
          { id: "stage", label: "Статусы" },
        ]
      : []),
  ];

  // Преобразуем availableExportTypes в TabItem и добавляем таб "Системные поля"
  const exportTypeTabs: TabItem[] = [
    ...availableExportTypes.map((type) => ({
      id: type.exportType,
      label:
        type.integrationSpecificLabels?.[
          currentIntegrationType as keyof typeof type.integrationSpecificLabels
        ] || type.label,
    })),
    { id: "system_fields", label: "Системные поля" },
  ];

  // Состояние для активного типа выгрузки
  const [internalActiveExportType, setInternalActiveExportType] =
    useState<string>(() => {
      // Для Bitrix24 всегда по умолчанию выбираем "leads" (Лиды)
      if (currentIntegrationType === "bitrix24") {
        return "leads";
      }

      // Для других интеграций
      if (availableExportTypes.length === 0) return "";
      return getDefaultExportType(currentIntegrationType);
    });

  // Активный тип экспорта
  const activeExportType =
    internalActiveExportType || getDefaultExportType(currentIntegrationType);

  // Эффект для инициализации при первой загрузки данных
  useEffect(() => {
    // При первой загрузке инициализируем локальное состояние
    if (
      crm_data &&
      crm_data.crm_fields &&
      Object.keys(localSelectedFields).length === 0 &&
      !initialUpdateDone.current
    ) {
      const newSelectedFields: Record<string, boolean> = {};

      // Добавляем поля из crm_fields (уже выбранные пользователем)
      crm_data.crm_fields.forEach((field: any) => {
        const fieldId = String(field.crm_field_id);
        const fieldKey = getFieldKey(fieldId, field.crm_entity_type);
        newSelectedFields[fieldKey] = true;
      });

      // Устанавливаем новое состояние
      setLocalSelectedFields(newSelectedFields);
      initialUpdateDone.current = true;
    }
  }, [crm_data, activeExportType]); // Убираем localSelectedFields из зависимостей

  // Эффект для обновления локального состояния при переключении таба
  useEffect(() => {
    // Если есть данные и локальное состояние уже инициализировано, обновляем для нового таба
    if (crm_data && crm_data.crm_fields && initialUpdateDone.current) {
      const currentSystemEntityType = getSystemEntityType(activeExportType);

      // ВАЖНО: Сохраняем все выбранные поля из предыдущего состояния (всех типов)
      // и обновляем только поля текущего типа
      setLocalSelectedFields((prev) => {
        // Создаем копию предыдущего состояния, сохраняя все выбранные поля
        const updatedFields = { ...prev };

        // Удаляем все поля текущего типа из предыдущего состояния
        // (чтобы потом добавить только актуальные из crm_data)
        Object.keys(updatedFields).forEach((key) => {
          if (key.startsWith(`${currentSystemEntityType}:`)) {
            delete updatedFields[key];
          }
        });

        // Отбираем поля текущего типа из crm_fields
        const currentTypeFields = (crm_data.crm_fields || []).filter(
          (field: any) => field.crm_entity_type === currentSystemEntityType
        );

        // Добавляем актуальные поля текущего типа из crm_data
        currentTypeFields.forEach((field: any) => {
          const fieldId = String(field.crm_field_id);
          const fieldKey = getFieldKey(fieldId, currentSystemEntityType);
          updatedFields[fieldKey] = true;
        });

        return updatedFields;
      });
    }
  }, [activeExportType, crm_data]); // Зависимость только от activeExportType и crm_data

  // Обновляем локальное состояние при изменении crm_data
  useEffect(() => {
    if (crm_data && crm_data.crm_fields && initialUpdateDone.current) {
      // Используем реф для отслеживания предыдущего состояния crm_data,
      // чтобы избежать лишних обновлений
      const crm_fields_json = JSON.stringify(crm_data.crm_fields);

      // Сравниваем с предыдущим значением, если они одинаковы - не обновляем
      if (crm_fields_json === lastCrmFieldsRef.current) {
        return;
      }

      // Сохраняем текущее значение для следующего сравнения
      lastCrmFieldsRef.current = crm_fields_json;

      // Обновляем локальное состояние в соответствии с текущим типом
      // ВАЖНО: Сохраняем все выбранные поля всех типов, обновляем только текущий тип
      setLocalSelectedFields((prev) => {
        const currentSystemEntityType = getSystemEntityType(activeExportType);
        
        // Создаем копию предыдущего состояния, сохраняя все выбранные поля
        const updatedFields = { ...prev };

        // Удаляем все поля текущего типа из предыдущего состояния
        // (чтобы потом добавить только актуальные из crm_data)
        Object.keys(updatedFields).forEach((key) => {
          if (key.startsWith(`${currentSystemEntityType}:`)) {
            delete updatedFields[key];
          }
        });

        // Заполняем локальное состояние выбранными полями текущего типа сущности из crm_data
        (crm_data.crm_fields || []).forEach((field: any) => {
          const fieldKey = getFieldKey(
            String(field.crm_field_id),
            field.crm_entity_type
          );

          // Отмечаем как выбранные только поля текущего типа
          if (field.crm_entity_type === currentSystemEntityType) {
            updatedFields[fieldKey] = true;
          }
        });

        return updatedFields;
      });
    }
  }, [crm_data, activeExportType]); // Зависимость только от crm_data и activeExportType

  // Эффект для принудительного обновления выбранных полей при изменении crm_data
  useEffect(() => {
    // Принудительное обновление компонента при изменении crm_data или счетчика
    if (crm_data?.crm_fields && initialUpdateDone.current) {
      setSelectedFieldsUpdateCounter((prev) => prev + 1);
    }
  }, [crm_data?.crm_fields]); // Убираем selectedFieldsUpdateCounter из зависимостей

  // Эффект для инициализации crm_entity_type при первой загрузки данных
  useEffect(() => {
    // При первой загрузке сохраняем текущий тип экспорта
    if (!initialUpdateDone.current && onCrmFieldsUpdate && crm_data) {
      initialUpdateDone.current = true;

      // Если crm_fields не существует или пуст, нечего обновлять
      if (!crm_data.crm_fields || crm_data.crm_fields.length === 0) {
        return;
      }

      // Проверяем текущие типы и обновляем их, только если они отсутствуют
      const typesNeedUpdate = crm_data.crm_fields.some(
        (field: any) => !field.crm_entity_type
      );

      if (typesNeedUpdate) {
        // Глубокая копия текущих полей
        const updatedFields = JSON.parse(JSON.stringify(crm_data.crm_fields));

        // Обновляем тип сущности ТОЛЬКО для полей без типа, сохраняя существующие типы
        updatedFields.forEach((field: any) => {
          if (!field.crm_entity_type) {
            const systemEntityType = getSystemEntityType(activeExportType);
            field.crm_entity_type = systemEntityType;
          }
        });

        // Обновляем поля в родительском компоненте
        onCrmFieldsUpdate(updatedFields);
      }
    }
  }, [crm_data, activeExportType, onCrmFieldsUpdate]); // Добавляем все необходимые зависимости


  // Обработчик выбора поля
  const handleCustomFieldSelect = (field: CrmCustomField) => {
    if (!onCrmFieldsUpdate || !onCrmQuestionsUpdate) {
      return;
    }

    // Создаем пустые crm_data если их нет (для новых интеграций)
    const currentCrmData = crm_data || { crm_fields: [] };

    // Получаем системный тип сущности для текущего таба
    const systemEntityType = getSystemEntityType(activeExportType);

    // Важно! Получаем копию ВСЕХ полей из crm_data, не только текущего типа
    const allCurrentFields = JSON.parse(
      JSON.stringify(currentCrmData.crm_fields || [])
    );

    // Используем ID или id в зависимости от того, что доступно
    const fieldIdStr = String(field.ID || field.id);

    // Создаем ключ для поля с текущим типом
    const fieldKey = getFieldKey(fieldIdStr, systemEntityType);

    // Проверяем, выбрано ли уже поле в текущем типе данных
    const isAlreadySelected = isFieldSelected(field);

    // Создаем обновленную копию массива полей
    let updatedFields = [...allCurrentFields];

    // Находим индекс существующего поля с текущим типом, если оно есть
    const existingFieldIndex = updatedFields.findIndex(
      (crmField: any) =>
        String(crmField.crm_field_id) === fieldIdStr &&
        crmField.crm_entity_type === systemEntityType
    );

    // Немедленно обновляем локальное состояние для мгновенной реакции UI
    setLocalSelectedFields((prev) => {
      const newLocalSelectedFields = { ...prev };

      if (isAlreadySelected) {
        delete newLocalSelectedFields[fieldKey];
      } else {
        newLocalSelectedFields[fieldKey] = true;
      }

      return newLocalSelectedFields;
    });

    // Принудительный ререндеринг компонента для быстрого обновления UI
    setSelectedFieldsUpdateCounter(selectedFieldsUpdateCounter + 1);

    // ВАЖНО: Далее обрабатываем глобальные данные для сохранения выбора
    if (isAlreadySelected) {
      // Если поле уже выбрано, удаляем ТОЛЬКО это поле текущего типа, сохраняя все остальные
      if (existingFieldIndex !== -1) {
        // Удаляем поле с текущим типом
        updatedFields.splice(existingFieldIndex, 1);
      }
    } else {
      // Добавляем новое поле с типом сущности текущего таба
      const newField = {
        crm_entity_type: systemEntityType,
        crm_field_id: fieldIdStr,
        comment: field.name || field.value,
      };

      if (existingFieldIndex === -1) {
        // Если поля текущего типа еще нет, добавляем его
        updatedFields.push(newField);
      } else {
        // Если поле текущего типа уже существует, заменяем его на новое
        updatedFields[existingFieldIndex] = newField;
      }
    }

    // Обновляем поля в родительском компоненте
    onCrmFieldsUpdate(updatedFields);

    // ОБНОВЛЕНО: Теперь также обновляем crm_questions для нового API
    updateCrmQuestions(field, systemEntityType, !isAlreadySelected);
  };

  // Обработчик удаления поля из списка выбранных
  const handleRemoveField = (fieldId: string, entityType: string) => {
    if (!onCrmFieldsUpdate || !onCrmQuestionsUpdate) {
      return;
    }

    // Создаем пустые crm_data если их нет
    const currentCrmData = crm_data || { crm_fields: [] };

    // Получаем копию ВСЕХ полей из crm_data
    const allCurrentFields = JSON.parse(
      JSON.stringify(currentCrmData.crm_fields || [])
    );

    // Находим и удаляем поле
    const fieldIndex = allCurrentFields.findIndex(
      (field: any) =>
        String(field.crm_field_id) === fieldId &&
        field.crm_entity_type === entityType
    );

    if (fieldIndex === -1) {
      return;
    }

    // Удаляем поле из массива
    const updatedFields = [...allCurrentFields];
    updatedFields.splice(fieldIndex, 1);

    // Обновляем локальное состояние
    const fieldKey = getFieldKey(fieldId, entityType);
    setLocalSelectedFields((prev) => {
      const newLocalSelectedFields = { ...prev };
      delete newLocalSelectedFields[fieldKey];
      return newLocalSelectedFields;
    });

    // Принудительный ререндеринг
    setSelectedFieldsUpdateCounter((prev) => prev + 1);

    // Обновляем поля в родительском компоненте
    onCrmFieldsUpdate(updatedFields);

    // Обновляем crm_questions - удаляем вопрос
    let updatedQuestions = [...localCrmQuestions];
    updatedQuestions = updatedQuestions.filter(
      (q) => !(q.crm_id === fieldId && q.entity_type === entityType)
    );
    setLocalCrmQuestions(updatedQuestions);
    onCrmQuestionsUpdate(updatedQuestions);
  };

  // Новая функция для обновления crm_questions
  const updateCrmQuestions = (
    field: CrmCustomField,
    entityType: string,
    isAdding: boolean
  ) => {
    if (!onCrmQuestionsUpdate) return;

    // Используем ID или id в зависимости от того, что доступно
    const fieldIdStr = String(field.ID || field.id);
    let updatedQuestions = [...localCrmQuestions];

    if (isAdding) {
      // Добавляем новое поле в crm_questions
      const newQuestion: CrmQuestion = {
        entity_type: entityType,
        crm_id: fieldIdStr,
        name: field.name || field.value,
        options: field.options
          ? field.options.map((opt) => ({
              VALUE: opt.VALUE || opt.value || "",
              ID: opt.ID || opt.id || "",
            }))
          : [],
      };

      // Проверяем, нет ли уже такого поля
      const existingIndex = updatedQuestions.findIndex(
        (q) => q.crm_id === fieldIdStr && q.entity_type === entityType
      );

      if (existingIndex === -1) {
        updatedQuestions.push(newQuestion);
      } else {
        // Обновляем существующее поле
        updatedQuestions[existingIndex] = newQuestion;
      }
    } else {
      // Удаляем поле из crm_questions
      updatedQuestions = updatedQuestions.filter(
        (q) => !(q.crm_id === fieldIdStr && q.entity_type === entityType)
      );
    }

    // Обновляем локальное состояние
    setLocalCrmQuestions(updatedQuestions);

    // Вызываем callback для обновления в родительском компоненте
    onCrmQuestionsUpdate(updatedQuestions);
  };

  // Функция для определения, выбрано ли поле в crm_fields, используя также локальное состояние
  const isFieldSelected = (field: CrmCustomField) => {
    // Преобразуем ID поля в строку для сравнения, учитывая возможные варианты названия
    const fieldIdStr = String(field.ID || field.id);
    // Получаем системный тип сущности для текущего таба
    const currentSystemEntityType = getSystemEntityType(activeExportType);

    // Создаем уникальный ключ для проверки
    const fieldKey = getFieldKey(fieldIdStr, currentSystemEntityType);

    // Сначала проверяем локальное состояние для быстрой реакции UI
    if (localSelectedFields[fieldKey] !== undefined) {
      return localSelectedFields[fieldKey];
    }

    // Создаем безопасный объект crm_data если его нет
    const safeCrmData = crm_data || { crm_fields: [] };

    // Затем проверяем глобальное состояние из crm_data (с учетом типа)
    if (!safeCrmData.crm_fields || safeCrmData.crm_fields.length === 0) {
      return false;
    }

    // Проверяем наличие поля в массиве выбранных полей ТОЛЬКО текущего типа
    const isSelected = safeCrmData.crm_fields.some(
      (crmField: any) =>
        String(crmField.crm_field_id) === fieldIdStr &&
        crmField.crm_entity_type === currentSystemEntityType
    );

    // Если поле не найдено в crm_data, но есть в локальном состоянии,
    // значит оно было только что добавлено или удалено
    if (!isSelected && localSelectedFields[fieldKey] === true) {
      return true;
    }

    return isSelected;
  };

  // Эффект для загрузки полей при изменении типа выгрузки или типа интеграции
  useEffect(() => {
    // Если выбран таб системных полей, не загружаем поля CRM
    if (activeExportType === "system_fields") {
      setCrmCustomFields([]);
      return;
    }

    if (
      currentIntegrationType === "bitrix24" ||
      currentIntegrationType === "amocrm"
    ) {
      // Определяем правильный тип API для загрузки полей
      const exportConfig = exportTypes.find(
        (config) => config.exportType === activeExportType
      );

      if (exportConfig) {
        // Получаем правильное имя API в зависимости от типа интеграции
        let apiType =
          currentIntegrationType === "bitrix24"
            ? exportConfig.integrationSpecificNames.bitrix24
            : exportConfig.integrationSpecificNames.amocrm;

        // Проверяем и исправляем URL для Bitrix24
        if (currentIntegrationType === "bitrix24" && apiType === "leads") {
          apiType = "lead";
        }

        if (apiType) {
          // Проверяем, есть ли поля в кэше
          if (fieldsCache.current[apiType]) {
            setCrmCustomFields(fieldsCache.current[apiType]);
          } else {
            // Пытаемся загрузить поля с сервера (функция сама проверит integrationId)
            fetchCustomFields(apiType);
          }
        }
      }
    }
  }, [currentIntegrationType, integrationId, activeExportType]);

  // Отфильтрованные поля на основе поискового запроса
  const filteredCustomFields = crmCustomFields.filter((field) =>
    field.value && amoCRMFieldsSearchQuery
      ? field.value
          .toLowerCase()
          .includes(amoCRMFieldsSearchQuery.toLowerCase())
      : true
  );

  // Добавляем реф для отслеживания предыдущего значения crm_data
  const lastCrmFieldsRef = useRef<string>("");

  // Функция для получения названия поля по ID и типу сущности
  const getFieldName = (fieldId: string, entityType: string): string => {
    // Сначала пытаемся найти в crm_data.crm_fields (там может быть comment)
    const crmField = crm_data?.crm_fields?.find(
      (field: any) =>
        String(field.crm_field_id) === fieldId &&
        field.crm_entity_type === entityType
    );
    if (crmField?.comment) {
      return crmField.comment;
    }

    // Затем ищем в кэше полей и текущих загруженных полях
    // Нужно найти правильный тип API для поиска в кэше
    const exportConfig = exportTypes.find(
      (type) => type.systemName === entityType
    );
    if (exportConfig) {
      let apiType: string | undefined;
      if (currentIntegrationType === "bitrix24") {
        apiType = exportConfig.integrationSpecificNames?.bitrix24;
      } else if (currentIntegrationType === "amocrm") {
        apiType = exportConfig.integrationSpecificNames?.amocrm;
      }

      if (apiType) {
        // Исправляем для Bitrix24
        if (currentIntegrationType === "bitrix24" && apiType === "leads") {
          apiType = "lead";
        }

        // Проверяем текущие загруженные поля (если они для текущего типа)
        const currentSystemEntityType = getSystemEntityType(activeExportType);
        if (entityType === currentSystemEntityType) {
          const currentField = crmCustomFields.find(
            (f) => String(f.ID || f.id) === fieldId
          );
          if (currentField?.value || currentField?.name) {
            return currentField.value || currentField.name;
          }
        }

        // Проверяем кэш полей
        const cachedFields = fieldsCache.current[apiType] || [];
        const field = cachedFields.find(
          (f) => String(f.ID || f.id) === fieldId
        );
        if (field?.value || field?.name) {
          return field.value || field.name;
        }
      }
    }

    // Если ничего не найдено, возвращаем ID
    return fieldId;
  };

  // Функция для отображения списка выбранных полей
  const renderSelectedFields = () => {
    const selectedCrmFields = crm_data?.crm_fields || [];
    
    // Получаем выбранные системные поля
    const selectedSystemFields = systemFieldsConfig.filter(
      (field) => isFieldChecked(field.id)
    );

    const totalSelected = selectedCrmFields.length + selectedSystemFields.length;

    if (totalSelected === 0) {
      return (
        <span className="font-['Montserrat'] text-[12px] text-[#415170] leading-[100%] h-[28px] flex items-center ml-[6px]">
          Выбрано (0)
        </span>
      );
    }

    return (
      <div className="flex flex-wrap items-center gap-[6px]">
        {/* Отображаем системные поля */}
        {selectedSystemFields.map((field, index) => (
          <div
            key={`system-${field.id}-${index}`}
            className="px-[8px] h-[28px] bg-[#EFF6FF] rounded-[6px] flex items-center gap-[6px]"
          >
            <span className="font-['Montserrat'] text-[12px] font-medium text-[#0177FB] leading-[100%]">
              {field.label}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleCheckboxChange(field.id);
              }}
              className="flex items-center justify-center w-[16px] h-[16px] hover:bg-[#E0E0E0] rounded-[4px] transition-colors cursor-pointer"
              title="Удалить поле"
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
        ))}
        {/* Отображаем поля CRM */}
        {selectedCrmFields.map((field: any, index: number) => {
          const fieldName = getFieldName(
            String(field.crm_field_id),
            field.crm_entity_type
          );
          const fieldId = String(field.crm_field_id);
          const entityType = field.crm_entity_type;
          
          return (
            <div
              key={`${field.crm_field_id}-${field.crm_entity_type}-${index}`}
              className="px-[8px] h-[28px] bg-[#EFF6FF] rounded-[6px] flex items-center gap-[6px]"
            >
              <span className="font-['Montserrat'] text-[12px] font-medium text-[#0177FB] leading-[100%]">
                {fieldName}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemoveField(fieldId, entityType);
                }}
                className="flex items-center justify-center w-[16px] h-[16px] hover:bg-[#E0E0E0] rounded-[4px] transition-colors cursor-pointer"
                title="Удалить поле"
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

  // Вспомогательная функция для преобразования типа экспорта в системный тип
  const getSystemEntityType = (exportType: string): string => {
    // Если это системные поля, возвращаем специальный тип
    if (exportType === "system_fields") {
      return "SYSTEM";
    }

    // Находим конфигурацию для активного типа экспорта
    const exportConfig = exportTypes.find(
      (type) =>
        type.exportType === exportType ||
        type.integrationSpecificNames.amocrm === exportType ||
        type.integrationSpecificNames.bitrix24 === exportType
    );

    // Если конфигурация найдена, возвращаем её системное имя
    if (exportConfig) {
      return exportConfig.systemName;
    }

    // Проверяем типы экспорта для Bitrix24 и AmoCRM отдельно
    if (currentIntegrationType === "bitrix24") {
      // Для Bitrix24 маппинг:
      switch (exportType) {
        case "lead":
          return "LEAD";
        case "deal":
          return "DEAL";
        case "contact":
          return "CONTACT";
        case "company":
          return "COMPANY";
        default:
          return "LEAD"; // По умолчанию LEAD
      }
    } else if (currentIntegrationType === "amocrm") {
      // Для AmoCRM маппинг:
      switch (exportType) {
        case "leads":
          return "LEAD";
        case "contacts":
          return "CONTACT";
        case "companies":
          return "COMPANY";
        default:
          return "LEAD"; // По умолчанию LEAD
      }
    }

    // Если не удалось определить, возвращаем значение по умолчанию
    return "LEAD";
  };

  // Функция для загрузки полей из API
  const fetchCustomFields = async (exportType: string) => {
    if (!currentIntegrationType) {
      return;
    }

    if (!integrationId) {
      // Для интеграций без ID создаем пустой массив полей
      setCrmCustomFields([]);
      return;
    }

    setIsFetchingCustomFields(true);
    setCustomFieldsError(null);

    try {
      // ДЕМО-РЕЖИМ: Используем моковые данные вместо API запроса
      // Определяем правильный тип для API в зависимости от интеграции
      let apiType = exportType;

      // Проверяем и исправляем URL для Bitrix24, чтобы избежать некорректного "leads" вместо "lead"
      if (currentIntegrationType === "bitrix24" && apiType === "leads") {
        apiType = "lead";
      }

      // Получаем моковые данные для этой интеграции и типа
      const integrationFields = mockIntegrationFields[String(integrationId)];
      const data = integrationFields?.[apiType] || [];

      // Обрабатываем данные
      const processedFields = data.map((field: any) => ({
        id: field.ID || field.id, // Приоритет отдаем ID (с бэка), затем id
        name: field.name || field.id || field.ID,
        value: field.value || field.name || field.id || field.ID,
        options: field.options || [],
        // Сохраняем оригинальные поля для совместимости
        ID: field.ID,
      }));

      // Сохраняем поля в кэше
      fieldsCache.current[apiType] = processedFields;

      // Устанавливаем полученные поля
      setCrmCustomFields(processedFields);

      // НОВОЕ: Обновляем crm_questions с опциями для уже выбранных полей
      if (onCrmQuestionsUpdate && crm_data?.crm_fields) {
        const currentSystemEntityType = getSystemEntityType(activeExportType);
        const currentTypeFields = crm_data.crm_fields.filter(
          (field: any) => field.crm_entity_type === currentSystemEntityType
        );

        if (currentTypeFields.length > 0) {
          const updatedQuestions = localCrmQuestions.map((question) => {
            if (question.entity_type === currentSystemEntityType) {
              // Ищем поле в загруженных данных
              const loadedField = processedFields.find(
                (f: any) => String(f.ID || f.id) === question.crm_id
              );
              if (loadedField && loadedField.options) {
                return {
                  ...question,
                  options: loadedField.options.map((opt: any) => ({
                    VALUE: opt.VALUE || opt.value || "",
                    ID: opt.ID || opt.id || "",
                  })),
                };
              }
            }
            return question;
          });

          // Обновляем crm_questions с новыми опциями
          setLocalCrmQuestions(updatedQuestions);
          onCrmQuestionsUpdate(updatedQuestions);
        }
      }

      return processedFields;
    } catch (error) {
      logger.error("Ошибка при загрузке полей CRM:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Неизвестная ошибка";
      setCustomFieldsError(errorMessage);
      return null;
    } finally {
      setIsFetchingCustomFields(false);
    }
  };

  // Эффект для проверки и коррекции активного типа при инициализации
  useEffect(() => {
    // Если выбран таб системных полей, не проверяем валидность
    if (internalActiveExportType === "system_fields") {
      return;
    }

    // Проверяем, что выбранный тип входит в список доступных для этой интеграции
    if (availableExportTypes.length > 0 && internalActiveExportType) {
      const isValidType = availableExportTypes.some(
        (type) => type.exportType === internalActiveExportType
      );

      if (!isValidType) {
        // Устанавливаем тип по умолчанию
        setInternalActiveExportType(
          getDefaultExportType(currentIntegrationType)
        );
      }
    }
  }, [availableExportTypes, internalActiveExportType, currentIntegrationType]);

  return (
    <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
      <div className="flex justify-between items-center">
        <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
          Выгрузка полей из {currentIntegrationType}
        </h3>
      </div>

      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>


      {/* Раздел пользовательских полей из CRM */}
      {(currentIntegrationType === "bitrix24" ||
        currentIntegrationType === "amocrm") && (
        <>
          {customFieldsError ? (
            <div className="flex justify-center items-center p-4 bg-red-50 rounded-md mb-[15px]">
              <span className="text-red-500 text-sm">{customFieldsError}</span>
              <button
                className="ml-4 px-3 py-1 bg-red-100 rounded-md text-red-600 text-xs hover:bg-red-200"
                onClick={() => fetchCustomFields(activeExportType)}
              >
                Повторить
              </button>
            </div>
          ) : isFetchingCustomFields ? (
            <div className="flex justify-center items-center p-4 mb-[15px]">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#0177FB]"></div>
              <span className="ml-2 text-sm text-[#415170]">
                Загрузка полей...
              </span>
            </div>
          ) : (
            /* Дропдаун для выбора пользовательских полей */
            <div className="border border-[#EFF6FF] rounded-[8px] mb-[15px]">
              {/* Заголовок дропдауна */}
              <div
                className="w-full bg-[transparent] rounded-t-[8px] px-[4px] py-[4px] flex justify-between items-center cursor-pointer"
                onClick={() =>
                  setIsCustomFieldsDropdownOpen(!isCustomFieldsDropdownOpen)
                }
              >
                {renderSelectedFields()}
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 22 22"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className={`transform ${
                    isCustomFieldsDropdownOpen ? "-rotate-90" : "rotate-90"
                  }`}
                  style={{
                    filter:
                      "invert(29%) sepia(91%) saturate(1954%) hue-rotate(202deg) brightness(95%) contrast(98%)",
                  }}
                >
                  <path
                    d="M8.25 5.5L13.75 11L8.25 16.5"
                    stroke="#0177FB"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              {/* Раскрытый контент дропдауна */}
              {isCustomFieldsDropdownOpen && (
                <div className="bg-white relative z-20">
                  {/* Табы для типов выгрузки */}
                  {(currentIntegrationType === "bitrix24" ||
                    currentIntegrationType === "amocrm") && (
                    <div className="my-[10px] mx-[15px] w-[fit-content]">
                      <TabSelector
                        tabs={exportTypeTabs}
                        activeTab={activeExportType}
                        onChange={handleExportTypeChange}
                      />
                    </div>
                  )}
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
                        value={amoCRMFieldsSearchQuery}
                        onChange={(e) =>
                          setAmoCRMFieldsSearchQuery(e.target.value)
                        }
                      />
                    </div>
                  </div>

                  {/* Разделитель */}
                  <div className="h-[1px] bg-[#EFF6FF] mx-0 my-[10px]"></div>

                  {/* Скроллируемый список чекбоксов */}
                  <div
                    className="max-h-[300px] overflow-y-auto pr-[4px] pb-[10px] custom-scrollbar"
                    style={{
                      scrollbarWidth: "thin",
                      scrollbarColor: "#0177FB #EFF6FF",
                    }}
                  >
                    {(() => {
                      // Если выбран таб системных полей, показываем системные поля
                      if (activeExportType === "system_fields") {
                        const filteredSystemFields = systemFieldsConfig.filter(
                          (field) =>
                            !amoCRMFieldsSearchQuery ||
                            field.label
                              .toLowerCase()
                              .includes(amoCRMFieldsSearchQuery.toLowerCase())
                        );

                        return filteredSystemFields.length > 0 ? (
                          filteredSystemFields.map((field) => {
                            const fieldIsSelected = isFieldChecked(field.id);
                            return (
                              <div
                                key={field.id}
                                className="flex items-center py-[2px] cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCheckboxChange(field.id);
                                }}
                              >
                                <div className="w-[24px] h-[24px] flex items-center justify-center ml-[10px]">
                                  <div className="w-[14px] h-[14px] border border-[#0177FB] rounded-[4px] flex items-center justify-center">
                                    {fieldIsSelected && (
                                      <img
                                        src={checkIcon}
                                        alt="Выбрано"
                                        className="w-[6px] h-[5px]"
                                      />
                                    )}
                                  </div>
                                </div>
                                <div
                                  className={`flex items-center ml-[2px] px-[6px] h-[24px] w-full ${
                                    fieldIsSelected
                                      ? "bg-[#0177FB] rounded-[8px]"
                                      : "bg-transparent hover:bg-[#EFF6FF] hover:rounded-[8px]"
                                  }`}
                                >
                                  <span
                                    className={`text-[12px] leading-[100%] ${
                                      fieldIsSelected
                                        ? "font-bold text-[#FFFFFF]"
                                        : "font-semibold text-[#415170]"
                                    }`}
                                  >
                                    {field.label}
                                  </span>
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="text-center py-4 text-gray-500">
                            Нет полей для отображения
                          </div>
                        );
                      }

                      // Иначе показываем поля CRM
                      return filteredCustomFields.length > 0 ? (
                        filteredCustomFields.map((field) => {
                          // Вычисляем выбрано ли поле заранее, чтобы рендер был более стабильным
                          const fieldIsSelected = isFieldSelected(field);
                          return (
                            <div
                              key={field.id}
                              className="flex items-center py-[2px] cursor-pointer"
                              onClick={(e) => {
                                // Предотвращаем всплытие события, чтобы избежать конфликтов
                                e.stopPropagation();
                                // Вызываем обработчик выбора поля
                                handleCustomFieldSelect(field);
                              }}
                            >
                              <div className="w-[24px] h-[24px] flex items-center justify-center ml-[10px]">
                                <div className="w-[14px] h-[14px] border border-[#0177FB] rounded-[4px] flex items-center justify-center">
                                  {fieldIsSelected && (
                                    <img
                                      src={checkIcon}
                                      alt="Выбрано"
                                      className="w-[6px] h-[5px]"
                                    />
                                  )}
                                </div>
                              </div>
                              <div
                                className={`flex items-center ml-[2px] px-[6px] h-[24px] w-full ${
                                  fieldIsSelected
                                    ? "bg-[#0177FB] rounded-[8px]"
                                    : "bg-transparent hover:bg-[#EFF6FF] hover:rounded-[8px]"
                                }`}
                              >
                                <span
                                  className={`text-[12px] leading-[100%] ${
                                    fieldIsSelected
                                      ? "font-bold text-[#FFFFFF]"
                                      : "font-semibold text-[#415170]"
                                  }`}
                                >
                                  {field.value}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="text-center py-4 text-gray-500">
                          {(() => {
                            if (!integrationId) {
                              return "Поля будут доступны после сохранения интеграции";
                            } else if (customFieldsError) {
                              return "Ошибка загрузки полей";
                            } else if (isFetchingCustomFields) {
                              return "Загрузка полей...";
                            } else {
                              return "Нет полей для отображения";
                            }
                          })()}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ExportFieldsSection;