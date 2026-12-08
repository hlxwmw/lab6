import { randomInt } from 'node:crypto';
import { db } from './db.js';
import { config } from './config.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const CODE_LENGTH = 7;
const MAX_ATTEMPTS = 5;
const UNIQUE_VIOLATION = '23505';

const COLUMNS = 'code, url, clicks, created_at, updated_at';

// Рядок таблиці -> об'єкт Link з API
function toLink(row) {
  return {
    code: row.code,
    shortUrl: `${config.baseUrl}/${row.code}`,
    url: row.url,
    // pg повертає BIGINT як рядок, щоб не втратити точність
    clicks: Number(row.clicks),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Випадковий код з 62 символів; crypto.randomInt дає рівномірний розподіл
export function generateCode() {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return code;
}

export async function findByCode(code) {
  const row = await db.oneOrNone(`SELECT ${COLUMNS} FROM links WHERE code = $1`, [code]);
  return row && toLink(row);
}

// Найстаріше посилання на цю адресу (для повторного скорочення)
export async function findByUrl(url) {
  const row = await db.oneOrNone(
    `SELECT ${COLUMNS} FROM links WHERE url = $1 ORDER BY id LIMIT 1`, [url]);
  return row && toLink(row);
}

async function insert(code, url) {
  const row = await db.one(
    `INSERT INTO links (code, url) VALUES ($1, $2) RETURNING ${COLUMNS}`, [code, url]);
  return toLink(row);
}

// Вставка з власним alias: null, якщо такий код уже є
export async function createWithAlias(alias, url) {
  try {
    return await insert(alias, url);
  } catch (err) {
    if (err.code === UNIQUE_VIOLATION) return null;
    throw err;
  }
}

// Вставка зі згенерованим кодом. Унікальність гарантує обмеження UNIQUE у базі:
// при збігу генеруємо новий код і пробуємо ще раз
export async function createWithGeneratedCode(url) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await insert(generateCode(), url);
    } catch (err) {
      if (err.code !== UNIQUE_VIOLATION) throw err;
    }
  }
  throw new Error(`Не вдалося згенерувати унікальний код за ${MAX_ATTEMPTS} спроб`);
}

export async function list(limit, offset) {
  // обидва запити в одному з'єднанні
  return db.task(async (t) => {
    const { total } = await t.one('SELECT count(*)::int AS total FROM links');
    const rows = await t.any(
      `SELECT ${COLUMNS} FROM links ORDER BY created_at DESC, id DESC LIMIT $1 OFFSET $2`,
      [limit, offset]);
    return { items: rows.map(toLink), total, limit, offset };
  });
}

// Змінює лише url; updated_at оновлюється, clicks і created_at — ні
export async function updateUrl(code, url) {
  const row = await db.oneOrNone(
    `UPDATE links SET url = $2, updated_at = now() WHERE code = $1 RETURNING ${COLUMNS}`,
    [code, url]);
  return row && toLink(row);
}

// true, якщо рядок було видалено
export async function remove(code) {
  const deleted = await db.result('DELETE FROM links WHERE code = $1', [code], (r) => r.rowCount);
  return deleted > 0;
}

// Атомарно збільшує лічильник і повертає адресу (null, якщо коду немає).
// Один UPDATE замість SELECT + UPDATE: паралельні переходи не губляться
export async function registerClick(code) {
  const row = await db.oneOrNone(
    'UPDATE links SET clicks = clicks + 1 WHERE code = $1 RETURNING url', [code]);
  return row?.url ?? null;
}
