/**
 * AWS Lambda Trigger: S3 PutObject Media Processor
 * Processes uploaded Araku trip photos/videos, records object metadata & size
 * in DynamoDB, and emits processing status.
 */
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE_PREFIX = process.env.DYNAMODB_TABLE_PREFIX || 'ArakuAdventure2026_';

export const handler = async (event) => {
  const results = [];
  for (const record of event.Records || []) {
    const bucket = record.s3?.bucket?.name;
    const key = decodeURIComponent((record.s3?.object?.key || '').replace(/\+/g, ' '));
    const size = record.s3?.object?.size || 0;
    const isVideo = key.includes('/videos/');

    const item = {
      logId: `s3-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      actor: 'AWS-Lambda-MediaProcessor',
      action: `Processed ${isVideo ? 'video' : 'photo'} upload: s3://${bucket}/${key} (${Math.round(size / 1024)} KB)`,
      createdAt: new Date().toISOString(),
    };

    await ddb.send(
      new PutCommand({
        TableName: `${TABLE_PREFIX}ActivityLogs`,
        Item: item,
      })
    );
    results.push(item);
  }

  return { statusCode: 200, processed: results.length };
};
