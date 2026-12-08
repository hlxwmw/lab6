import express from 'express';
import { pingDb } from './db.js';
import { docsRouter } from './docs.js';
import { ApiError, errorHandler } from './errors.js';
import { linksRouter } from './routes/links.js';
import { redirectRouter } from './routes/redirect.js';

export const app = express();

// не розкриваємо, на якому фреймворку працює сервер
app.disable('x-powered-by');

// Порядок важливий: спершу службові шляхи й API, і лише в кінці
// маршрут "/:code", який інакше перехопив би /docs чи /health

// Інтерактивна документація, побудована з openapi.yaml
app.use('/docs', docsRouter);

// Перевірка стану сервера та з'єднання з базою
app.get('/health', async (req, res) => {
  try {
    await pingDb();
    res.json({ status: 'ok', database: 'up' });
  } catch {
    res.status(503).json({ status: 'error', database: 'down' });
  }
});

// API керування посиланнями
app.use('/api/links', linksRouter);

// Перехід за коротким посиланням — обов'язково після всіх інших шляхів
app.use('/', redirectRouter);

// Невідомий шлях — та сама структура помилки, що й скрізь
app.use((req, res, next) => {
  next(new ApiError(404, 'NOT_FOUND', `Шлях ${req.method} ${req.path} не існує`));
});

app.use(errorHandler);
