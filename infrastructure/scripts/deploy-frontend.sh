#!/usr/bin/env bash
set -euo pipefail

: "${S3_FRONTEND_BUCKET:?Set S3_FRONTEND_BUCKET}"
: "${CLOUDFRONT_DIST_ID:?Set CLOUDFRONT_DIST_ID}"

echo "Building Vite React Frontend..."
npm --prefix frontend install
npm --prefix frontend run build

echo "Syncing dist/ to s3://${S3_FRONTEND_BUCKET}..."
aws s3 sync frontend/dist "s3://${S3_FRONTEND_BUCKET}" --delete

echo "Invalidating CloudFront cache..."
aws cloudfront create-invalidation --distribution-id "${CLOUDFRONT_DIST_ID}" --paths "/*"

echo "Frontend deployed successfully!"
