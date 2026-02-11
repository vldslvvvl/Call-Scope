#!/bin/bash

# Скрипт для проверки хардкоженных URL в проекте
# Использование: ./scripts/check-hardcoded-urls.sh

echo "🔍 Проверка хардкоженных API URL в проекте..."
echo ""

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Счетчик найденных проблем
ISSUES_FOUND=0

# Проверяем наличие https://api.rechka.ai в fetch запросах
echo "Проверка fetch запросов с хардкоженными URL..."
FETCH_RESULTS=$(grep -r "fetch.*https://api\.rechka\.ai" src/ 2>/dev/null || true)

if [ -n "$FETCH_RESULTS" ]; then
  echo -e "${RED}✗ Найдены хардкоженные URL в fetch запросах:${NC}"
  echo "$FETCH_RESULTS"
  ISSUES_FOUND=$((ISSUES_FOUND + 1))
else
  echo -e "${GREEN}✓ Хардкоженные URL в fetch не найдены${NC}"
fi

echo ""

# Проверяем наличие https://api.rechka.ai в константах
echo "Проверка констант с хардкоженными URL..."
CONST_RESULTS=$(grep -r "const.*https://api\.rechka\.ai" src/ --exclude-dir=config --exclude="*.bak" | grep -v "://" 2>/dev/null || true)

if [ -n "$CONST_RESULTS" ]; then
  echo -e "${RED}✗ Найдены хардкоженные URL в константах:${NC}"
  echo "$CONST_RESULTS"
  ISSUES_FOUND=$((ISSUES_FOUND + 1))
else
  echo -e "${GREEN}✓ Хардкоженные URL в константах не найдены${NC}"
fi

echo ""

# Проверяем использование apiUrls
echo "Проверка использования динамической конфигурации..."
API_URLS_USAGE=$(grep -r "apiUrls\." src/ 2>/dev/null || true)

if [ -n "$API_URLS_USAGE" ]; then
  USAGE_COUNT=$(echo "$API_URLS_USAGE" | wc -l)
  echo -e "${GREEN}✓ Найдено использований apiUrls: $USAGE_COUNT${NC}"
else
  echo -e "${YELLOW}⚠ Использования apiUrls не найдено${NC}"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

if [ $ISSUES_FOUND -eq 0 ]; then
  echo -e "${GREEN}✅ Все проверки пройдены! Хардкод не найден.${NC}"
  exit 0
else
  echo -e "${RED}❌ Найдено проблем: $ISSUES_FOUND${NC}"
  echo -e "${YELLOW}Пожалуйста, замените хардкоженные URL на использование apiUrls из config/env.ts${NC}"
  exit 1
fi

