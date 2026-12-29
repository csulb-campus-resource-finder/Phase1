import { Router } from 'express';
import studyGroupRouter from './studyGroup.routes';

const router = Router();

router.use('/study-groups', studyGroupRouter);

export default router;