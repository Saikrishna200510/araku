#!/usr/bin/env bash
set -euo pipefail

echo "Installing backend production dependencies..."
npm --prefix backend install --omit=dev

echo "Creating AWS DynamoDB tables if missing..."
npm --prefix backend run db:create-tables

echo "Starting/reloading Express + Socket.IO server via PM2..."
pm2 start backend/server.js --name araku-api --update-env || pm2 reload araku-api --update-env
pm2 save

echo "Backend deployed and running!"
