#!/bin/bash
# Smoke test script for Nexus platform
set -e

BASE_URL="${1:-http://localhost:3000}"
PASS=0
FAIL=0

test_endpoint() {
  local method="$1"
  local url="$2"
  local data="$3"
  local expected_status="$4"
  local desc="$5"
  local extra_headers="$6"

  if [[ -n "$data" ]]; then
    response=$(curl -s -w "\n%{http_code}" -X "$method" "$url" \
      -H "Content-Type: application/json" \
      $extra_headers \
      -d "$data" 2>&1)
  else
    response=$(curl -s -w "\n%{http_code}" -X "$method" "$url" \
      $extra_headers 2>&1)
  fi

  status=$(echo "$response" | tail -n1)
  body=$(echo "$response" | sed '$d')

  if [[ "$status" == "$expected_status" ]]; then
    echo "  PASS: $desc (HTTP $status)"
    PASS=$((PASS + 1))
  else
    echo "  FAIL: $desc (expected $expected_status, got $status)"
    echo "    Response: $body"
    FAIL=$((FAIL + 1))
  fi

  echo "$body"
}

echo "=== Nexus Platform Smoke Test ==="
echo "Base URL: $BASE_URL"
echo ""

# 1. Health check
echo "--- Health Checks ---"
test_endpoint GET "$BASE_URL/health" "" 200 "API Gateway health"

# 2. Register
echo ""
echo "--- Auth Flow ---"
REGISTER_RESULT=$(test_endpoint POST "$BASE_URL/api/v1/auth/register" \
  '{"email":"admin@nexus.dev","password":"password123","name":"Admin User"}' \
  201 "Register user")

ACCESS_TOKEN=$(echo "$REGISTER_RESULT" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)

if [[ -z "$ACCESS_TOKEN" ]]; then
  # Try login if already registered
  LOGIN_RESULT=$(test_endpoint POST "$BASE_URL/api/v1/auth/login" \
    '{"email":"admin@nexus.dev","password":"password123"}' \
    200 "Login user")
  ACCESS_TOKEN=$(echo "$LOGIN_RESULT" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)
fi

echo "Token: ${ACCESS_TOKEN:0:20}..."

# 3. Create tenant
echo ""
echo "--- Tenant Operations ---"
test_endpoint POST "$BASE_URL/api/v1/tenants" \
  '{"name":"Test Tenant","slug":"test-tenant","description":"Smoke test tenant"}' \
  201 "Create tenant" "-H \"Authorization: Bearer $ACCESS_TOKEN\""

# 4. List templates
echo ""
echo "--- Template Operations ---"
test_endpoint GET "$BASE_URL/api/v1/templates" "" 200 \
  "List templates" "-H \"Authorization: Bearer $ACCESS_TOKEN\""

echo ""
echo "=== Results: $PASS passed, $FAIL failed ==="
exit $FAIL
