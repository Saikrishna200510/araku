import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { S3Client } from '@aws-sdk/client-s3';
import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import { env } from './env.js';

const awsConfig = {
  region: env.awsRegion,
};

if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
  awsConfig.credentials = {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  };
}

const ddbClientConfig = { ...awsConfig };
if (env.dynamoEndpoint) {
  ddbClientConfig.endpoint = env.dynamoEndpoint;
}

export const dynamoClient = new DynamoDBClient(ddbClientConfig);
export const docClient = DynamoDBDocumentClient.from(dynamoClient, {
  marshallOptions: { removeUndefinedValues: true },
});

export const s3Client = new S3Client(awsConfig);
export const cognitoClient = new CognitoIdentityProviderClient(awsConfig);
