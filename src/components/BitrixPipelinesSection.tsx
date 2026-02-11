import React, { useState, useEffect } from 'react';
import { getFromApi } from '../services/apiClient';
import { logger } from '../utils/logger';
import arrowIcon from '../assets/icons/arrow.svg';
import checkIcon from '../assets/icons/check.svg';
import closeIcon from '../assets/icons/close.svg';

// Типы данных
interface PipelineData {
  id: number;
  name: string;
  checked: boolean;
}

interface StageData {
  id: number;
  name: string;
  checked: boolean;
}

interface StagesState {
  [key: number]: StageData[];
}

interface FilterModes {
  [key: number]: 'include' | 'exclude';
}

// Компонент для отображения этапа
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
      <div className={`w-[16px] h-[16px] mr-[10px] rounded flex items-center justify-center ${
        checked ? 'bg-[#0177FB]' : 'border border-[#EBEDF1]'
      }`}>
        {checked && (
          <img 
            src={checkIcon} 
            alt="Выбрано" 
            className="w-[12px] h-[12px]"
            style={{ filter: 'invert(100%)' }}
          />
        )}
      </div>
      <span className="font-['Montserrat'] font-medium text-[12px] text-[#415170] leading-[100%]">
        {name}
      </span>
    </div>
  );
};

// Компонент для отображения воронки с выбором режима фильтрации и этапов
const PipelineDropdown: React.FC<{
  pipelineId: number;
  pipelineName: string;
  stages: StageData[];
  filterMode: 'include' | 'exclude';
  onFilterModeChange: (mode: 'include' | 'exclude') => void;
  onStageChange: (stageId: number) => void;
}> = ({ pipelineName, stages, filterMode, onFilterModeChange, onStageChange }) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  
  return (
    <div className="mt-[15px]">
      <div 
        className={`flex items-center justify-between w-full h-[38px] rounded-[6px] cursor-pointer px-[10px] border ${
          filterMode === 'exclude' ? 'border-[#FF4C00]' : 'border-[#EBEDF1]'
        }`}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center">
          <div className="flex items-center justify-center w-[18px] h-[18px] mr-[10px]">
            <img 
              src={filterMode === 'include' ? checkIcon : closeIcon} 
              alt={filterMode === 'include' ? "Включает" : "Исключает"} 
              className="w-[16px] h-[16px]"
              style={{ 
                filter: filterMode === 'include' 
                  ? 'invert(22%) sepia(99%) saturate(1659%) hue-rotate(97deg) brightness(93%) contrast(103%)' 
                  : 'invert(37%) sepia(75%) saturate(1906%) hue-rotate(348deg) brightness(100%) contrast(107%)'
              }}
            />
          </div>
          <span className="font-['Montserrat'] font-medium text-[12px] text-[#415170] leading-[100%]">
            {pipelineName}
          </span>
        </div>
        <div className="flex items-center">
          <div className="flex items-center justify-center w-[18px] h-[18px]">
            <img 
              src={arrowIcon} 
              alt="Развернуть" 
              className={`w-[18px] h-[18px] transition-transform ${isExpanded ? 'rotate-90' : '-rotate-90'}`}
              style={{ filter: 'invert(29%) sepia(15%) saturate(780%) hue-rotate(179deg) brightness(91%) contrast(88%)' }}
            />
          </div>
        </div>
      </div>
      
      {isExpanded && (
        <div className="mt-[10px] pl-[10px]">
          <div className="flex items-center mb-[10px]">

            <button 
              className={`flex items-center justify-center py-[5px] px-[10px] rounded-[4px] mr-[5px] ${
                filterMode === 'include' ? 'bg-[#0177FB] text-white' : 'bg-[#F9F9F9] text-[#415170]'
              }`}
              onClick={(e) => {
                e.stopPropagation();
                onFilterModeChange('include');
              }}
            >
              <span className="font-['Montserrat'] font-medium text-[10px] leading-[100%]">
                Включать
              </span>
            </button>
            <button 
              className={`flex items-center justify-center py-[5px] px-[10px] rounded-[4px] ${
                filterMode === 'exclude' ? 'bg-[#FF4C00] text-white' : 'bg-[#F9F9F9] text-[#415170]'
              }`}
              onClick={(e) => {
                e.stopPropagation();
                onFilterModeChange('exclude');
              }}
            >
              <span className="font-['Montserrat'] font-medium text-[10px] leading-[100%]">
                Исключать
              </span>
            </button>
          </div>
          
          <div className="flex flex-col max-h-[200px] overflow-y-auto">
            {stages.map(stage => (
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

// Компонент для выбора воронки
const PipelineItem: React.FC<{
  name: string;
  checked: boolean;
  onChange: () => void;
}> = ({ name, checked, onChange }) => {
  return (
    <div 
      className="flex items-center mb-[8px] cursor-pointer"
      onClick={onChange}
    >
      <div className={`w-[16px] h-[16px] mr-[10px] rounded flex items-center justify-center ${
        checked ? 'bg-[#0177FB]' : 'border border-[#EBEDF1]'
      }`}>
        {checked && (
          <img 
            src={checkIcon} 
            alt="Выбрано" 
            className="w-[12px] h-[12px]"
            style={{ filter: 'invert(100%)' }}
          />
        )}
      </div>
      <span className="font-['Montserrat'] font-medium text-[12px] text-[#415170] leading-[100%]">
        {name}
      </span>
    </div>
  );
};

// Основной компонент для работы с воронками Bitrix24
const BitrixPipelinesSection: React.FC<{
  integrationId: string;
  isVisible: boolean;
}> = ({ integrationId, isVisible }) => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [pipelines, setPipelines] = useState<PipelineData[]>([]);
  const [stages, setStages] = useState<StagesState>({});
  const [filterModes, setFilterModes] = useState<FilterModes>({});
  const [error, setError] = useState<string | null>(null);
  
  // Функция для загрузки воронок и этапов
  const fetchPipelinesAndStages = async () => {
    if (!integrationId || !isVisible) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const data = await getFromApi<any[]>(`/crm/bitrix24/pipelines_and_statuses/${integrationId}`);

      // Преобразуем данные в нужный формат
      const pipelinesData = data.map((pipeline: any) => ({
        id: pipeline.id,
        name: pipeline.name,
        checked: false
      }));
      
      setPipelines(pipelinesData);
      
      // Создаем структуру для этапов
      const stagesMap: StagesState = {};
      
      data.forEach((pipeline: any) => {
        try {
          stagesMap[pipeline.id] = pipeline.stages.map((stage: any) => ({
            id: stage.ID ? parseInt(String(stage.ID)) : stage.SORT ? parseInt(String(stage.SORT)) : 0,
            name: stage.NAME,
            checked: false
          }));
        } catch (err) {
          logger.error(`Ошибка обработки этапов для воронки ${pipeline.id}:`, err);
          stagesMap[pipeline.id] = [];
        }
      });
      
      setStages(stagesMap);
      
      // Инициализируем режимы фильтрации для всех воронок
      const initialFilterModes: FilterModes = {};
      data.forEach((pipeline: any) => {
        initialFilterModes[pipeline.id] = 'include';
      });
      
      setFilterModes(initialFilterModes);

    } catch (error) {
      logger.error('Ошибка при загрузке воронок Bitrix24:', error);
      setError(error instanceof Error ? error.message : 'Неизвестная ошибка');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Загружаем данные при монтировании компонента
  useEffect(() => {
    if (isVisible) {
      fetchPipelinesAndStages();
    }
  }, [integrationId, isVisible]);
  
  // Обработчик изменения выбора воронки
  const handlePipelineChange = (pipelineId: number) => {
    setPipelines(pipelines.map(pipeline => 
      pipeline.id === pipelineId ? { ...pipeline, checked: !pipeline.checked } : pipeline
    ));
  };
  
  // Обработчик изменения выбора этапа
  const handleStageChange = (pipelineId: number, stageId: number) => {
    setStages(prevStages => ({
      ...prevStages,
      [pipelineId]: prevStages[pipelineId].map(stage => 
        stage.id === stageId ? { ...stage, checked: !stage.checked } : stage
      )
    }));
  };
  
  // Обработчик изменения режима фильтрации
  const handleFilterModeChange = (pipelineId: number, mode: 'include' | 'exclude') => {
    setFilterModes(prevModes => ({
      ...prevModes,
      [pipelineId]: mode
    }));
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
          <div className="text-center py-4">
            <p className="font-['Montserrat'] text-[12px] text-[#FF4C00]">
              Ошибка: {error}
            </p>
            <button
              className="mt-[10px] px-[12px] py-[6px] bg-[#0177FB] text-white rounded-[4px] text-[12px]"
              onClick={fetchPipelinesAndStages}
            >
              Повторить загрузку
            </button>
          </div>
        ) : pipelines.length > 0 ? (
          <div className="flex flex-col">
            {pipelines.some(p => p.checked) ? (
              // Если есть выбранные воронки, показываем их с этапами
              pipelines
                .filter(pipeline => pipeline.checked)
                .map(pipeline => (
                  <PipelineDropdown
                    key={pipeline.id}
                    pipelineId={pipeline.id}
                    pipelineName={pipeline.name}
                    stages={stages[pipeline.id] || []}
                    filterMode={filterModes[pipeline.id] || 'include'}
                    onFilterModeChange={(mode) => {
                      handleFilterModeChange(pipeline.id, mode);
                    }}
                    onStageChange={(stageId) => handleStageChange(pipeline.id, stageId)}
                  />
                ))
            ) : (
              // Если нет выбранных воронок, показываем список для выбора
              <div className="flex flex-col mb-[15px]">
                <p className="font-['Montserrat'] text-[12px] text-[#7F8899] mb-[10px]">
                  Выберите воронки для фильтрации:
                </p>
                {pipelines.map(pipeline => (
                  <PipelineItem
                    key={pipeline.id}
                    name={pipeline.name}
                    checked={pipeline.checked}
                    onChange={() => handlePipelineChange(pipeline.id)}
                  />
                ))}
              </div>
            )}
          </div>
        ) : !isLoading ? (
          <div className="text-center py-4">
            <p className="font-['Montserrat'] text-[12px] text-[#7F8899]">
              Нет доступных воронок. Проверьте настройки интеграции.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default BitrixPipelinesSection; 