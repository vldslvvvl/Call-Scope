import React from 'react';
import closeIcon from '../assets/icons/close.svg';

interface DataStructureModalProps {
  content: string;
  onClose: () => void;
}

const DataStructureModal: React.FC<DataStructureModalProps> = ({ content, onClose }) => {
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
            <img 
              src={closeIcon} 
              alt="Закрыть" 
              className="w-[20px] h-[20px]" 
            />
          </button>
        </div>
        <div className="p-[20px] overflow-auto flex-1">
          <pre className="font-mono text-[14px] whitespace-pre-wrap bg-[#F6F6F6] p-[15px] rounded-[8px] line-break-anywhere">
            {content}
          </pre>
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

export default DataStructureModal; 