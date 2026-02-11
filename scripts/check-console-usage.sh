#!/bin/bash

# Скрипт для проверки использования console.* в проекте
# 
# Использование:
#   chmod +x scripts/check-console-usage.sh
#   ./scripts/check-console-usage.sh

echo "🔍 Поиск использования console.* в проекте"
echo ""

# Цвета для вывода
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Счетчики
TOTAL_FILES=0
TOTAL_CONSOLE_CALLS=0

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "${BLUE}📊 Статистика по типам console.*${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Подсчитываем каждый тип
LOG_COUNT=$(grep -r "console\.log" src --include="*.ts" --include="*.tsx" | wc -l | tr -d ' ')
ERROR_COUNT=$(grep -r "console\.error" src --include="*.ts" --include="*.tsx" | wc -l | tr -d ' ')
WARN_COUNT=$(grep -r "console\.warn" src --include="*.ts" --include="*.tsx" | wc -l | tr -d ' ')
DEBUG_COUNT=$(grep -r "console\.debug" src --include="*.ts" --include="*.tsx" | wc -l | tr -d ' ')
INFO_COUNT=$(grep -r "console\.info" src --include="*.ts" --include="*.tsx" | wc -l | tr -d ' ')

echo "console.log:   $LOG_COUNT"
echo "console.error: $ERROR_COUNT"
echo "console.warn:  $WARN_COUNT"
echo "console.debug: $DEBUG_COUNT"
echo "console.info:  $INFO_COUNT"
echo ""

TOTAL_CONSOLE_CALLS=$((LOG_COUNT + ERROR_COUNT + WARN_COUNT + DEBUG_COUNT + INFO_COUNT))

echo -e "${YELLOW}Всего вызовов console.*: $TOTAL_CONSOLE_CALLS${NC}"
echo ""

if [ "$TOTAL_CONSOLE_CALLS" -eq 0 ]; then
    echo -e "${GREEN}✅ Отлично! В проекте не найдено использование console.*${NC}"
    echo "   Все логи переведены на logger!"
    exit 0
fi

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "${BLUE}📁 Файлы с использованием console.*${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Список файлов с количеством вызовов
while IFS= read -r file; do
    COUNT=$(grep -c "console\.\(log\|error\|warn\|debug\|info\)" "$file" || true)
    if [ "$COUNT" -gt 0 ]; then
        TOTAL_FILES=$((TOTAL_FILES + 1))
        echo -e "${YELLOW}$file${NC} - $COUNT вызовов"
        
        # Показываем примеры (первые 3 строки)
        grep -n "console\.\(log\|error\|warn\|debug\|info\)" "$file" | head -3 | while read -r line; do
            echo "  ├─ $line"
        done
        
        # Если больше 3, показываем что есть еще
        if [ "$COUNT" -gt 3 ]; then
            MORE=$((COUNT - 3))
            echo "  └─ ... и еще $MORE вызовов"
        fi
        echo ""
    fi
done < <(find src -type f \( -name "*.ts" -o -name "*.tsx" \) ! -path "*/node_modules/*")

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "${YELLOW}📊 Итого:${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Файлов с console.*: $TOTAL_FILES"
echo "Всего вызовов: $TOTAL_CONSOLE_CALLS"
echo ""
echo -e "${BLUE}💡 Для миграции запустите:${NC}"
echo "   ./scripts/migrate-to-logger.sh"
echo ""
