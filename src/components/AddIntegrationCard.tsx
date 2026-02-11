import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import plusIcon from "../assets/icons/plus.svg";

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
  plusIcon: {
    width: "40px",
    height: "40px",
    filter:
      "invert(39%) sepia(94%) saturate(4369%) hue-rotate(200deg) brightness(97%) contrast(101%)", // синий цвет для SVG
  },
};

interface AddIntegrationCardProps {
  onClick?: () => void;
}

const AddIntegrationCard: React.FC<AddIntegrationCardProps> = ({ onClick }) => {
  const [isHovered, setIsHovered] = useState(false);
  const navigate = useNavigate();

  const handleClick = () => {
    // Используем переданный onClick, если он есть, иначе переходим на страницу custom-api
    if (onClick) {
      onClick();
    } else {
      navigate("/integration/custom-api");
    }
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
      onClick={handleClick}
    >
      <img
        src={plusIcon}
        alt="Добавить интеграцию"
        style={styles.plusIcon}
        className="w-[40px] h-[40px]"
      />
    </div>
  );
};

export default AddIntegrationCard;
