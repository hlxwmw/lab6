// Помилка, що має HTTP-код і машинний код для поля "error" відповіді
export class ApiError extends Error {
  constructor(status, error, message) {
    super(message);
    this.status = status;
    this.error = error;
  }
}

export const notFound = (code) =>
  new ApiError(404, 'NOT_FOUND', `Посилання "${code}" не знайдено`);

export const validationError = (message) =>
  new ApiError(400, 'VALIDATION_ERROR', message);

// Коди помилок драйвера pg, що означають недоступність бази
const DB_DOWN_CODES = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ETIMEDOUT', 'ECONNRESET', '57P01', '57P03']);

function isDbUnavailable(err) {
  // pg не задає code для обриву з'єднання і таймауту підключення — лише текст
  return DB_DOWN_CODES.has(err.code)
    || /Connection terminated|timeout exceeded when trying to connect/i.test(err.message ?? '');
}

// Єдиний обробник помилок: усі відповіді з помилкою мають формат {error, message}
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let apiError;

  if (err instanceof ApiError) {
    apiError = err;
  } else if (err.type === 'entity.parse.failed') {
    // express.json() не зміг розібрати тіло
    apiError = new ApiError(400, 'INVALID_JSON', 'Тіло запиту не є коректним JSON');
  } else if (err.type === 'entity.too.large') {
    apiError = new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Тіло запиту не може перевищувати 10 КБ');
  } else if (isDbUnavailable(err)) {
    console.error('База даних недоступна:', err.message);
    apiError = new ApiError(503, 'DATABASE_UNAVAILABLE', 'База даних тимчасово недоступна');
  } else {
    console.error(err);
    apiError = new ApiError(500, 'INTERNAL_ERROR', 'Внутрішня помилка сервера');
  }

  if (res.headersSent) return next(err);
  res.status(apiError.status).json({ error: apiError.error, message: apiError.message });
}
