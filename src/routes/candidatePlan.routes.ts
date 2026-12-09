import { Router } from 'express';
import { candidatePlanController } from '../controllers/candidatePlan.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireCandidate } from '../middlewares/candidateAuth.middleware';
import { requireRole } from '../middlewares/role.middleware';
import { validateCandidatePlanCheckout } from '../middlewares/candidatePlanValidate.middleware';

const candidatePlanRouter = Router();

candidatePlanRouter.get('/', (req, res, next) => {
  void candidatePlanController.list(req, res, next);
});

candidatePlanRouter.post(
  '/checkout',
  authenticate,
  requireRole('candidate'),
  requireCandidate,
  validateCandidatePlanCheckout,
  (req, res, next) => {
    void candidatePlanController.checkout(req, res, next);
  },
);

export default candidatePlanRouter;
