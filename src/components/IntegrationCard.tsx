import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import ActionDropdown from "./integration/ActionDropdown";

// Интерфейс для данных интеграции
export interface IntegrationData {
  id: string;
  name: string;
  logoSrc: string;
  link: string;
  tg_id?: string;
  account_id?: string;
  active?: boolean;
}

// Стили для карточки
const styles = {
  card: {
    width: "100%",
    height: "140px",
    backgroundColor: "#FFFFFF",
    borderRadius: "10px",
    position: "relative" as const,
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    transition: "box-shadow 0.2s ease-in-out",
  },
  cardHover: {
    boxShadow: "0px 0px 4px 0px #0177FB33",
  },
  actionButton: {
    position: "absolute" as const,
    top: "5px",
    right: "5px",
    zIndex: 1,
  },
  logoContainer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    height: "20px", // Фиксированная высота для логотипов
    width: "100%",
  },
  logo: {
    height: "20px",
    maxWidth: "180px",
    objectFit: "contain" as const,
  },
  telegramLogoContainer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    height: "40px", // Увеличенная высота для квадратного логотипа
    width: "100%",
  },
  telegramLogo: {
    height: "40px",
    width: "40px", // Квадратные размеры
    objectFit: "contain" as const,
  },
  link: {
    position: "absolute" as const,
    bottom: "12px",
    fontSize: "12px",
    color: "#BCBCBC",
    textDecoration: "none",
  },
};

interface IntegrationCardProps {
  integration: IntegrationData;
  onToggleActive?: (integrationId: string) => void;
  onActionClick?: (action: string, integrationId: string) => void;
  onShowToast?: (message: string) => void;
  userRole?: string;
}

const IntegrationCard: React.FC<IntegrationCardProps> = ({
  integration,
  onActionClick,
  userRole,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const navigate = useNavigate();

  const handleCardClick = () => {
    // Переходим к настройкам интеграции
    navigate(`/integrations/${integration.id}`);
  };

  const handleActionClick = (action: string) => {
    onActionClick?.(action, integration.id);
  };

  return (
    <div
      style={{
        ...styles.card,
        ...(isHovered ? styles.cardHover : {}),
      }}
      className="bg-white rounded-[10px] relative w-full h-[140px] flex flex-col items-center justify-center cursor-pointer"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleCardClick}
    >
      {/* Показываем кнопку действий только для пользователей с правами администратора */}
      {userRole !== "user" && (
        <div
          style={styles.actionButton}
          className="absolute top-[5px] right-[5px] z-[1]"
        >
          <ActionDropdown onActionClick={handleActionClick} />
        </div>
      )}

      <div
        style={
          integration.name === "telegram"
            ? styles.telegramLogoContainer
            : styles.logoContainer
        }
        className={`flex items-center justify-center w-full ${
          integration.name === "telegram" ? "h-[40px]" : "h-[20px]"
        }`}
      >
        <img
          src={integration.logoSrc}
          alt={integration.name}
          style={
            integration.name === "telegram" ? styles.telegramLogo : styles.logo
          }
          className={
            integration.name === "telegram"
              ? "h-[40px] w-[40px] object-contain"
              : "h-[20px] max-w-[180px] object-contain"
          }
        />
      </div>

      <a
        href="#"
        style={styles.link}
        className="absolute bottom-[12px] text-[12px] text-[#BCBCBC] no-underline"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        {integration.link}
      </a>
    </div>
  );
};

export default IntegrationCard;
