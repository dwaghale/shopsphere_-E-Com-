
import express from 'express'

import {
  getProductReviews,
  createReview,
} from '../controllers/reviewController.js'

import authMiddleware from '../middleware/authMiddleware.js'

const router = express.Router()

// Public route: Get reviews for a product
router.get('/:productId', getProductReviews)

// Protected route: Submit a review
router.post('/:productId', authMiddleware, createReview)

export default router
