//routes/authRoutes.js
import express from 'express';
import authController from '../controllers/authController.js';
import verifyToken from '../middlewares/authMiddleware.js';

const router = express.Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', authController.logout);
router.get('/me', verifyToken, authController.getMe);
router.post('/officer/withdraw', verifyToken, authController.withdrawOfficer);
router.get('/officer/withdrawals', verifyToken, authController.getOfficerWithdrawals);

export default router;
