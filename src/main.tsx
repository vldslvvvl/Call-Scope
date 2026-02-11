import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App";
import { AuthProvider } from "./utils/AuthContext";

// Найдем корневой элемент для монтирования приложения
const rootElement = document.getElementById("root");

// Проверяем наличие элемента перед монтированием
if (rootElement) {
  createRoot(rootElement).render(
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  );
} else {
  console.error(
    `Не найден DOM-элемент с id="root". Убедитесь, что в файле index.html есть элемент <div id="root"></div>`
  );
}
