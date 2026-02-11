#!/bin/bash

# Скрипт для автоматической миграции console.* на logger.*
# 
# Использование:
#   chmod +x scripts/migrate-to-logger.sh
#   ./scripts/migrate-to-logger.sh

set -e

echo "🚀 Начинаем миграцию console.* на logger.*"
echo ""

# Цвета для вывода
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Счетчики
FILES_UPDATED=0
TOTAL_REPLACEMENTS=0

# Проверяем наличие необходимых инструментов
if ! command -v perl &> /dev/null; then
    echo -e "${RED}❌ Ошибка: perl не найден${NC}"
    exit 1
fi

# Функция для замены в файле
migrate_file() {
    local file="$1"
    local replacements=0
    
    # Проверяем, есть ли в файле console.*
    if ! grep -q "console\.\(log\|error\|warn\|debug\|info\)" "$file"; then
        return 0
    fi
    
    # Проверяем, есть ли уже импорт logger
    local has_logger_import=$(grep -c "import.*logger.*from.*utils/logger" "$file" || true)
    
    # Считаем количество замен
    local log_count=$(grep -o "console\.log" "$file" | wc -l | tr -d ' ')
    local error_count=$(grep -o "console\.error" "$file" | wc -l | tr -d ' ')
    local warn_count=$(grep -o "console\.warn" "$file" | wc -l | tr -d ' ')
    local debug_count=$(grep -o "console\.debug" "$file" | wc -l | tr -d ' ')
    local info_count=$(grep -o "console\.info" "$file" | wc -l | tr -d ' ')
    
    replacements=$((log_count + error_count + warn_count + debug_count + info_count))
    
    if [ "$replacements" -eq 0 ]; then
        return 0
    fi
    
    echo -e "${YELLOW}📝 Обрабатываем: $file${NC}"
    echo "   Найдено замен: $replacements"
    
    # Создаем резервную копию
    cp "$file" "$file.bak"
    
    # Выполняем замены
    perl -i -pe 's/console\.log/logger.log/g' "$file"
    perl -i -pe 's/console\.error/logger.error/g' "$file"
    perl -i -pe 's/console\.warn/logger.warn/g' "$file"
    perl -i -pe 's/console\.debug/logger.debug/g' "$file"
    perl -i -pe 's/console\.info/logger.info/g' "$file"
    
    # Добавляем импорт logger если его нет
    if [ "$has_logger_import" -eq 0 ]; then
        # Находим последний импорт и добавляем после него
        # Ищем строку с import и utils
        if grep -q "import.*from.*\.\.\/utils\/" "$file"; then
            # Есть импорты из utils, добавляем рядом
            perl -i -pe 'if (/^import.*from\s+["\x27]\.\.\/utils\// && !$logger_added) { $_ .= "import { logger } from \"../utils/logger\";\n"; $logger_added = 1; }' "$file"
        elif grep -q "^import.*from" "$file"; then
            # Есть любые импорты, добавляем после первого блока
            awk '/^import/ && !added { print; print "import { logger } from \"../utils/logger\";"; added=1; next } 1' "$file" > "$file.tmp" && mv "$file.tmp" "$file"
        else
            # Нет импортов, добавляем в начало файла
            echo 'import { logger } from "../utils/logger";' | cat - "$file" > "$file.tmp" && mv "$file.tmp" "$file"
        fi
        echo "   ✅ Добавлен импорт logger"
    fi
    
    FILES_UPDATED=$((FILES_UPDATED + 1))
    TOTAL_REPLACEMENTS=$((TOTAL_REPLACEMENTS + replacements))
    
    echo -e "${GREEN}   ✓ Обновлено${NC}"
    echo ""
}

# Экспортируем функцию для использования в find
export -f migrate_file
export FILES_UPDATED
export TOTAL_REPLACEMENTS
export GREEN
export YELLOW
export RED
export NC

# Находим все .ts и .tsx файлы в src/ (кроме logger.ts)
echo "🔍 Поиск файлов для миграции..."
echo ""

# Обрабатываем файлы
while IFS= read -r -d '' file; do
    migrate_file "$file"
done < <(find src -type f \( -name "*.ts" -o -name "*.tsx" \) ! -name "logger.ts" ! -path "*/node_modules/*" -print0)

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "${GREEN}✅ Миграция завершена!${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📊 Статистика:"
echo "   Обновлено файлов: $FILES_UPDATED"
echo "   Всего замен: $TOTAL_REPLACEMENTS"
echo ""
echo "💾 Резервные копии сохранены с расширением .bak"
echo "   Для удаления: find src -name '*.bak' -delete"
echo ""
echo "🔍 Рекомендуется проверить изменения:"
echo "   git diff src/"
echo ""
echo "🧪 Проверьте приложение:"
echo "   npm run dev"
echo ""
