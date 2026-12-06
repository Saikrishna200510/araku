import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  GetCommand,
  PutCommand,
  ScanCommand,
  DeleteCommand,
} from '@aws-sdk/lib-dynamodb';
import { env } from './env.js';
import { docClient } from './aws.js';
import { TABLES } from '../models/tables.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'araku-db.json');

let memoryStore = null;

function ensureLocalStore() {
  if (memoryStore) return memoryStore;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      memoryStore = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    } catch {
      memoryStore = {};
    }
  } else {
    memoryStore = {};
  }
  for (const key of Object.keys(TABLES)) {
    if (!Array.isArray(memoryStore[key])) {
      memoryStore[key] = [];
    }
  }
  return memoryStore;
}

function flushLocalStore() {
  if (!memoryStore) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(memoryStore, null, 2));
  fs.renameSync(tmpFile, DB_FILE);
}

function getTableMeta(tableName) {
  const meta = TABLES[tableName];
  if (!meta) throw new Error(`Unknown table: ${tableName}`);
  return {
    ...meta,
    fullName: `${env.dynamoPrefix}${meta.name}`,
  };
}

export const db = {
  async list(tableName) {
    if (env.useDynamoDB) {
      const { fullName } = getTableMeta(tableName);
      const items = [];
      let ExclusiveStartKey;
      do {
        const res = await docClient.send(
          new ScanCommand({ TableName: fullName, ExclusiveStartKey })
        );
        if (res.Items) items.push(...res.Items);
        ExclusiveStartKey = res.LastEvaluatedKey;
      } while (ExclusiveStartKey);
      return items;
    }
    const store = ensureLocalStore();
    return [...(store[tableName] || [])];
  },

  async get(tableName, id) {
    const { fullName, pk } = getTableMeta(tableName);
    if (env.useDynamoDB) {
      const res = await docClient.send(
        new GetCommand({ TableName: fullName, Key: { [pk]: id } })
      );
      return res.Item || null;
    }
    const store = ensureLocalStore();
    return (store[tableName] || []).find((item) => item[pk] === id) || null;
  },

  async findBy(tableName, predicate) {
    const items = await this.list(tableName);
    return items.filter(predicate);
  },

  async findOne(tableName, predicate) {
    const items = await this.list(tableName);
    return items.find(predicate) || null;
  },

  async put(tableName, item) {
    const { fullName, pk } = getTableMeta(tableName);
    if (!item[pk]) {
      throw new Error(`Missing primary key "${pk}" for table ${tableName}`);
    }
    if (env.useDynamoDB) {
      await docClient.send(new PutCommand({ TableName: fullName, Item: item }));
      return item;
    }
    const store = ensureLocalStore();
    const list = store[tableName];
    const idx = list.findIndex((x) => x[pk] === item[pk]);
    if (idx >= 0) {
      list[idx] = item;
    } else {
      list.push(item);
    }
    flushLocalStore();
    return item;
  },

  async update(tableName, id, updates) {
    const existing = await this.get(tableName, id);
    if (!existing) return null;
    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.put(tableName, updated);
  },

  async delete(tableName, id) {
    const { fullName, pk } = getTableMeta(tableName);
    if (env.useDynamoDB) {
      await docClient.send(
        new DeleteCommand({ TableName: fullName, Key: { [pk]: id } })
      );
      return true;
    }
    const store = ensureLocalStore();
    const before = store[tableName].length;
    store[tableName] = store[tableName].filter((item) => item[pk] !== id);
    if (store[tableName].length !== before) {
      flushLocalStore();
      return true;
    }
    return false;
  },

  async isTableEmpty(tableName) {
    const items = await this.list(tableName);
    return items.length === 0;
  },
};
