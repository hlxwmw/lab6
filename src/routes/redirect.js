import { Router } from 'express';
import * as repo from '../linksRepo.js';
import { notFound } from '../errors.js';
import { isValidCode } from '../validation.js';

export const redirectRouter = Router();

// GET /:code — перехід за коротким посиланням
redirectRouter.get('/:code', async (req, res) => {
  const { code } = req.params;
  if (!isValidCode(code)) throw notFound(code);

  // Express автоматично обробляє HEAD тим самим маршрутом. HEAD надсилають
  // боти й програми попереднього перегляду, тому перехід не рахуємо
  const url = req.method === 'HEAD'
    ? (await repo.findByCode(code))?.url
    : await repo.registerClick(code);
  if (!url) throw notFound(code);

  // 302 + no-store: браузер не запам'ятовує перенаправлення,
  // тож кожен наступний перехід знову дійде до сервера й буде підрахований
  res.set('Cache-Control', 'no-store');
  res.redirect(302, url);
});
