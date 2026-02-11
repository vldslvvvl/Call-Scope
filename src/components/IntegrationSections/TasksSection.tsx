import React, { useState } from 'react';
import infoIcon from '../../assets/icons/info.svg';

interface Task {
  id: number;
  name: string;
  checked: boolean;
}

interface TasksSectionProps {
  tasks: Task[];
  tasksFilterMode: 'include' | 'exclude';
  handleTaskItemChange: (taskId: number) => void;
  handleTasksFilterModeChange: (mode: 'include' | 'exclude') => void;
  fetchTasks: () => void;
  isFetchingTasks: boolean;
  tasksError: string | null;
}

const TasksSection: React.FC<TasksSectionProps> = ({
  tasks,
  tasksFilterMode,
  handleTaskItemChange,
  handleTasksFilterModeChange,
  fetchTasks,
  isFetchingTasks,
  tasksError
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  
  const filteredTasks = tasks.filter(task => 
    task.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const selectedCount = tasks.filter(task => task.checked).length;

  return (
    <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
      <div className="flex justify-between items-center">
        <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
          По задачам
        </h3>
        <div className="flex items-center gap-[5px]">
          <button 
            className={`px-[10px] h-[24px] rounded-[8px] text-[12px] font-medium ${tasksFilterMode === 'include' ? 'bg-[#0177FB] text-white' : 'bg-[#F6F6F6] text-[#78909C]'}`} 
            onClick={() => handleTasksFilterModeChange('include')}
          >
            Включить
          </button>
          <button 
            className={`px-[10px] h-[24px] rounded-[8px] text-[12px] font-medium ${tasksFilterMode === 'exclude' ? 'bg-[#FF4C00] text-white' : 'bg-[#F6F6F6] text-[#78909C]'}`} 
            onClick={() => handleTasksFilterModeChange('exclude')}
          >
            Исключить
          </button>
        </div>
      </div>
      
      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>
      
      <div className="flex items-start gap-[10px]">
        <div className="flex items-center mt-[10px]">
          <span className="font-['Montserrat'] font-medium text-[14px] text-[#415170] leading-[100%]">
            Типы задач
          </span>
          <img src={infoIcon} alt="Информация" className="w-[14px] h-[14px] ml-[10px]" />
        </div>
        
        <div className="flex-1">
          {isFetchingTasks ? (
            <div className="py-[10px] text-center text-[14px] text-[#78909C]">
              Загрузка...
            </div>
          ) : tasksError ? (
            <div className="py-[10px] text-center text-[14px] text-[#FF4C00]">
              {tasksError}
              <button 
                className="ml-[10px] text-[#0177FB]"
                onClick={fetchTasks}
              >
                Повторить
              </button>
            </div>
          ) : tasks.length === 0 ? (
            <div className="py-[10px] text-center text-[14px] text-[#78909C]">
              Нет типов задач
            </div>
          ) : (
            <div>
              <div className="mb-[10px] text-[14px] text-[#464646]">
                {selectedCount > 0 ? `Выбрано: ${selectedCount}` : 'Выберите типы задач'}
              </div>
              
              <div className="relative mb-[10px]">
                <input
                  type="text"
                  className="w-full h-[35px] px-[15px] pr-[35px] border border-[#DCDFE6] rounded-[8px] text-[14px] placeholder-[#78909C] focus:outline-none"
                  placeholder="Поиск типов задач"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <div className="absolute top-[50%] translate-y-[-50%] right-[15px]">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M13 13L10.1 10.1M11.6667 6.33333C11.6667 9.27885 9.27885 11.6667 6.33333 11.6667C3.38781 11.6667 1 9.27885 1 6.33333C1 3.38781 3.38781 1 6.33333 1C9.27885 1 11.6667 3.38781 11.6667 6.33333Z" stroke="#78909C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
              
              <div className="max-h-[300px] overflow-y-auto">
                {filteredTasks.length === 0 ? (
                  <div className="py-[10px] text-center text-[14px] text-[#78909C]">
                    Ничего не найдено
                  </div>
                ) : (
                  filteredTasks.map(task => (
                    <div 
                      key={task.id} 
                      className="flex items-center px-[15px] py-[8px] hover:bg-[#F6F6F6] cursor-pointer rounded-[4px]"
                      onClick={() => handleTaskItemChange(task.id)}
                    >
                      <div className={`w-[16px] h-[16px] mr-[10px] border rounded-[4px] flex items-center justify-center ${task.checked ? 'bg-[#0177FB] border-[#0177FB]' : 'border-[#78909C]'}`}>
                        {task.checked && (
                          <svg width="10" height="8" viewBox="0 0 10 8" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <span className="text-[14px] text-[#464646]">{task.name}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TasksSection; 