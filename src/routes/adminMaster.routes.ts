import { Router, type NextFunction, type Request, type Response } from 'express';
import { masterController } from '../controllers/master.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireAdmin, requirePermission } from '../middlewares/adminAuth.middleware';
import { acceptInternalKeyAsAdmin } from '../middlewares/internalKey.middleware';
import {
  validateMasterCreate,
  validateMasterIdParam,
  validateMasterListQuery,
  validateMasterMerge,
  validateMasterUpdate,
} from '../middlewares/masterValidate.middleware';
import { PERMISSIONS } from '../constants/permissions';

const router = Router();

async function authenticateUnlessInternal(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (req.admin) {
    next();
    return;
  }
  await authenticate(req, res, next);
}

async function requireAdminUnlessInternal(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (req.admin?.adminUserId === 'internal') {
    next();
    return;
  }
  await requireAdmin(req, res, next);
}

router.use(acceptInternalKeyAsAdmin, (req, res, next) => {
  void authenticateUnlessInternal(req, res, next);
}, (req, res, next) => {
  void requireAdminUnlessInternal(req, res, next);
});

router.get('/', requirePermission(PERMISSIONS.CATEGORIES_READ), validateMasterListQuery, (req, res, next) => {
  void masterController.listAdmin(req, res, next);
});

router.post('/', requirePermission(PERMISSIONS.CATEGORIES_CREATE), validateMasterCreate, (req, res, next) => {
  void masterController.create(req, res, next);
});

router.get('/:id', requirePermission(PERMISSIONS.CATEGORIES_READ), validateMasterIdParam, (req, res, next) => {
  void masterController.getById(req, res, next);
});

router.patch(
  '/:id',
  requirePermission(PERMISSIONS.CATEGORIES_UPDATE),
  validateMasterIdParam,
  validateMasterUpdate,
  (req, res, next) => {
    void masterController.update(req, res, next);
  },
);

router.post(
  '/:id/archive',
  requirePermission(PERMISSIONS.CATEGORIES_UPDATE),
  validateMasterIdParam,
  (req, res, next) => {
    void masterController.archive(req, res, next);
  },
);

router.post(
  '/:id/merge',
  requirePermission(PERMISSIONS.CATEGORIES_UPDATE),
  validateMasterIdParam,
  validateMasterMerge,
  (req, res, next) => {
    void masterController.merge(req, res, next);
  },
);

export default router;
