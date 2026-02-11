import React, { useState } from "react";
import infoIcon from "../../assets/icons/info.svg";

interface Funnel {
  id: number;
  name: string;
  checked: boolean;
  stages: Stage[];
}

interface Stage {
  id: number;
  name: string;
  checked: boolean;
}

interface StagesFunnelsSectionProps {
  funnels: Funnel[];
  funnelsFilterMode: "include" | "exclude";
  handleFunnelItemChange: (funnelId: number) => void;
  handleStageItemChange: (funnelId: number, stageId: number) => void;
  handleFunnelsFilterModeChange: (mode: "include" | "exclude") => void;
  fetchFunnels: () => void;
  isFetchingFunnels: boolean;
  funnelsError: string | null;
}

const StagesFunnelsSection: React.FC<StagesFunnelsSectionProps> = ({
  funnels,
  funnelsFilterMode,
  handleFunnelItemChange,
  handleStageItemChange,
  handleFunnelsFilterModeChange,
  fetchFunnels,
  isFetchingFunnels,
  funnelsError,
}) => {
  const [expandedFunnels, setExpandedFunnels] = useState<number[]>([]);

  const toggleFunnelExpand = (funnelId: number) => {
    if (expandedFunnels.includes(funnelId)) {
      setExpandedFunnels(expandedFunnels.filter((id) => id !== funnelId));
    } else {
      setExpandedFunnels([...expandedFunnels, funnelId]);
    }
  };

  const selectedCount = funnels.reduce((count, funnel) => {
    const selectedStages = funnel.stages.filter(
      (stage) => stage.checked
    ).length;
    return count + (funnel.checked ? 1 : 0) + selectedStages;
  }, 0);

  return (
    <div className="bg-white rounded-[8px] mb-[15px] pt-[10px] px-[10px] pb-[18px]">
      <div className="flex justify-between items-center">
        <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
          По этапам/воронкам
        </h3>
        <div className="flex items-center gap-[5px]">
          <button
            className={`px-[10px] h-[24px] rounded-[8px] text-[12px] font-medium ${
              funnelsFilterMode === "include"
                ? "bg-[#0177FB] text-white"
                : "bg-[#F6F6F6] text-[#78909C]"
            }`}
            onClick={() => handleFunnelsFilterModeChange("include")}
          >
            Включить
          </button>
          <button
            className={`px-[10px] h-[24px] rounded-[8px] text-[12px] font-medium ${
              funnelsFilterMode === "exclude"
                ? "bg-[#FF4C00] text-white"
                : "bg-[#F6F6F6] text-[#78909C]"
            }`}
            onClick={() => handleFunnelsFilterModeChange("exclude")}
          >
            Исключить
          </button>
        </div>
      </div>

      <div className="h-[1px] bg-[#EBEDF1] w-full my-[10px]"></div>

      <div className="flex items-start gap-[10px]">
        <div className="flex items-center mt-[10px]">
          <span className="font-['Montserrat'] font-medium text-[14px] text-[#415170] leading-[100%]">
            Воронки и этапы
          </span>
          <img
            src={infoIcon}
            alt="Информация"
            className="w-[14px] h-[14px] ml-[10px]"
          />
        </div>

        <div className="flex-1">
          {isFetchingFunnels ? (
            <div className="py-[10px] text-center text-[14px] text-[#78909C]">
              Загрузка...
            </div>
          ) : funnelsError ? (
            <div className="py-[10px] text-center text-[14px] text-[#FF4C00]">
              {funnelsError}
              <button
                className="ml-[10px] text-[#0177FB]"
                onClick={fetchFunnels}
              >
                Повторить
              </button>
            </div>
          ) : funnels.length === 0 ? (
            <div className="py-[10px] text-center text-[14px] text-[#78909C]">
              Нет воронок
            </div>
          ) : (
            <div>
              <div className="mb-[10px] text-[14px] text-[#464646]">
                {selectedCount > 0
                  ? `Выбрано: ${selectedCount}`
                  : "Выберите воронки и этапы"}
              </div>

              <div className="max-h-[300px] overflow-y-auto">
                {funnels.map((funnel) => (
                  <div key={funnel.id} className="mb-[5px]">
                    <div
                      className="flex items-center justify-between bg-[#F6F6F6] rounded-[8px] px-[15px] py-[10px] cursor-pointer"
                      onClick={() => toggleFunnelExpand(funnel.id)}
                    >
                      <div className="flex items-center">
                        <div
                          className={`w-[16px] h-[16px] mr-[10px] border rounded-[4px] flex items-center justify-center ${
                            funnel.checked
                              ? "bg-[#0177FB] border-[#0177FB]"
                              : "border-[#78909C]"
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleFunnelItemChange(funnel.id);
                          }}
                        >
                          {funnel.checked && (
                            <svg
                              width="10"
                              height="8"
                              viewBox="0 0 10 8"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                d="M1 4L3.5 6.5L9 1"
                                stroke="white"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </div>
                        <span className="text-[14px] text-[#464646]">
                          {funnel.name}
                        </span>
                      </div>
                      <svg
                        width="10"
                        height="6"
                        viewBox="0 0 10 6"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className={`transform ${
                          expandedFunnels.includes(funnel.id)
                            ? "rotate-180"
                            : ""
                        } transition-transform`}
                      >
                        <path
                          d="M1 1L5 5L9 1"
                          stroke="#78909C"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>

                    {expandedFunnels.includes(funnel.id) && (
                      <div className="pl-[20px] mt-[5px]">
                        {funnel.stages.map((stage) => (
                          <div
                            key={stage.id}
                            className="flex items-center px-[15px] py-[8px] hover:bg-[#F6F6F6] cursor-pointer rounded-[4px]"
                            onClick={() =>
                              handleStageItemChange(funnel.id, stage.id)
                            }
                          >
                            <div
                              className={`w-[16px] h-[16px] mr-[10px] border rounded-[4px] flex items-center justify-center ${
                                stage.checked
                                  ? "bg-[#0177FB] border-[#0177FB]"
                                  : "border-[#78909C]"
                              }`}
                            >
                              {stage.checked && (
                                <svg
                                  width="10"
                                  height="8"
                                  viewBox="0 0 10 8"
                                  fill="none"
                                  xmlns="http://www.w3.org/2000/svg"
                                >
                                  <path
                                    d="M1 4L3.5 6.5L9 1"
                                    stroke="white"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              )}
                            </div>
                            <span className="text-[14px] text-[#464646]">
                              {stage.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StagesFunnelsSection;
