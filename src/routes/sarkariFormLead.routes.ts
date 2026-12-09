import { Router } from 'express';
import { sarkariFormLeadController } from '../controllers/sarkariFormLead.controller';
import { acceptInternalKeyAsAdmin } from '../middlewares/internalKey.middleware';
import { authenticate } from '../middlewares/auth.middleware';
import { requireAdmin } from '../middlewares/adminAuth.middleware';
import {
  validateSarkariFormLeadCreate,
  validateSarkariFormLeadListQuery,
} from '../middlewares/sarkariFormLeadValidate.middleware';

/** Public create — candidates (logged-in or guest) request form-fill help. */
const sarkariFormLeadRouter = Router();

sarkariFormLeadRouter.post('/', validateSarkariFormLeadCreate, (req, res, next) => {
  void sarkariFormLeadController.create(req, res, next);
});

export default sarkariFormLeadRouter;

/** Admin list of form-fill leads (JWT admin or INTERNAL_API_KEY). */
export const adminSarkariFormLeadRouter = Router();

adminSarkariFormLeadRouter.use(acceptInternalKeyAsAdmin, (req, res, next) => {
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

adminSarkariFormLeadRouter.get('/', validateSarkariFormLeadListQuery, (req, res, next) => {
  void sarkariFormLeadController.list(req, res, next);
});
