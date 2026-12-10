import { Router, type RequestHandler } from 'express';
import type { EventController } from '../controllers/event.controller';
import { asyncHandler } from '../middleware/error.middleware';

export function createEventRouter(
  eventController: EventController,
  authenticate: RequestHandler,
  requireAdmin: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/', asyncHandler(eventController.list));
  router.get('/search', asyncHandler(eventController.search));
  router.get('/:id', asyncHandler(eventController.getById));
  router.post('/', requireAdmin, asyncHandler(eventController.create));
  router.put('/:id', requireAdmin, asyncHandler(eventController.update));
  router.delete('/:id', requireAdmin, asyncHandler(eventController.remove));

  return router;
}
