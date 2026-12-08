import { config } from './config.js';
import { app } from './app.js';
import { pingDb } from './db.js';

const server = app.listen(config.port, (err) => {
  if (err) {
    console.error(`Не вдалося запустити сервер на порту ${config.port}: ${err.message}`);
    process.exit(1);
  }
  console.log(`Сервер працює: ${config.baseUrl}`);
});

// Сервер стартує навіть без бази (тоді /health відповідає 503),
// але в лог одразу пишемо стан з'єднання
try {
  await pingDb();
  console.log(`Підключено до PostgreSQL: ${config.db.host}:${config.db.port}/${config.db.database}`);
} catch (err) {
  console.error(`База даних недоступна: ${err.message}`);
}

// Коректне завершення: docker compose stop надсилає SIGTERM
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    console.log(`Отримано ${signal}, сервер зупиняється`);
    server.close(() => process.exit(0));
  });
}
