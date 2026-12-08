import dotenv from 'dotenv';

// Читає .env (якщо він є) у process.env. Уже задані змінні оточення
// (наприклад, з compose.yaml) не перезаписуються.
dotenv.config({ quiet: true });

function required(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`Не задано змінну оточення ${name}. Скопіюйте .env.sample у .env.`);
    process.exit(1);
  }
  return value;
}

const port = Number(process.env.PORT ?? 8080);

export const config = {
  port,
  // без кінцевого "/", щоб коротка адреса мала вигляд BASE_URL + "/" + code
  baseUrl: (process.env.BASE_URL ?? `http://localhost:${port}`).replace(/\/+$/, ''),
  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    database: required('POSTGRES_DB'),
    user: required('POSTGRES_USER'),
    password: required('POSTGRES_PASSWORD'),
  },
};
