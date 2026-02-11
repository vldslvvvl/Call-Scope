# Секции профиля компании

## ✅ Реализованные секции

### 1. Моя компания (`/company/overview`)

**Функционал:**
- Обзорная страница с тремя виджетами:
  - **CompanyDataWidget**: Редактирование названия компании и юр. лица
  - **BalanceWidget**: Отображение баланса минут и кнопка пополнения
  - **UsersTableWidget**: Таблица пользователей с управлением ролями

**Компоненты:**
- `sections/CompanyOverview.tsx` - контейнер страницы
- `widgets/CompanyDataWidget.tsx` - виджет данных компании
- `widgets/BalanceWidget.tsx` - виджет баланса
- `widgets/UsersTableWidget.tsx` - виджет таблицы пользователей

**Особенности:**
- Модульная архитектура с виджетами
- CSS Grid для равной высоты виджетов
- Inline редактирование данных компании
- Управление ролями пользователей (Admin/User)
- Отображение баланса в минутах

**API:**
```
PATCH /v2/lk/companies/{company_id}        # Обновление компании
GET /users?company_id={id}                 # Список пользователей
PATCH /users/{userId}                      # Изменение роли
```

---

### 2. Интеграции (`/company/integrations`)

**Статус:** ✅ Реализовано

---

### 3. Партнерская программа (`/company/partner`)

**Статус:** ✅ Реализовано

---

### 4. Личные данные (`/company/profile`)

**Статус:** ✅ Реализовано

---

## 🎨 Общий дизайн

Все секции следуют единому стилю:

```css
- Фон страницы: #f9f9f9
- Контейнеры: белый фон, rounded-[10px], padding [10px]
- Заголовки секций: Montserrat, 14px, semibold, #415170
- Разделитель: 1px линия #EBEDF1
- Текст: Montserrat
- Основные кнопки: #0177FB (синий)
- Hover кнопок: #0159C7
```

## 🔄 Работа с данными

### Загрузка данных компании

Данные компании загружаются через `CompanyContext` и доступны во всех секциях:

```typescript
import { useCompany } from "../CompanyContext";

const MySection: React.FC = () => {
  const { company, isLoading, error, refetchCompany } = useCompany();
  
  // company содержит:
  // - id: number
  // - name: string
  // - firm_name?: string
  // - seconds_balance: number
};
```

### Обновление данных

После любых изменений данных компании нужно вызывать `refetchCompany()`:

```typescript
await updateCompany(company.id, { name: "Новое название" });
await refetchCompany(); // Обновляем кэш
```

## 🛠️ API методы в userService.ts

### Получение компании
```typescript
fetchCompanyById(companyId: number): Promise<UserCompany>
```

### Обновление компании
```typescript
updateCompany(
  companyId: number,
  data: { name?: string; firm_name?: string }
): Promise<UserCompany>
```

### Получение транзакций
```typescript
fetchCompanyTransactions(
  companyId: number, 
  limit: number = 10, 
  offset: number = 0
): Promise<TransactionsResponse>
```

## 📝 Примеры использования

### Создание новой секции с данными компании

```typescript
import React from "react";
import { useCompany } from "../CompanyContext";

const MyNewSection: React.FC = () => {
  const { company, isLoading } = useCompany();

  if (isLoading) {
    return <div>Загрузка...</div>;
  }

  if (!company) {
    return <div>Компания не найдена</div>;
  }

  return (
    <div className="bg-white rounded-[10px] p-[10px] mb-[10px]">
      <h2 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] mb-[10px]">
        Моя секция
      </h2>
      <div className="w-full h-[1px] bg-[#EBEDF1] mb-[16px]"></div>
      
      <p>Компания: {company.name}</p>
      <p>ID: {company.id}</p>
    </div>
  );
};
```

### Работа с формами

```typescript
const [formData, setFormData] = useState({ field: "" });
const [isSaving, setIsSaving] = useState(false);

const handleSave = async () => {
  try {
    setIsSaving(true);
    await updateCompany(company.id, formData);
    await refetchCompany();
    // Показать успешное уведомление
  } catch (error) {
    // Показать ошибку
  } finally {
    setIsSaving(false);
  }
};
```

## 🚀 Следующие шаги

1. Реализовать секцию "Пользователи" с таблицей пользователей компании
2. Добавить модал для пополнения баланса
3. Реализовать секцию "Интеграции" 
4. Добавить секцию "Партнерская программа"
5. Реализовать "Личные данные"

