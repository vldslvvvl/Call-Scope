import React from "react";
import closeIcon from "../assets/icons/close.svg";

interface EditReportNameProps {
  isOpen: boolean;
  onClose: () => void;
  currentName: string;
  currentDescription: string;
  onSave: (newName: string, newDescription: string) => Promise<void>;
}

const EditReportName: React.FC<EditReportNameProps> = ({
  isOpen,
  onClose,
  currentName,
  currentDescription,
  onSave,
}) => {
  const [reportName, setReportName] = React.useState(currentName);
  const [reportDescription, setReportDescription] = React.useState(currentDescription);
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setReportName(currentName);
      setReportDescription(currentDescription);
    }
  }, [isOpen, currentName, currentDescription]);

  const handleSave = async () => {
    if (!reportName.trim()) {
      return;
    }
    
    setIsSaving(true);
    try {
      await onSave(reportName.trim(), reportDescription.trim());
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    if (!isSaving) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-white rounded-[10px] w-[343px] max-h-[90vh] overflow-auto shadow-lg animate-slideIn">
        {/* Верхняя секция */}
        <div className="h-[40px] bg-[#F3F7FF] flex items-center justify-between px-[10px] sticky top-0 z-10 rounded-t-[10px]">
          <span className="font-['Montserrat'] font-semibold text-[14px] text-[#415170]">
            Изменить название
          </span>
          <button
            onClick={handleClose}
            disabled={isSaving}
            className="w-[20px] h-[20px] flex items-center justify-center"
          >
            <img
              src={closeIcon}
              alt="Закрыть"
              className="w-[20px] h-[20px]"
              style={{
                filter:
                  "invert(49%) sepia(10%) saturate(1011%) hue-rotate(178deg) brightness(96%) contrast(90%)",
              }}
            />
          </button>
        </div>

        {/* Контент */}
        <div className="pt-[10px] pb-[20px] px-[20px]">
          {/* Форма */}
          <form
            className="mb-[20px]"
            autoComplete="off"
            onSubmit={(e) => e.preventDefault()}
          >
            <div className="mb-[20px]">
              <label className="block text-[#415170] text-[14px] font-normal mb-[6px] ml-[6px]">
                Название отчета
              </label>
              <input
                type="text"
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && reportName.trim() && !isSaving) {
                    handleSave();
                  } else if (e.key === "Escape") {
                    handleClose();
                  }
                }}
                placeholder="Введите название"
                className="w-full h-[38px] px-[12px] bg-[#F6F6F6] border-none rounded-[6px] text-[12px] text-[#464646] placeholder-[#C3C3C3] outline-none"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-[#415170] text-[14px] font-normal mb-[6px] ml-[6px]">
                Описание/заметка
              </label>
              <input
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                placeholder="Введите описание"
                className="w-full px-[12px] py-[10px] bg-[#F6F6F6] border-none rounded-[6px] text-[12px] text-[#464646] placeholder-[#C3C3C3] outline-none resize-none"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
              />
            </div>
          </form>

          {/* Кнопки действий */}
          <div className="flex space-x-[10px]">
            <button
              onClick={handleSave}
              disabled={!reportName.trim() || isSaving}
              className="flex-1 py-[12px] bg-[#0177FB] text-white font-semibold text-[12px] rounded-[8px] hover:bg-[#0165D4] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? "Сохранение..." : "Сохранить"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditReportName;

