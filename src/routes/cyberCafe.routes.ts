import { Router } from 'express';
import { cyberCafeController } from '../controllers/cyberCafe.controller';
import {
  validateCyberCafeCreate,
  validateCyberCafeId,
  validateCyberCafeUpdate,
  validatePartnerClick,
} from '../middlewares/cyberCafeValidate.middleware';
import { acceptInternalKeyAsAdmin } from '../middlewares/internalKey.middleware';
import { authenticate } from '../middlewares/auth.middleware';
import { requireAdmin } from '../middlewares/adminAuth.middleware';

/** Public: which cyber cafe currently receives form-fill calls. */
const cyberCafePublicRouter = Router();

cyberCafePublicRouter.get('/current', (req, res, next) => {
  void cyberCafeController.current(req, res, next);
});

cyberCafePublicRouter.post('/click', validatePartnerClick, (req, res, next) => {
  void cyberCafeController.click(req, res, next);
});

export default cyberCafePublicRouter;

export const adminCyberCafeRouter = Router();

adminCyberCafeRouter.use(acceptInternalKeyAsAdmin, (req, res, next) => {
  if (req.admin) {
    next();
    return;
  }
  void authenticate(req, res, (error?: unknown) => {
    if (error) {
      next(error);
      return;
    }
    void requireAdmin(req, res, next);
  });
});

adminCyberCafeRouter.get('/', (req, res, next) => {
  void cyberCafeController.list(req, res, next);
});

adminCyberCafeRouter.post('/', validateCyberCafeCreate, (req, res, next) => {
  void cyberCafeController.create(req, res, next);
});

adminCyberCafeRouter.patch('/:id', validateCyberCafeId, validateCyberCafeUpdate, (req, res, next) => {
  void cyberCafeController.update(req, res, next);
});

adminCyberCafeRouter.delete('/:id', validateCyberCafeId, (req, res, next) => {
  void cyberCafeController.remove(req, res, next);
});
