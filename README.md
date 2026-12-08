# Лабораторна робота № 6 — сервіс скорочення посилань

Express.js 5 + PostgreSQL (pg-promise) у Docker. API описане в `openapi.yaml`
(design-first), документація Swagger UI будується з цього ж файлу.

## Запуск з нуля

Потрібні Docker і Docker Compose v2.

```bash
git clone https://github.com/hlxwmw/lab6.git
cd lab6
cp .env.sample .env          # і змініть POSTGRES_PASSWORD у .env
docker compose up --build
```

Після запуску:

| Адреса | Що там |
|---|---|
| http://localhost:8080/docs | Swagger UI |
| http://localhost:8080/health | стан сервера і бази |
| http://localhost:8080/api/links | API посилань |
| http://localhost:8080/{code} | перехід за коротким посиланням |

Зупинка: `docker compose down` (дані зберігаються в томі `pgdata`).
Повне видалення разом із даними: `docker compose down --volumes`.

## Структура

```
compose.yaml, Dockerfile   контейнери app і db
db/init.sql                таблиця links (виконується при першому запуску бази)
openapi.yaml               специфікація API — єдине джерело правди
src/server.js              запуск HTTP-сервера
src/app.js                 middleware і порядок маршрутів
src/routes/links.js        /api/links
src/routes/redirect.js     /{code}
src/linksRepo.js           SQL-запити (pg-promise)
src/validation.js          перевірка вхідних даних
src/errors.js              формат помилок {error, message}
src/docs.js                Swagger UI з openapi.yaml
test.txt                   команди curl для перевірки
```

## Запуск без Docker (для розробки)

Потрібна локальна PostgreSQL з таблицею з `db/init.sql`.
У `.env` залиште `DB_HOST=localhost`, потім:

```bash
npm install
npm run dev
```

Перевірка специфікації: `npm run lint:api`.
