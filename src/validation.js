import { config } from './config.js';
import { ApiError, validationError } from './errors.js';

// Формат короткого коду (і згенерованого, і alias)
export const CODE_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;

// Шляхи, які вже зайняті сервером. Express порівнює шляхи без урахування
// регістру, тому alias "Docs" теж конфліктував би з /docs
const RESERVED = new Set(['api', 'docs', 'health']);

const MAX_URL_LENGTH = 2048;
const serviceHost = new URL(config.baseUrl).host;

export function isValidCode(code) {
  return CODE_PATTERN.test(code);
}

export function isReserved(code) {
  return RESERVED.has(code.toLowerCase());
}

// Перевіряє цільову адресу й повертає її нормалізований вигляд
export function parseTargetUrl(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw validationError('Поле "url" обов\'язкове і має бути рядком');
  }
  if (value.length > MAX_URL_LENGTH) {
    throw validationError(`Поле "url" не може бути довшим за ${MAX_URL_LENGTH} символів`);
  }

  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw validationError('Поле "url" має бути абсолютною адресою http або https');
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw validationError('Дозволені лише адреси зі схемою http або https');
  }
  // доменне ім'я з крапкою (example.com) або IPv6-адреса в дужках
  if (!url.hostname.includes('.') && !url.hostname.startsWith('[')) {
    throw validationError('Адреса має містити доменне ім\'я, наприклад https://example.com');
  }
  // http://google.com@evil.com виглядає як google.com, але веде на evil.com
  if (url.username || url.password) {
    throw validationError('Адреса не може містити ім\'я користувача чи пароль');
  }
  // посилання на сам сервіс створило б ланцюжки й нескінченні перенаправлення
  if (url.host === serviceHost) {
    throw validationError('Не можна скорочувати адреси самого сервісу');
  }

  const normalized = url.href;
  if (normalized.length > MAX_URL_LENGTH) {
    throw validationError(`Поле "url" не може бути довшим за ${MAX_URL_LENGTH} символів`);
  }
  return normalized;
}

// Тіло має бути JSON-об'єктом лише з дозволеними полями
function checkObject(body, allowed) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw validationError('Тіло запиту має бути JSON-об\'єктом');
  }
  const extra = Object.keys(body).filter((key) => !allowed.includes(key));
  if (extra.length > 0) {
    throw validationError(`Недозволені поля: ${extra.join(', ')}. Дозволено: ${allowed.join(', ')}`);
  }
}

export function parseCreateBody(body) {
  checkObject(body, ['url', 'alias']);
  const url = parseTargetUrl(body.url);

  if (body.alias === undefined) return { url, alias: null };

  if (typeof body.alias !== 'string' || !CODE_PATTERN.test(body.alias)) {
    throw validationError('Поле "alias" має містити 3–32 символи: латинські літери, цифри, "_" або "-"');
  }
  if (isReserved(body.alias)) {
    throw new ApiError(409, 'ALIAS_TAKEN', `Alias "${body.alias}" зарезервований сервером`);
  }
  return { url, alias: body.alias };
}

export function parseUpdateBody(body) {
  checkObject(body, ['url']);
  return { url: parseTargetUrl(body.url) };
}

// Параметр рядка запиту: ціле число в межах [min, max] або значення за замовчуванням
function intParam(query, name, { min, max, def }) {
  const raw = query[name];
  if (raw === undefined) return def;
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) {
    throw validationError(`Параметр "${name}" має бути цілим невід'ємним числом`);
  }
  const value = Number(raw);
  if (value < min || value > max) {
    throw validationError(`Параметр "${name}" має бути в межах від ${min} до ${max}`);
  }
  return value;
}

export function parsePagination(query) {
  return {
    limit: intParam(query, 'limit', { min: 1, max: 100, def: 20 }),
    offset: intParam(query, 'offset', { min: 0, max: Number.MAX_SAFE_INTEGER, def: 0 }),
  };
}

// Тіло POST/PATCH приймається лише як application/json
export function requireJson(req, res, next) {
  if (!req.is('application/json')) {
    return next(new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Тіло запиту має бути у форматі application/json'));
  }
  next();
}
