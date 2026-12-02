
import express from 'express'

import {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
  createRazorpayOrder,
  verifyRazorpayPayment,
} from '../controllers/orderController.js'

import authMiddleware from '../middleware/authMiddleware.js'
import adminMiddleware from '../middleware/adminMiddleware.js'

const router = express.Router()

// All order routes require login
router.use(authMiddleware)
router.post('/razorpay/create-order', createRazorpayOrder)
router.post('/razorpay/verify', verifyRazorpayPayment)
// Customer routes
router.post('/', createOrder)
router.get('/my-orders', getMyOrders)
router.patch('/:id/cancel', cancelOrder)

// Admin routes
router.get('/admin/all', adminMiddleware, getAllOrders)
router.patch('/admin/:id/status', adminMiddleware, updateOrderStatus)

// Get one order belonging to the logged-in customer
router.get('/:id', getOrderById)

export default router
