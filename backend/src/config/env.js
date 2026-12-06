import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT || 5001),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  useDynamoDB: process.env.USE_DYNAMODB === 'true',
  dynamoPrefix: process.env.DYNAMODB_TABLE_PREFIX || 'ArakuAdventure2026_',
  dynamoEndpoint: process.env.DYNAMODB_ENDPOINT || '',
  useS3: process.env.USE_S3 === 'true',
  s3Bucket: process.env.S3_BUCKET_NAME || 'araku-adventure-2026-media',
  cloudFrontDomain: process.env.S3_CLOUDFRONT_DOMAIN || '',
  awsRegion: process.env.AWS_REGION || 'ap-south-1',
  jwtSecret: process.env.JWT_SECRET || 'araku_adventure_2026_local_dev_secret',
  useCognito: process.env.USE_COGNITO === 'true',
  cognitoPoolId: process.env.COGNITO_USER_POOL_ID || '',
  cognitoClientId: process.env.COGNITO_CLIENT_ID || '',
  cognitoDomain: process.env.COGNITO_DOMAIN || '',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  inviteCode: process.env.PRIVATE_GROUP_INVITE_CODE || 'ARAKU2026',
};
