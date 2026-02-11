export const confirmationTexts = {
  deleteIntegration: {
    title: "Удаление интеграции",
    message: "Вы точно хотите удалить интеграцию?",
    confirmText: "Удалить",
    cancelText: "Отмена",
    confirmButtonColor: "bg-[#FF4B55] hover:bg-[#E53E3E]",
  },
  deleteReport: {
    title: "Удаление отчета",
    message: "Вы точно хотите удалить отчет?",
    confirmText: "Удалить",
    cancelText: "Отмена",
    confirmButtonColor: "bg-[#FF4B55] hover:bg-[#E53E3E]",
  },
  deleteUser: {
    title: "Удаление пользователя",
    message: "Вы точно хотите удалить пользователя?",
    confirmText: "Удалить",
    cancelText: "Отмена",
    confirmButtonColor: "bg-[#FF4B55] hover:bg-[#E53E3E]",
  },
  deleteCompany: {
    title: "Удаление компании",
    message: "Вы точно хотите удалить компанию?",
    confirmText: "Удалить",
    cancelText: "Отмена",
    confirmButtonColor: "bg-[#FF4B55] hover:bg-[#E53E3E]",
  },
} as const;

export type ConfirmationType = keyof typeof confirmationTexts;
