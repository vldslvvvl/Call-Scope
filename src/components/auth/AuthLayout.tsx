import React from "react";
import logoFull from "../../assets/Rechka_AI_white.svg";

interface AuthLayoutProps {
  children: React.ReactNode;
}

const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  return (
    <div className="flex min-h-screen">
      {/* Левая часть - синий контейнер с логотипом */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#0177FB] items-center justify-center">
        <img
          src={logoFull}
          alt="Речка.AI"
          className="w-[200px] h-auto"
        />
      </div>

      {/* Правая часть - формы */}
      <div className="w-full lg:w-1/2 bg-white flex items-center justify-center p-8">
        <div className="w-full max-w-[480px]">
          {children}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;

