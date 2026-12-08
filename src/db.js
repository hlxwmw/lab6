import pgPromise from 'pg-promise';
import { config } from './config.js';

const pgp = pgPromise({
  // помилки з'єднання (наприклад, база зупинилась) лише логуються,
  // процес сервера при цьому не падає
  error(err, e) {
    if (e.cn) console.error('Помилка з\'єднання з базою:', err.message);
  },
});

// Пул з'єднань створюється одразу, але реальне з'єднання відкривається
// лише під час першого запиту
export const db = pgp({
  ...config.db,
  max: 10,
  connectionTimeoutMillis: 3000,
});

// Перевірка доступності бази для health check
export async function pingDb() {
  await db.one('SELECT 1 AS ok');
}
