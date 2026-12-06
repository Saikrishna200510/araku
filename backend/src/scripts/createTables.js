import { CreateTableCommand, ListTablesCommand } from '@aws-sdk/client-dynamodb';
import { dynamoClient } from '../config/aws.js';
import { env } from '../config/env.js';
import { TABLES } from '../models/tables.js';

async function createAllTables() {
  const existing = await dynamoClient.send(new ListTablesCommand({}));
  const existingSet = new Set(existing.TableNames || []);

  for (const meta of Object.values(TABLES)) {
    const tableName = `${env.dynamoPrefix}${meta.name}`;
    if (existingSet.has(tableName)) {
      console.log(`✓ Exists: ${tableName}`);
      continue;
    }

    await dynamoClient.send(
      new CreateTableCommand({
        TableName: tableName,
        AttributeDefinitions: [{ AttributeName: meta.pk, AttributeType: 'S' }],
        KeySchema: [{ AttributeName: meta.pk, KeyType: 'HASH' }],
        BillingMode: 'PAY_PER_REQUEST',
      })
    );
    console.log(`+ Created DynamoDB Table: ${tableName} (PK: ${meta.pk})`);
  }
}

createAllTables()
  .then(() => {
    console.log('All DynamoDB tables are ready!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Failed creating DynamoDB tables:', err);
    process.exit(1);
  });
