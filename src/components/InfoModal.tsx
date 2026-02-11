import React from "react";

interface InfoModalProps {
  text: string;
  isVisible: boolean;
}

const InfoModal: React.FC<InfoModalProps> = ({ text, isVisible }) => {
  if (!isVisible) return null;

  return (
    <div
      className="absolute z-50 w-[300px] p-[20px] bg-[#EFF6FF40] rounded-[13px] overflow-auto backdrop-blur-[30px] shadow-[0px_0px_4px_0px_rgba(1,119,251,0.2)]"
      style={{
        isolation: "isolate",
      }}
    >
      <div
        className="absolute inset-0 rounded-[13px] pointer-events-none"
        style={{
          background:
            "linear-gradient(159.91deg, #EFF6FF -9.33%, #CFE4FF 86.61%)",
          padding: "1px",
          zIndex: -1,
          mask: "linear-gradient(#fff, #fff) content-box, linear-gradient(#fff, #fff)",
          maskComposite: "exclude",
          WebkitMaskComposite: "xor",
        }}
      />
      <div
        className="text-[12px] text-[#415170]"
        dangerouslySetInnerHTML={{ __html: text }}
      />
    </div>
  );
};

export default InfoModal;
