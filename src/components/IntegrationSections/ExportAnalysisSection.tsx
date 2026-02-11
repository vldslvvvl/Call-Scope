import React, { useState, useRef, useEffect, useImperativeHandle, forwardRef } from "react";
import Switch from "../ui/Switch";
import searchIcon from "../../assets/icons/header/search.svg";
import { logger } from "../../utils/logger";
import { fetchModeQuestions } from "../CallTable/services/tableDataService";
import { fetchReportById } from "../../services/demo/reportsService";

// Интерфейс для колонки (mode_question)
interface ModeQuestion {
  id: number;
  report_id: number;
  short_name: string;
  question_text: string;
  answer_type?: string;
  answer_format?: string | null;
  column_index: number;
  calc_type?: string | null;
  context?: string | null;
}

interface ExportAnalysisSectionProps {
  reportId?: number;
  writeNote?: boolean;
  setWriteNote?: (value: boolean) => void;
  noteTemplate?: string | null;
  onNoteTemplateChange?: (template: string) => void;
}

export interface ExportAnalysisSectionRef {
  getBackendTemplate: () => string;
}

const ExportAnalysisSection = forwardRef<ExportAnalysisSectionRef, ExportAnalysisSectionProps>(({
  reportId,
  writeNote = false,
  setWriteNote,
  noteTemplate,
  onNoteTemplateChange,
}, ref) => {
  const [isEnabled, setIsEnabled] = useState(writeNote);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [templateText, setTemplateText] = useState<string>("");
  const [availableColumns, setAvailableColumns] = useState<ModeQuestion[]>([]);
  const [isLoadingColumns, setIsLoadingColumns] = useState<boolean>(false);
  const [showAutocomplete, setShowAutocomplete] = useState<boolean>(false);
  const [cursorPosition, setCursorPosition] = useState<number>(0);
  const [autocompleteFilter, setAutocompleteFilter] = useState<string>("");
  const [selectedAutocompleteIndex, setSelectedAutocompleteIndex] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [hasInvalidColumns, setHasInvalidColumns] = useState<boolean>(false);
  
  const popoverRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const autocompleteItemRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Закрытие pop-over при клике вне его области
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        popoverRef.current &&
        buttonRef.current &&
        !popoverRef.current.contains(event.target as Node) &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsPopoverOpen(false);
      }
    };

    if (isPopoverOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isPopoverOpen]);

  // Синхронизируем внутреннее состояние с пропсом
  useEffect(() => {
    setIsEnabled(writeNote);
  }, [writeNote]);

  const handleToggle = () => {
    const newValue = !isEnabled;
    setIsEnabled(newValue);
    if (setWriteNote && typeof setWriteNote === "function") {
      setWriteNote(newValue);
    }
  };

  const handleConfigureClick = () => {
    setIsPopoverOpen(!isPopoverOpen);
  };

  // Функция для загрузки колонок отчета
  const fetchReportColumns = async (reportIdParam: number) => {
    setIsLoadingColumns(true);
    try {
      // ДЕМО-РЕЖИМ: Используем моковые данные вместо API запроса
      const columns = await fetchModeQuestions(reportIdParam, true);
      setAvailableColumns(columns);
    } catch (error) {
      logger.error("[ExportAnalysisSection] Ошибка при загрузке колонок:", error);
    } finally {
      setIsLoadingColumns(false);
    }
  };

  // Функция для формирования дефолтного текста из уже загруженных колонок
  const loadDefaultTemplate = () => {
    // Используем уже загруженные колонки из availableColumns
    // Фильтруем только колонки с calc_type === "ai"
    const filteredAiColumns = availableColumns.filter(column => column.calc_type === "ai");

    if (filteredAiColumns.length === 0) {
      logger.warn("[ExportAnalysisSection] Нет AI колонок для формирования дефолтного шаблона");
      return;
    }

    // Формируем дефолтный текст: "short_name: [short_name]" на каждой новой строке
    const defaultText = filteredAiColumns
      .map(column => `${column.short_name}: [${column.short_name}]`)
      .join('\n');

    setTemplateText(defaultText);
  };

  // Функция преобразования шаблона из формата бэкенда {{id}} в формат интерфейса [short_name]
  const convertBackendToFrontend = (backendTemplate: string): string => {
    if (!backendTemplate || !availableColumns.length) {
      return backendTemplate || "";
    }

    // Создаем маппинг id -> short_name
    const idToShortName = new Map<number, string>();
    availableColumns.forEach(column => {
      idToShortName.set(column.id, column.short_name);
    });

    let hasInvalid = false;

    // Заменяем {{id}} на [short_name] или [Колонка не найдена или удалена]
    const result = backendTemplate.replace(/\{\{(\d+)\}\}/g, (_match, idStr) => {
      const id = parseInt(idStr, 10);
      const shortName = idToShortName.get(id);
      if (shortName) {
        return `[${shortName}]`;
      } else {
        hasInvalid = true;
        return `[Колонка не найдена или удалена]`;
      }
    });

    setHasInvalidColumns(hasInvalid);
    return result;
  };

  // Функция преобразования шаблона из формата интерфейса [short_name] в формат бэкенда {{id}}
  const convertFrontendToBackend = (frontendTemplate: string): string => {
    if (!frontendTemplate || !availableColumns.length) {
      return frontendTemplate || "";
    }

    // Создаем маппинг short_name -> id
    const shortNameToId = new Map<string, number>();
    availableColumns.forEach(column => {
      shortNameToId.set(column.short_name, column.id);
    });

    // Заменяем [short_name] на {{id}}, пропускаем несуществующие колонки
    return frontendTemplate.replace(/\[([^\]]+)\]/g, (_match, shortName) => {
      // Пропускаем специальный текст для несуществующих колонок
      if (shortName === "Колонка не найдена или удалена") {
        return ""; // Удаляем несуществующие колонки при сохранении
      }
      const id = shortNameToId.get(shortName);
      return id !== undefined ? `{{${id}}}` : "";
    });
  };

  // Функция для получения шаблона в формате бэкенда (для использования извне)
  const getBackendTemplate = (): string => {
    return convertFrontendToBackend(templateText);
  };

  // Предоставляем методы через ref
  useImperativeHandle(ref, () => ({
    getBackendTemplate,
  }));

  // Функция загрузки шаблона из настроек отчета
  const loadTemplateFromReport = async () => {
    if (!reportId) {
      logger.error("[ExportAnalysisSection] reportId отсутствует");
      return;
    }

    try {
      // ДЕМО-РЕЖИМ: Используем демо-сервис вместо API запроса
      const data = await fetchReportById(String(reportId));
      const parsedSettings = data.settings ? JSON.parse(data.settings) : {};
      const noteTemplate = parsedSettings.note_template || "";

      // Преобразуем из формата бэкенда в формат интерфейса
      const frontendTemplate = convertBackendToFrontend(noteTemplate);
      setTemplateText(frontendTemplate);

    } catch (error) {
      logger.error("[ExportAnalysisSection] Ошибка при загрузке шаблона:", error);
    }
  };

  // Функция сохранения шаблона локально (без отправки на бэкенд)
  const saveTemplateToReport = () => {
    // Просто закрываем модальное окно - сохранение на бэкенд будет при нажатии "Сохранить отчет"
    setIsPopoverOpen(false);
  };

  // Загрузка колонок при открытии pop-over
  useEffect(() => {
    if (isPopoverOpen && reportId) {
      fetchReportColumns(reportId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPopoverOpen, reportId]);

  // Синхронизация templateText с пропом noteTemplate
  useEffect(() => {
    if (availableColumns.length > 0 && noteTemplate !== null && noteTemplate !== undefined) {
      // Конвертируем из формата бэкенда {{id}} в формат фронтенда [short_name]
      const frontendTemplate = convertBackendToFrontend(noteTemplate);
      setTemplateText(frontendTemplate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableColumns.length, noteTemplate]);

  // Загрузка шаблона после загрузки колонок (только если noteTemplate НЕ передан как проп)
  useEffect(() => {
    if (isPopoverOpen && reportId && availableColumns.length > 0 && noteTemplate === null) {
      loadTemplateFromReport();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPopoverOpen, reportId, availableColumns.length, noteTemplate]);

  // Проверка наличия несуществующих колонок в тексте
  const checkInvalidColumns = (text: string) => {
    if (!text || !availableColumns.length) {
      setHasInvalidColumns(false);
      return;
    }

    // Создаем маппинг short_name -> id
    const shortNameToId = new Map<string, number>();
    availableColumns.forEach(column => {
      shortNameToId.set(column.short_name, column.id);
    });

    // Проверяем все [short_name] в тексте
    const matches = text.match(/\[([^\]]+)\]/g);
    if (matches) {
      const hasInvalid = matches.some(match => {
        const shortName = match.slice(1, -1); // Убираем [ и ]
        // Проверяем, что это не специальный текст и колонка существует
        if (shortName === "Колонка не найдена или удалена") {
          return true;
        }
        return !shortNameToId.has(shortName);
      });
      setHasInvalidColumns(hasInvalid);
    } else {
      setHasInvalidColumns(false);
    }
  };

  // Обработчик изменения текста с автокомплитом
  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    const cursorPos = e.target.selectionStart;

    setTemplateText(newValue);
    setCursorPosition(cursorPos);

    // Уведомляем родителя об изменении шаблона (в формате бэкенда)
    if (onNoteTemplateChange) {
      onNoteTemplateChange(convertFrontendToBackend(newValue));
    }

    // Проверяем наличие несуществующих колонок
    checkInvalidColumns(newValue);

    // Проверяем, нужно ли показать автокомплит
    const textBeforeCursor = newValue.substring(0, cursorPos);
    const lastOpenBracket = textBeforeCursor.lastIndexOf('[');
    const lastCloseBracket = textBeforeCursor.lastIndexOf(']');

    if (lastOpenBracket > lastCloseBracket && lastOpenBracket !== -1) {
      // Есть открытая скобка без закрытия - показываем автокомплит
      const filterText = textBeforeCursor.substring(lastOpenBracket + 1);
      setAutocompleteFilter(filterText);
      setShowAutocomplete(true);
      setSelectedAutocompleteIndex(0);
    } else {
      setShowAutocomplete(false);
      setAutocompleteFilter("");
      setSelectedAutocompleteIndex(0);
    }
  };

  // Функция фильтрации колонок для автокомплита
  const getFilteredColumns = () => {
    if (!autocompleteFilter) {
      return availableColumns;
    }
    
    const filterLower = autocompleteFilter.toLowerCase();
    return availableColumns.filter(column => 
      column.short_name.toLowerCase().includes(filterLower)
    );
  };

  // Функция фильтрации колонок для списка справа (по поисковому запросу)
  const getFilteredColumnsForList = () => {
    if (!searchQuery.trim()) {
      return availableColumns;
    }
    
    const queryLower = searchQuery.toLowerCase().trim();
    return availableColumns.filter(column => 
      column.short_name.toLowerCase().includes(queryLower) ||
      (column.question_text && column.question_text.toLowerCase().includes(queryLower))
    );
  };

  // Функция вставки колонки из автокомплита
  const insertColumnFromAutocomplete = (columnName: string) => {
    if (!textareaRef.current) return;

    const textarea = textareaRef.current;
    const cursorPos = cursorPosition;
    const textBeforeCursor = templateText.substring(0, cursorPos);
    const textAfterCursor = templateText.substring(cursorPos);
    
    // Находим последнюю открывающую скобку
    const lastOpenBracket = textBeforeCursor.lastIndexOf('[');
    
    if (lastOpenBracket !== -1) {
      // Заменяем текст от [ до курсора на [columnName]
      const newText =
        templateText.substring(0, lastOpenBracket) +
        `[${columnName}]` +
        textAfterCursor;

      setTemplateText(newText);
      // Уведомляем родителя об изменении шаблона
      if (onNoteTemplateChange) {
        onNoteTemplateChange(convertFrontendToBackend(newText));
      }
      setShowAutocomplete(false);
      setAutocompleteFilter("");
      setSelectedAutocompleteIndex(0);

      // Устанавливаем курсор после вставленного текста
      setTimeout(() => {
        const newCursorPos = lastOpenBracket + columnName.length + 2;
        textarea.focus();
        textarea.setSelectionRange(newCursorPos, newCursorPos);
      }, 0);
    }
  };

  // Функция вставки колонки из списка справа
  const insertColumnFromList = (columnName: string) => {
    if (!textareaRef.current) return;

    const textarea = textareaRef.current;
    const cursorPos = textarea.selectionStart || templateText.length;
    
    const textBefore = templateText.substring(0, cursorPos);
    const textAfter = templateText.substring(cursorPos);
    const newText = textBefore + `[${columnName}]` + textAfter;

    setTemplateText(newText);
    // Уведомляем родителя об изменении шаблона
    if (onNoteTemplateChange) {
      onNoteTemplateChange(convertFrontendToBackend(newText));
    }

    // Устанавливаем курсор после вставленного текста
    setTimeout(() => {
      const newCursorPos = cursorPos + columnName.length + 2;
      textarea.focus();
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  // Обработчик клавиш для автокомплита
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showAutocomplete) return;

    const filteredColumns = getFilteredColumns();
    if (filteredColumns.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedAutocompleteIndex(prev => 
          prev < filteredColumns.length - 1 ? prev + 1 : 0
        );
        break;
      
      case 'ArrowUp':
        e.preventDefault();
        setSelectedAutocompleteIndex(prev => 
          prev > 0 ? prev - 1 : filteredColumns.length - 1
        );
        break;
      
      case 'Enter':
      case 'Tab':
        e.preventDefault();
        if (filteredColumns[selectedAutocompleteIndex]) {
          insertColumnFromAutocomplete(filteredColumns[selectedAutocompleteIndex].short_name);
        }
        break;
      
      case 'Escape':
        e.preventDefault();
        setShowAutocomplete(false);
        setAutocompleteFilter("");
        setSelectedAutocompleteIndex(0);
        break;
    }
  };

  // Закрытие автокомплита при клике вне его
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        textareaRef.current &&
        !textareaRef.current.contains(event.target as Node) &&
        !(event.target as HTMLElement).closest('.autocomplete-dropdown')
      ) {
        setShowAutocomplete(false);
      }
    };

    if (showAutocomplete) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showAutocomplete]);

  // Автоскроллинг к выбранному элементу в автокомплите
  useEffect(() => {
    if (showAutocomplete && selectedAutocompleteIndex >= 0) {
      const selectedElement = autocompleteItemRefs.current[selectedAutocompleteIndex];
      if (selectedElement) {
        selectedElement.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }
    }
  }, [selectedAutocompleteIndex, showAutocomplete]);

  return (
    <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
      <div className="flex justify-between items-center">
        <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
          Выгрузка анализа
        </h3>
      </div>

      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>

      {/* Секция с переключателем и кнопкой "Настроить" */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-[10px]">
          <span className="font-['Montserrat'] font-medium text-[14px] text-[#415170] leading-[100%]">
            Выгружать анализ примечанием в CRM
          </span>
          <Switch isOn={isEnabled} onToggle={handleToggle} showBorders={false} />
        </div>

        {/* Кнопка "Настроить" */}
        <div className="relative">
          <button
            ref={buttonRef}
            onClick={handleConfigureClick}
            className="px-[12px] py-[6px] bg-[#EFF6FF] text-[#415170] font-['Montserrat'] font-medium text-[12px] leading-[100%] rounded-[6px] hover:bg-[#D9E7FF] transition-colors"
          >
            Настроить
          </button>

          {/* Pop-over окно */}
          {isPopoverOpen && (
            <div
              ref={popoverRef}
              className="absolute right-0 top-full mt-[8px] bg-white border border-[#EBEDF1] rounded-[8px] shadow-lg z-[9999] w-[700px] p-[10px]"
            >
              
              {/* Две секции: инпут слева и список справа */}
              <div className="flex gap-[16px]">
                {/* Левая секция - инпут */}
                <div className="flex-1 bg-[#F6F6F6] rounded-[8px]">
                <div className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] p-[10px] border-b border-[#EBEDF1]">
              Примечание в CRM
              </div>
                  <div className="relative">
                    <textarea
                      ref={textareaRef}
                      value={templateText}
                      onChange={handleTextChange}
                      onKeyDown={handleKeyDown}
                      placeholder="Основные данные:&#10;Время звонка: [Время звонка]"
                      rows={12}
                      className={`w-full px-[12px] py-[10px] bg-[transparent] text-[#415170] placeholder-[#BCBCBC] font-['Montserrat'] text-[12px] leading-[140%] focus:outline-none focus:border-[#0177FB] transition-colors resize-none ${
                        hasInvalidColumns ? 'border border-[#FF4B55]' : ''
                      }`}
                    />
                    
                    {/* Предупреждение о несуществующих колонках */}
                    {hasInvalidColumns && (
                      <div className="mt-[8px] px-[12px] py-[8px] bg-[#FFF0F0] border border-[#FF4B55] rounded-[6px]">
                        <p className="text-[11px] font-['Montserrat'] text-[#FF4B55]">
                          В шаблоне обнаружены несуществующие колонки. Они будут удалены при сохранении.
                        </p>
                      </div>
                    )}
                    
                    {/* Автокомплит дропдаун */}
                    {showAutocomplete && (() => {
                      const filteredColumns = getFilteredColumns();
                      autocompleteItemRefs.current = [];
                      
                      return filteredColumns.length > 0 ? (
                        <div 
                          className="autocomplete-dropdown absolute z-[9999] bg-white rounded-[8px] shadow-lg border border-[#0177FB] max-h-[200px] overflow-y-auto w-full mt-[4px] custom-scrollbar"
                          style={{
                            top: '100%',
                            left: 0,
                          }}
                        >
                          {filteredColumns.map((column, index) => (
                            <div
                              key={column.id}
                              ref={(el) => {
                                if (el) autocompleteItemRefs.current[index] = el;
                              }}
                              onClick={() => insertColumnFromAutocomplete(column.short_name)}
                              onMouseEnter={() => setSelectedAutocompleteIndex(index)}
                              className={`px-[12px] py-[8px] cursor-pointer transition-colors ${
                                index === selectedAutocompleteIndex 
                                  ? 'bg-[#EFF6FF] text-[#0177FB]' 
                                  : 'hover:bg-[#F6F6F6] text-[#415170]'
                              }`}
                            >
                              <span className="text-[12px] font-['Montserrat'] font-medium">
                                {column.short_name}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        autocompleteFilter.length > 0 ? (
                          <div 
                            className="autocomplete-dropdown absolute z-[9999] bg-white rounded-[8px] shadow-lg border border-[#EBEDF1] w-full mt-[4px] px-[12px] py-[8px]"
                            style={{
                              top: '100%',
                              left: 0,
                            }}
                          >
                            <p className="text-[11px] font-['Montserrat'] text-[#67758F] text-center">
                              Колонка "{autocompleteFilter}" не найдена
                            </p>
                          </div>
                        ) : null
                      );
                    })()}
                  </div>
                </div>

                {/* Правая секция - список колонок */}
                <div className="w-[240px] bg-[#F6F6F6] rounded-[8px]">
                  <div className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] p-[10px] border-b border-[#EBEDF1]">
                    Параметры
                  </div>
                  
                  {/* Секция поиска */}
                  <div className="p-[10px] border-b border-[#EBEDF1]">
                    <div className="relative">
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Поиск колонок"
                        className="w-full px-[10px] py-[8px] pl-[32px] rounded-[6px] bg-white border border-[#EBEDF1] text-[#415170] placeholder-[#BCBCBC] font-['Montserrat'] text-[12px] focus:outline-none focus:border-[#0177FB] transition-colors"
                      />
                      <img
                        src={searchIcon}
                        alt="Поиск"
                        className="absolute left-[10px] top-[50%] transform -translate-y-1/2 w-[14px] h-[14px] pointer-events-none"
                      />
                    </div>
                  </div>

                  {/* Разделитель */}
                  <div className="h-[1px] bg-[#EBEDF1]"></div>

                  {/* Список колонок */}
                  <div className="bg-[transparent] p-[10px] max-h-[300px] overflow-y-auto custom-scrollbar">
                    {isLoadingColumns ? (
                      <div className="text-center py-[20px]">
                        <p className="text-[12px] text-[#67758F] font-['Montserrat']">
                          Загрузка колонок...
                        </p>
                      </div>
                    ) : (() => {
                      const filteredColumns = getFilteredColumnsForList();
                      return filteredColumns.length > 0 ? (
                        <div className="space-y-[4px]">
                          {filteredColumns.map((column) => (
                            <button
                              key={column.id}
                              onClick={() => insertColumnFromList(column.short_name)}
                              className="w-full px-[8px] py-[6px] rounded-[4px] bg-white border border-[#EFF6FF] text-[#415170] hover:bg-[#EFF6FF] hover:text-[#0177FB] hover:border-[#0177FB] transition-colors text-left"
                              title={column.question_text || column.short_name}
                            >
                              <span className="text-[11px] font-['Montserrat'] font-medium block truncate">
                                {column.short_name}
                              </span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-[20px]">
                          <p className="text-[12px] text-[#67758F] font-['Montserrat']">
                            {searchQuery.trim() ? "Ничего не найдено" : "Нет доступных колонок"}
                          </p>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Футер с кнопками */}
              <div className="mt-[10px] pt-[10px] border-t border-[#EBEDF1] flex items-center justify-between">
                {/* Кнопка "Вернуть по умолчанию" */}
                <button
                  onClick={loadDefaultTemplate}
                  disabled={isLoadingColumns || availableColumns.length === 0}
                  className="p-[10px] bg-[#EFF6FF] text-[#0177FB] font-['Montserrat'] font-medium text-[12px] leading-[100%] rounded-[8px] hover:bg-[#D9E7FF] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Вернуть по умолчанию
                </button>

                {/* Кнопка "Сохранить" */}
                <button
                  onClick={saveTemplateToReport}
                  disabled={isLoadingColumns}
                  className="p-[10px] bg-[#0177FB] text-white font-['Montserrat'] font-medium text-[12px] leading-[100%] rounded-[8px] hover:bg-[#0159C7] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Сохранить
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

ExportAnalysisSection.displayName = 'ExportAnalysisSection';

export default ExportAnalysisSection;

