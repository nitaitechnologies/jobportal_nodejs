import { Router } from 'express';
import { savedCompanyController } from '../controllers/savedCompany.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireCandidate } from '../middlewares/candidateAuth.middleware';
import { requireRole } from '../middlewares/role.middleware';
import {
  validateSavedCompanyIdParam,
  validateSavedCompanyListQuery,
} from '../middlewares/savedCompanyValidate.middleware';

const savedCompanyRouter = Router();

savedCompanyRouter.use(authenticate, requireRole('candidate'), requireCandidate);

savedCompanyRouter.get('/', validateSavedCompanyListQuery, (req, res, next) => {
  void savedCompanyController.list(req, res, next);
});

savedCompanyRouter.get('/:companyId', validateSavedCompanyIdParam, (req, res, next) => {
  void savedCompanyController.getStatus(req, res, next);
});

savedCompanyRouter.post('/:companyId', validateSavedCompanyIdParam, (req, res, next) => {
  void savedCompanyController.save(req, res, next);
});

savedCompanyRouter.delete('/:companyId', validateSavedCompanyIdParam, (req, res, next) => {
  void savedCompanyController.unsave(req, res, next);
});

savedCompanyRouter.patch('/:companyId/toggle', validateSavedCompanyIdParam, (req, res, next) => {
  void savedCompanyController.toggle(req, res, next);
});

export default savedCompanyRouter;
