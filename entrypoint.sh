#!/bin/sh

set -e

mkdir -p logs
echo "Ejecutando migraciones..."
npm run migration:run

echo "Verificando el estado de las migraciones..."
npm run migration:status

echo "Iniciando aplicacion..."
if [ "$NODE_ENV" = "develop" ] || [ "$NODE_ENV" = "development" ] || [ "$NODE_ENV" = "Develop" ]; then
  npm run start:dev
else
  npm run start
fi