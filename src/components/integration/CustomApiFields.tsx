import React from 'react';
import infoIcon from '../../assets/icons/info.svg';

interface ToggleSwitchProps {
  isOn: boolean;
  onToggle: () => void;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ isOn, onToggle }) => {
  return (
    <div className="flex items-center">
      <div className="h-[30px] w-[55px] bg-[#EFF6FF] rounded-[8px] flex items-center p-[3px] relative cursor-pointer" onClick={onToggle}>
        <div 
          className={`absolute h-[24px] w-[24px] rounded-[8px] transition-all duration-300 ${isOn ? 'bg-[#0177FB] right-[3px]' : 'bg-[#FF4C00] left-[3px]'}`} 
        />
        <div 
          className={`flex-grow h-full flex items-center justify-center text-[10px] font-medium z-[1] ${isOn ? 'text-[#B3C4E4]' : 'text-white'}`}
        >
          off
        </div>
        <div 
          className={`flex-grow h-full flex items-center justify-center text-[10px] font-medium z-[1] ${isOn ? 'text-white' : 'text-[#B3C4E4]'}`}
        >
          on
        </div>
      </div>
    </div>
  );
};

interface CustomApiFieldsProps {
  fields: Array<{ id: number; name: string; checked: boolean; description?: string }>;
  onFieldToggle: (id: number) => void;
}

const CustomApiFields: React.FC<CustomApiFieldsProps> = ({ fields, onFieldToggle }) => {
  return (
    <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
      <div className="flex justify-between items-center">
        <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
          Выгружаемые поля
        </h3>
      </div>
      
      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>
      
      <div className="border border-[#EFF6FF] rounded-[8px] overflow-hidden">
        {fields.map((field, index) => (
          <React.Fragment key={field.id}>
            <div className="flex items-center justify-between py-[18px] px-[10px]">
              <div className="flex items-center">
                <span className={`text-[12px] font-medium leading-[100%] text-[#464646] mr-[10px] ${field.checked ? 'opacity-100' : 'opacity-50'}`}>
                  {field.name}
                </span>
                <img src={infoIcon} alt="Информация" className="w-[14px] h-[14px]" />
              </div>
              <ToggleSwitch isOn={field.checked} onToggle={() => onFieldToggle(field.id)} />
            </div>
            {index < fields.length - 1 && (
              <div className="h-[1px] bg-[#EBF2FF] w-full"></div>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export default CustomApiFields; 