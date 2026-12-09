import { Router } from 'express';
import { roleAdController } from '../controllers/roleAd.controller';

/** Public live role ads for the website job feed. */
const roleAdPublicRouter = Router();

roleAdPublicRouter.get('/', (req, res, next) => {
  void roleAdController.listLive(req, res, next);
});

export default roleAdPublicRouter;
