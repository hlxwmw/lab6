import express, { Router } from 'express';
import * as repo from '../linksRepo.js';
import { ApiError, notFound } from '../errors.js';
import { isValidCode, parseCreateBody, parsePagination, requireJson } from '../validation.js';

export const linksRouter = Router();

// Розбір JSON-тіла лише для API; обмеження розміру — 10 КБ
linksRouter.use(express.json({ limit: '10kb' }));

// POST /api/links — створити коротке посилання
linksRouter.post('/', requireJson, async (req, res) => {
  const { url, alias } = parseCreateBody(req.body);

  if (alias) {
    const link = await repo.createWithAlias(alias, url);
    if (!link) {
      throw new ApiError(409, 'ALIAS_TAKEN', `Alias "${alias}" уже зайнятий`);
    }
    return res.status(201).location(`/api/links/${link.code}`).json(link);
  }

  // Повторне скорочення тієї ж адреси без alias повертає наявне посилання
  const existing = await repo.findByUrl(url);
  if (existing) return res.status(200).json(existing);

  const link = await repo.createWithGeneratedCode(url);
  res.status(201).location(`/api/links/${link.code}`).json(link);
});

// GET /api/links — перелік посилань
linksRouter.get('/', async (req, res) => {
  const { limit, offset } = parsePagination(req.query);
  res.json(await repo.list(limit, offset));
});

// GET /api/links/:code — інформація про одне посилання
linksRouter.get('/:code', async (req, res) => {
  const { code } = req.params;
  // код неправильного формату не може існувати — до бази не звертаємось
  const link = isValidCode(code) ? await repo.findByCode(code) : null;
  if (!link) throw notFound(code);
  res.json(link);
});
