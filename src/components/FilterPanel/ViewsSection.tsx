/**
 * Компонент секции "Виды" для FilterPanel
 * Вынесен из FilterPanel.tsx для декомпозиции монолитного компонента
 */

import React from "react";
import viewIcon from "../../assets/icons/filters/view.svg";
import dotsIcon from "../../assets/icons/dots.svg";
import type { ViewsSectionProps, ViewItem } from "./types";
import { getInitial } from "./viewsUtils";

const ViewsSection: React.FC<ViewsSectionProps> = ({
  isLoadingViews,
  isSendingFilters,
  isSavingColumnDisplays,
  viewItems,
  selectedViewId,
  isCurrentViewPlus,
  currentUserId,
  userData,
  viewsSectionWidth,
  hasUnsavedChanges,
  hasDefaultViewColumnChanges,
  hasDefaultViewFilters,
  onViewSelect,
  onCreateNewView,
  onSaveColumnDisplaysChanges,
  onSetCreateViewModalOpen,
  onSetViewActionsModal,
}) => {
  /** Рендер аватара для пользователя или цветного кружка для вида */
  const renderAvatar = (item: ViewItem) => {
    if (item.type === "user") {
      return (
        <div
          className="w-[32px] h-[32px] rounded-full flex items-center justify-center text-[#FFFFFF] font-medium text-[16px] flex-shrink-0"
          style={{ backgroundColor: "#B3C4E4" }}
        >
          {getInitial(item.name)}
        </div>
      );
    }
    // Для видов — цветной кружок с буквой (если не "Текущий")
    if (item.id !== "current") {
      // Используем userName из API, если есть
      const avatarText = item.userName
        ? getInitial(item.userName)
        : item.name.charAt(0).toUpperCase();

      return (
        <div
          className="w-[32px] h-[32px] rounded-full flex items-center justify-center text-[#FFFFFF] font-medium text-[16px] flex-shrink-0"
          style={{ backgroundColor: "#B3C4E4" }}
        >
          {avatarText}
        </div>
      );
    }
    return null;
  };

  const isAdmin = userData?.company_role === "admin" || userData?.is_admin === true;
  const isDefaultViewActive = !selectedViewId && isCurrentViewPlus;

  return (
    <div
      className="flex flex-col overflow-hidden bg-[#FFFFFF] mt-[10px] mr-[4px] rounded-[10px]"
      style={{ width: `${viewsSectionWidth}%`, flexShrink: 0 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-[14px] p-[10px] flex-shrink-0 border-b border-[#EFF6FF]">
        <div className="flex items-center gap-[8px]">
          <img src={viewIcon} alt="Виды" className="w-[22px] h-[22px]" />
          <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] leading-[100%]">
            Виды
          </h3>
        </div>
      </div>

      <div className="flex flex-col gap-[8px] mb-[8px] overflow-y-auto flex-1 custom-scrollbar">
        {isLoadingViews ? (
          <div className="flex items-center gap-[8px] text-[12px] text-[#67758F]">
            <div className="w-[16px] h-[16px] border-2 border-[#0177FB] border-t-transparent rounded-full animate-spin"></div>
            Загрузка видов...
          </div>
        ) : (
          <>
            {/* Кнопка "Создать новый вид" */}
            <button
              onClick={onCreateNewView}
              disabled={isSendingFilters}
              className="flex items-center gap-[6px] mx-[10px] px-[10px] py-[8px] bg-[#EFF6FF] text-[#415170] rounded-[8px] font-['Montserrat'] font-medium text-[12px] leading-[100%] hover:bg-[#0177FB] hover:text-[#FFFFFF] transition-colors disabled:bg-[#EBEDF1] disabled:text-[#BFBFBF] disabled:cursor-not-allowed"
              style={{ width: "fit-content" }}
            >
              {isSendingFilters ? (
                <>
                  <div className="w-[13px] h-[13px] border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Отправка фильтров...
                </>
              ) : (
                <>
                  <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                    <path
                      d="M8 3V13M3 8H13"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Создать новый вид
                </>
              )}
            </button>

            {/* Разделительная линия */}
            <div className="w-full h-[1px] bg-[#EFF6FF] my-[2px]"></div>

            {/* Вид "По умолчанию" */}
            <div
              className={`flex items-center p-[10px] rounded-[8px] cursor-pointer transition-colors border text-[12px] leading-[100%] font-medium gap-[10px] mx-[10px] ${
                isDefaultViewActive
                  ? "bg-[#EFF6FF] border-[#0177FB]"
                  : "bg-[#F6F6F6] border-transparent hover:bg-[#F8FBFF]"
              }`}
              onClick={() => {
                onViewSelect("default-view", true);
              }}
            >
              <div className="w-[32px] h-[32px] rounded-full flex items-center justify-center text-[#FFFFFF] font-medium text-[16px] flex-shrink-0 bg-[#B3C4E4]">
                Т
              </div>
              <div
                className="flex flex-col flex-1 min-w-0 overflow-hidden"
                style={{
                  maskImage: 'linear-gradient(to right, white 80%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(to right, white 80%, transparent 100%)',
                }}
              >
                <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%] whitespace-nowrap">
                  По умолчанию
                </span>
              </div>

              {/* Кнопка "Сохранить как..." */}
              {isDefaultViewActive &&
                (hasDefaultViewColumnChanges() ||
                  hasDefaultViewFilters()) && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSetCreateViewModalOpen(true);
                    }}
                    disabled={isSavingColumnDisplays}
                    className="px-[10px] h-[28px] bg-[#0177FB] text-white rounded-[8px] font-['Montserrat'] font-medium text-[12px] leading-[100%] hover:bg-[#0159C7] transition-colors disabled:bg-[#D1D5DB] disabled:cursor-not-allowed flex items-center gap-[4px] flex-shrink-0"
                  >
                    {isSavingColumnDisplays ? (
                      <>
                        <div className="w-[10px] h-[10px] border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Сохранение...
                      </>
                    ) : (
                      "Сохранить как..."
                    )}
                  </button>
                )}
            </div>

            {/* Личные виды */}
            {(() => {
              const personalViews = viewItems.filter(
                (item) =>
                  item.id !== "current" && item.userId === currentUserId
              );

              if (personalViews.length === 0) {
                return null;
              }

              return (
                <>
                  <div className="text-[12px] font-['Montserrat'] font-medium text-[#67758F] mx-[10px]">
                    Личные виды
                  </div>

                  {personalViews.map((item) => {
                    const itemViewId = parseInt(
                      item.id.replace("view-", ""),
                      10
                    );
                    const isActive = selectedViewId === itemViewId;
                    const canEdit =
                      isAdmin ||
                      (userData?.company_role === "user" &&
                        item.userId === currentUserId);
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center p-[10px] rounded-[8px] cursor-pointer transition-colors border text-[12px] leading-[100%] font-medium gap-[10px] bg-[#F6F6F6] mx-[10px] ${
                          isActive
                            ? "border-[#0177FB] bg-[#EFF6FF]"
                            : "border-transparent hover:bg-[#F8FBFF]"
                        }`}
                        onClick={(e) => {
                          const target = e.target as HTMLElement;
                          if (
                            target.closest('button[class*="opacity-50"]')
                          ) {
                            return;
                          }
                          onViewSelect(item.id, false);
                        }}
                      >
                        {renderAvatar(item)}
                        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
                          <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%] truncate">
                            {item.name}
                          </span>
                          {isAdmin && item.userId && (
                            <span className="font-['Montserrat'] text-[10px] text-[#9CA3AF] mt-[4px] leading-[100%] truncate">
                              {item.userName || "Неизвестный пользователь"}
                            </span>
                          )}
                        </div>

                        {/* Кнопка "Сохранить" для активного вида с изменениями */}
                        {isActive && hasUnsavedChanges && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onSaveColumnDisplaysChanges();
                            }}
                            disabled={isSavingColumnDisplays}
                            className="px-[10px] h-[28px] bg-[#0177FB] text-white rounded-[8px] font-['Montserrat'] font-medium text-[12px] leading-[100%] hover:bg-[#0159C7] transition-colors disabled:bg-[#D1D5DB] disabled:cursor-not-allowed flex items-center gap-[4px] flex-shrink-0"
                          >
                            {isSavingColumnDisplays ? (
                              <>
                                <div className="w-[10px] h-[10px] border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                Сохранение...
                              </>
                            ) : (
                              "Сохранить"
                            )}
                          </button>
                        )}

                        {/* Иконка редактирования для личных видов */}
                        {canEdit && (
                          <button
                            onMouseDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              const rect =
                                e.currentTarget.getBoundingClientRect();
                              const viewId =
                                typeof item.id === "number"
                                  ? item.id
                                  : parseInt(
                                      item.id.replace("view-", "")
                                    );
                              onSetViewActionsModal({
                                isOpen: true,
                                position: {
                                  x: rect.right + 8,
                                  y: rect.top,
                                },
                                viewId: viewId,
                                viewName: item.name,
                              });
                            }}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                            }}
                            className="w-[20px] h-[20px] flex items-center justify-center opacity-50 hover:opacity-100 transition-opacity relative z-10"
                          >
                            <img
                              src={dotsIcon}
                              alt="Опции"
                              className="w-[20px] h-[20px] pointer-events-none"
                            />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </>
              );
            })()}

            {/* Общие виды */}
            {(() => {
              const sharedViews = viewItems.filter(
                (item) =>
                  item.id !== "current" && item.userId !== currentUserId
              );
              return sharedViews.length > 0 ? (
                <>
                  <div className="text-[12px] font-['Montserrat'] font-medium text-[#67758F] mx-[10px]">
                    Общие
                  </div>
                  {sharedViews.map((item) => {
                    const itemViewId = parseInt(
                      item.id.replace("view-", ""),
                      10
                    );
                    const isActive = selectedViewId === itemViewId;
                    const canEditShared = isAdmin;
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center p-[10px] rounded-[8px] cursor-pointer transition-colors border text-[12px] leading-[100%] font-medium gap-[10px] bg-[#F6F6F6] mx-[10px] ${
                          isActive
                            ? "border-[#0177FB] bg-[#EFF6FF]"
                            : "border-transparent hover:bg-[#F8FBFF]"
                        }`}
                        onClick={(e) => {
                          const target = e.target as HTMLElement;
                          if (
                            target.closest('button[class*="opacity-50"]')
                          ) {
                            return;
                          }
                          onViewSelect(item.id, false);
                        }}
                      >
                        {renderAvatar(item)}
                        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
                          <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%] truncate">
                            {item.name}
                          </span>
                          {isAdmin && item.userId && (
                            <span className="font-['Montserrat'] text-[10px] text-[#9CA3AF] mt-[4px] leading-[100%] truncate">
                              {item.userName || "Неизвестный пользователь"}
                            </span>
                          )}
                        </div>

                        {/* Кнопка "Сохранить" для активного вида с изменениями */}
                        {isActive && hasUnsavedChanges && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onSaveColumnDisplaysChanges();
                            }}
                            disabled={isSavingColumnDisplays}
                            className="px-[10px] h-[28px] bg-[#0177FB] text-white rounded-[8px] font-['Montserrat'] font-medium text-[12px] leading-[100%] hover:bg-[#0159C7] transition-colors disabled:bg-[#D1D5DB] disabled:cursor-not-allowed flex items-center gap-[4px] flex-shrink-0"
                          >
                            {isSavingColumnDisplays ? (
                              <>
                                <div className="w-[10px] h-[10px] border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                Сохранение...
                              </>
                            ) : (
                              "Сохранить"
                            )}
                          </button>
                        )}

                        {/* Иконка редактирования только для админов */}
                        {canEditShared && (
                          <button
                            onMouseDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              const rect =
                                e.currentTarget.getBoundingClientRect();
                              const viewId =
                                typeof item.id === "number"
                                  ? item.id
                                  : parseInt(
                                      item.id.replace("view-", "")
                                    );
                              onSetViewActionsModal({
                                isOpen: true,
                                position: {
                                  x: rect.right + 8,
                                  y: rect.top,
                                },
                                viewId: viewId,
                                viewName: item.name,
                              });
                            }}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                            }}
                            className="w-[20px] h-[20px] flex items-center justify-center opacity-50 hover:opacity-100 transition-opacity relative z-10"
                          >
                            <img
                              src={dotsIcon}
                              alt="Опции"
                              className="w-[20px] h-[20px] pointer-events-none"
                            />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </>
              ) : null;
            })()}
          </>
        )}
      </div>
    </div>
  );
};

export default ViewsSection;
