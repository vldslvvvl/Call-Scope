import React, { useRef, useEffect, useState } from "react";

interface AuthTabSelectorProps {
  activeTab: "login" | "register";
  onTabChange: (tab: "login" | "register") => void;
}

const AuthTabSelector: React.FC<AuthTabSelectorProps> = ({
  activeTab,
  onTabChange,
}) => {
  const loginRef = useRef<HTMLButtonElement>(null);
  const registerRef = useRef<HTMLButtonElement>(null);
  const [underlineStyle, setUnderlineStyle] = useState({ left: 0, width: 0 });

  useEffect(() => {
    const activeRef = activeTab === "login" ? loginRef : registerRef;
    if (activeRef.current) {
      const { offsetLeft, offsetWidth } = activeRef.current;
      setUnderlineStyle({ left: offsetLeft, width: offsetWidth });
    }
  }, [activeTab]);

  return (
    <div className="flex justify-center mb-[40px]">
      <div className="relative inline-flex gap-[40px] border-b border-[#EBEDF1]">
        <button
          ref={loginRef}
          onClick={() => onTabChange("login")}
          className={`pb-[16px] text-[16px] font-medium transition-colors duration-300 ${
            activeTab === "login"
              ? "text-[#0177FB]"
              : "text-[#7B8199] hover:text-[#415170]"
          }`}
        >
          Вход
        </button>
        <button
          ref={registerRef}
          onClick={() => onTabChange("register")}
          className={`pb-[16px] text-[16px] font-medium transition-colors duration-300 ${
            activeTab === "register"
              ? "text-[#0177FB]"
              : "text-[#7B8199] hover:text-[#415170]"
          }`}
        >
          Регистрация
        </button>
        
        {/* Анимированная синяя полоска */}
        <div
          className="absolute bottom-0 h-[2px] bg-[#0177FB] rounded-full transition-all duration-300 ease-out"
          style={{
            left: `${underlineStyle.left}px`,
            width: `${underlineStyle.width}px`,
          }}
        />
      </div>
    </div>
  );
};

export default AuthTabSelector;

