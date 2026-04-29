import express from 'express';
import {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    createOrder,
    getMyOrders,
    getAllOrders,
    updateOrderStatus
} from '../controllers/marketplaceController.js';
import verifyToken from '../middlewares/authMiddleware.js';
import checkRole from '../middlewares/roleMiddleware.js';
import upload from '../middlewares/uploadMiddleware.js';

const router = express.Router();

// Publicly accessible for logged-in users
router.get('/products', verifyToken, getProducts);
router.get('/products/:id', verifyToken, getProductById);

// Admin / Officer only
router.post('/products', verifyToken, checkRole(['officer']), upload.single('foto'), createProduct);
router.put('/products/:id', verifyToken, checkRole(['officer']), upload.single('foto'), updateProduct);
router.delete('/products/:id', verifyToken, checkRole(['officer']), deleteProduct);

// Orders
// User can see own orders and create them
router.post('/orders', verifyToken, checkRole(['user']), createOrder);
router.get('/orders/my-orders', verifyToken, checkRole(['user']), getMyOrders);

// Admin can see all and update statuses
router.get('/orders', verifyToken, checkRole(['officer']), getAllOrders);
router.patch('/orders/:id/status', verifyToken, checkRole(['officer']), updateOrderStatus);

export default router;
