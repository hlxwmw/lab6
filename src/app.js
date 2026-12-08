import express from 'express';
import { pingDb } from './db.js';

export const app = express();

// не розкриваємо, на якому фреймворку працює сервер
app.disable('x-powered-by');

// Перевірка стану сервера та з'єднання з базою
app.get('/health', async (req, res) => {
  try {
    await pingDb();
    res.json({ status: 'ok', database: 'up' });
  } catch {
    res.status(503).json({ status: 'error', database: 'down' });
  }
});
