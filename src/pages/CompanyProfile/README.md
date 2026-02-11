# Профиль компании

Система управления профилем компании с поддержкой двух сценариев доступа и кэшированием данных.

## 📁 Структура

```
CompanyProfile/
├── CompanyProfile.tsx       # Главный компонент с роутингом
├── CompanyContext.tsx       # Контекст для управления данными компании
├── CompanyHeader.tsx        # Шапка с названием компании
├── CompanyNavigation.tsx    # Правая навигационная панель
├── sections/                # Секции профиля
│   ├── CompanyOverview.tsx      # Обзор "Моя компания"
│   ├── CompanyPartner.tsx       # Партнерская программа
│   ├── CompanyIntegrations.tsx  # Интеграции
│   └── CompanyProfileData.tsx   # Личные данные
├── widgets/                 # Виджеты для CompanyOverview
│   ├── CompanyDataWidget.tsx    # Данные компании
│   ├── BalanceWidget.tsx        # Баланс минут
│   └── UsersTableWidget.tsx     # Таблица пользователей
└── index.ts
```

## 🔐 Права доступа

Страница доступна только пользователям с правами администратора:
- `userData.company_role === "admin"`, ИЛИ
- `userData.is_admin === true`

При отсутствии прав происходит редирект на `/reports`.

## 🌐 Сценарии доступа

### 1️⃣ Сценарий 1: Пользователь заходит в свою компанию

**URL:** `/company/overview`, `/company/integrations`, `/company/partner`, и т.д.

**Как работает:**
- Берется `company_id` из `userData` (получается из `/users/me/`)
- Выполняется запрос: `GET /companies/?company_id={company_id из /me}`
- Данные кэшируются в `CompanyContext`

**Пример:**
```
Пользователь кликает "Настройки" в сайдбаре
→ Переход на /company
→ Загрузка company_id из userData.company_id
→ Запрос к API с этим company_id
```

### 2️⃣ Сценарий 2: Пользователь заходит по ссылке

**URL:** `/company/overview?company_id=123`, `/company/integrations?company_id=123`, и т.д.

**Как работает:**
- Берется `company_id` из URL параметра `?company_id=123`
- Выполняется запрос: `GET /companies/?company_id=123`
- Данные кэшируются в `CompanyContext`
- При навигации между секциями параметр `company_id` сохраняется в URL

**Пример:**
```
Пользователь переходит по ссылке /company?company_id=456
→ Загрузка company_id из URL параметра
→ Запрос к API с company_id=456
→ При клике на "Интеграции" → /company/integrations?company_id=456
```

## 🔄 Кэширование данных

### Как работает кэш:

1. **Первая загрузка:** При монтировании `CompanyProfile` загружаются данные компании
2. **Навигация между секциями:** Данные НЕ загружаются повторно, используется кэш
3. **Смена company_id:** При изменении `company_id` в URL происходит новая загрузка
4. **Ручное обновление:** Можно вызвать `refetchCompany()` из контекста

### Проверка в коде:

```typescript
// CompanyContext.tsx
if (company && company.id === companyId) {
  // Компания уже загружена, пропускаем запрос
  setIsLoading(false);
  return;
}
```

## 📊 Использование в компонентах

### Доступ к данным компании

```typescript
import { useCompany } from "../CompanyContext";

const MyComponent: React.FC = () => {
  const { company, isLoading, error, refetchCompany } = useCompany();

  if (isLoading) return <div>Загрузка...</div>;
  if (error) return <div>Ошибка: {error}</div>;

  return (
    <div>
      <h1>{company?.name}</h1>
      <p>ID: {company?.id}</p>
      <p>Баланс: {company?.seconds_balance} сек</p>
      
      <button onClick={refetchCompany}>
        Обновить данные
      </button>
    </div>
  );
};
```

## 🗺️ Роутинг

### Основные маршруты:

- `/company/overview` - Моя компания (обзор)
- `/company/integrations` - Интеграции
- `/company/partner` - Партнерская программа
- `/company/profile` - Личные данные

### С параметром company_id:

- `/company/overview?company_id=123`
- `/company/integrations?company_id=123`
- `/company/partner?company_id=123`
- и т.д.

## 🎨 Компоненты

### CompanyHeader

Отображает название компании и баланс в шапке страницы.

**Особенности:**
- Показывает состояние загрузки (skeleton)
- Показывает ошибки
- Отображает баланс в минутах

### CompanyNavigation

Правая навигационная панель для переключения между секциями.

**Особенности:**
- Сохраняет `company_id` при навигации
- Подсвечивает активную секцию
- Адаптивные стили

### CompanyContext

Контекст для управления состоянием компании.

**Предоставляет:**
```typescript
{
  company: UserCompany | null;        // Данные компании
  isLoading: boolean;                 // Флаг загрузки
  error: string | null;               // Ошибка загрузки
  refetchCompany: () => Promise<void>; // Функция перезагрузки
}
```

## 🔧 API

### Endpoint для получения компании:

```
GET /companies/?company_id={id}
```

**Ответ:**
```json
[
  {
    "id": 123,
    "name": "Моя компания",
    "seconds_balance": 36000
  }
]
```

### Функция в userService:

```typescript
export const fetchCompanyById = async (
  companyId: number
): Promise<UserCompany> => {
  // ... реализация
}
```

## 📝 Логирование

Контекст логирует все операции для отладки:

```
[CompanyContext] Загружаем компанию с ID: 123
[CompanyContext] Компания загружена: { id: 123, name: "...", ... }
[CompanyContext] Ошибка загрузки компании: ...
```

## ⚠️ Обработка ошибок

1. **Отсутствие company_id:** Показывается ошибка "ID компании не найден"
2. **Ошибка API:** Показывается сообщение об ошибке от сервера
3. **Нет доступа:** API вернет ошибку, которая будет отображена пользователю

## 🚀 Примеры использования

### Добавление новой секции:

1. Создайте компонент в `sections/`:
```typescript
// sections/MyNewSection.tsx
import React from "react";
import { useCompany } from "../CompanyContext";

const MyNewSection: React.FC = () => {
  const { company } = useCompany();
  
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h2>Моя новая секция для {company?.name}</h2>
    </div>
  );
};
```

2. Добавьте экспорт в `sections/index.ts`:
```typescript
export { default as MyNewSection } from "./MyNewSection";
```

3. Добавьте маршрут в `CompanyProfile.tsx`:
```typescript
<Route path="my-section" element={<MyNewSection />} />
```

4. Добавьте пункт в `CompanyNavigation.tsx`:
```typescript
{ path: "/company/my-section", label: "Моя секция" }
```

## 🔍 Отладка

### Проверка кэша:

Откройте React DevTools → Components → CompanyProvider → hooks

### Проверка запросов:

Откройте Network tab → XHR → фильтр "companies"

Вы должны увидеть только **ОДИН** запрос при переходе между секциями, если `company_id` не изменился.

