import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";

interface MarkdownRendererProps {
  content: string;
}

/**
 * Компонент для рендеринга Markdown с кастомными стилями
 * Поддерживает заголовки, списки, жирный текст, эмодзи и разделители
 */
const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  // Кастомные компоненты для различных элементов Markdown
  const components: Components = {
    // Заголовок H1
    h1: ({ children }) => (
      <h1 className="font-['Montserrat'] text-[18px] font-semibold text-[#415170] mb-[12px] mt-[16px] first:mt-0">
        {children}
      </h1>
    ),
    // Заголовок H2
    h2: ({ children }) => (
      <h2 className="font-['Montserrat'] text-[16px] font-semibold text-[#415170] mb-[10px] mt-[14px] first:mt-0">
        {children}
      </h2>
    ),
    // Заголовок H3
    h3: ({ children }) => (
      <h3 className="font-['Montserrat'] text-[15px] font-medium text-[#415170] mb-[8px] mt-[12px] first:mt-0">
        {children}
      </h3>
    ),
    // Заголовок H4
    h4: ({ children }) => (
      <h4 className="font-['Montserrat'] text-[14px] font-medium text-[#415170] mb-[6px] mt-[10px] first:mt-0">
        {children}
      </h4>
    ),
    // Параграф
    p: ({ children }) => (
      <p className="font-['Montserrat'] text-[14px] text-[#415170] mb-[10px] leading-[1.6]">
        {children}
      </p>
    ),
    // Жирный текст
    strong: ({ children }) => (
      <strong className="font-semibold text-[#415170]">{children}</strong>
    ),
    // Курсив
    em: ({ children }) => (
      <em className="italic text-[#67758F]">{children}</em>
    ),
    // Маркированный список
    ul: ({ children }) => (
      <ul className="font-['Montserrat'] text-[14px] text-[#415170] mb-[10px] ml-[20px] space-y-[4px]">
        {children}
      </ul>
    ),
    // Нумерованный список
    ol: ({ children }) => (
      <ol className="font-['Montserrat'] text-[14px] text-[#415170] mb-[10px] ml-[20px] space-y-[4px] list-decimal">
        {children}
      </ol>
    ),
    // Элемент списка
    li: ({ children }) => (
      <li className="font-['Montserrat'] text-[14px] text-[#415170] leading-[1.6] ml-[4px]">
        {children}
      </li>
    ),
    // Горизонтальная линия
    hr: () => (
      <hr className="my-[16px] border-0 border-t border-[#EFF6FF]" />
    ),
    // Блок кода (если будет использоваться)
    code: ({ children, className }) => {
      const isInline = !className;
      if (isInline) {
        return (
          <code className="font-['Courier'] text-[13px] bg-[#F3F7FF] text-[#415170] px-[6px] py-[2px] rounded-[4px]">
            {children}
          </code>
        );
      }
      return (
        <code className="block font-['Courier'] text-[13px] bg-[#F3F7FF] text-[#415170] p-[12px] rounded-[8px] mb-[10px] overflow-x-auto">
          {children}
        </code>
      );
    },
    // Цитата (если будет использоваться)
    blockquote: ({ children }) => (
      <blockquote className="border-l-[3px] border-[#0177FB] pl-[16px] py-[4px] my-[10px] text-[#67758F] italic">
        {children}
      </blockquote>
    ),
    // Таблица
    table: ({ children }) => (
      <div className="my-[16px] overflow-x-auto">
        <table className="max-w-full border-collapse border border-[#EFF6FF] rounded-[8px]" style={{ tableLayout: 'fixed', width: 'fit-content' }}>
          {children}
        </table>
      </div>
    ),
    // Заголовок таблицы
    thead: ({ children }) => (
      <thead>{children}</thead>
    ),
    // Тело таблицы
    tbody: ({ children }) => (
      <tbody>{children}</tbody>
    ),
    // Строка таблицы
    tr: ({ children }) => (
      <tr className="border-b border-[#EFF6FF] last:border-b-0">{children}</tr>
    ),
    // Ячейка заголовка таблицы
    th: ({ children }) => (
      <th className="w-[150px] font-['Montserrat'] text-[13px] font-semibold text-[#415170] bg-[#F3F7FF] px-[12px] py-[10px] text-left border-r border-[#EFF6FF] last:border-r-0 break-words">
        {children}
      </th>
    ),
    // Ячейка таблицы
    td: ({ children }) => (
      <td className="w-[150px] font-['Montserrat'] text-[13px] text-[#415170] bg-white px-[12px] py-[10px] text-left border-r border-[#EFF6FF] last:border-r-0 break-words">
        {children}
      </td>
    ),
  };

  return (
    <div className="markdown-content">
      <ReactMarkdown components={components} remarkPlugins={[remarkGfm]}>
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownRenderer;

