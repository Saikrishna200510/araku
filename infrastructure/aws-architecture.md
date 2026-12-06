# AWS Cloud Architecture & Production Deployment Guide

## 1. Architecture Overview
- **Frontend (SPA):** React + Vite + Tailwind built into `frontend/dist/`, stored in **AWS S3** and served globally over HTTPS via **AWS CloudFront**.
- **Backend (REST + Socket.IO):** Node.js + Express + Socket.IO running on **AWS EC2** (Amazon Linux 2023 / Ubuntu 24.04) managed by **PM2** behind **Nginx** reverse proxy.
- **Database:** **AWS DynamoDB** (18+ on-demand PAY_PER_REQUEST tables created via `backend/src/scripts/createTables.js`).
- **Media Storage:** Private/Public **AWS S3** bucket using **Presigned PUT URLs** (`@aws-sdk/s3-request-presigner`) so browsers/mobile cameras upload directly to S3 without exposing AWS credentials to the frontend.
- **Serverless Processing:** **AWS Lambda** (`infrastructure/lambda/mediaProcessor.js`) triggered by S3 `ObjectCreated:*` events to audit and catalog uploaded trip photos/videos.
- **Authentication:** **AWS Cognito** User Pool with Email/Password and Google Identity Provider federation, verified by backend JWKS (`jwks-rsa`).
- **Domain & SSL:** **AWS Route 53** (`A` Alias record to CloudFront for `araku2026.yourdomain.com`, and `A` record to EC2 Elastic IP for `api.araku2026.yourdomain.com`) + **AWS Certificate Manager (ACM)** in `us-east-1` for CloudFront HTTPS + Let's Encrypt Certbot on EC2 Nginx.

## 2. Step-by-Step Deployment
1. **Deploy CloudFormation Stack**
   ```bash
   aws cloudformation deploy \
     --template-file infrastructure/cloudformation-template.yaml \
     --stack-name araku-adventure-2026 \
     --region ap-south-1
   ```
2. **Create All DynamoDB Tables**
   ```bash
   cd backend && cp .env.example .env
   # Set USE_DYNAMODB=true, USE_S3=true, S3_BUCKET_NAME, COGNITO_USER_POOL_ID
   npm run db:create-tables
   ```
3. **Configure EC2 Backend + Nginx + SSL**
   - Attach an IAM Instance Profile with DynamoDB & S3 permissions to EC2 (no static keys needed!).
   - Copy `infrastructure/nginx/araku-api.conf` to `/etc/nginx/sites-available/araku-api` and run `sudo certbot --nginx -d api.araku2026.yourdomain.com`.
   - Run `./infrastructure/scripts/deploy-backend.sh`.
4. **Deploy Frontend to S3 + CloudFront**
   - Set `VITE_API_BASE_URL=https://api.araku2026.yourdomain.com` in `frontend/.env`.
   - Run `S3_FRONTEND_BUCKET=... CLOUDFRONT_DIST_ID=... ./infrastructure/scripts/deploy-frontend.sh`.
