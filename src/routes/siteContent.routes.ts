import { Router } from 'express';
import { sendSuccess } from '../utils/apiResponse';
import { getSiteContent } from '../services/siteContent.service';
import { AppError } from '../utils/AppError';
import { HTTP_STATUS } from '../constants';

const router = Router();

const PUBLIC_KEYS = new Set(['learn-media', 'about', 'safety', 'help']);

router.get('/:key', async (req, res, next) => {
  try {
    const key = req.params.key;
    if (!PUBLIC_KEYS.has(key)) {
      throw new AppError('Unknown content key', HTTP_STATUS.NOT_FOUND);
    }
    const body = await getSiteContent(key);
    if (body == null) {
      throw new AppError('Content not found', HTTP_STATUS.NOT_FOUND);
    }
    sendSuccess(res, { key, body }, 'Site content fetched successfully');
  } catch (error) {
    next(error);
  }
});

export default router;
