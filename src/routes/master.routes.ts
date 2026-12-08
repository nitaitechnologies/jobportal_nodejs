import { Router } from 'express';
import { masterController } from '../controllers/master.controller';
import {
  validateMasterListQuery,
  validateMasterResolve,
} from '../middlewares/masterValidate.middleware';

const masterRouter = Router();

masterRouter.get('/', validateMasterListQuery, (req, res, next) => {
  void masterController.listPublic(req, res, next);
});

masterRouter.post('/resolve', validateMasterResolve, (req, res, next) => {
  void masterController.resolve(req, res, next);
});

export default masterRouter;
