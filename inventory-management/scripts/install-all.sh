#!/usr/bin/env bash
set -e
echo "Installing dependencies for all services..."
SERVICES="api-gateway services/auth-service services/product-service services/inventory-service services/order-service services/supplier-service services/analytics-service services/notification-service services/file-service"
for s in $SERVICES; do
  echo "── $s ──"
  (cd "$s" && npm install)
done
echo "✅ All done"
