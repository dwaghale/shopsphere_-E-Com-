
import Review from '../models/Review.js'
import Product from '../models/Product.js'
import User from '../models/User.js'

// GET REVIEWS FOR A PRODUCT
export const getProductReviews = async (req, res) => {
  try {
    const productId = Number(req.params.productId)

    if (!Number.isInteger(productId) || productId < 1) {
      return res.status(400).json({
        message: 'Invalid product ID',
      })
    }

    const product = await Product.findOne({ id: productId })

    if (!product) {
      return res.status(404).json({
        message: 'Product not found',
      })
    }

    const reviews = await Review.find({
      product: product._id,
    })
      .populate('user', 'name')
      .sort({ createdAt: -1 })

    const totalReviews = reviews.length

    const averageRating =
      totalReviews > 0
        ? reviews.reduce((total, review) => total + review.rating, 0) /
          totalReviews
        : 0

    res.status(200).json({
      success: true,
      totalReviews,
      averageRating: Number(averageRating.toFixed(1)),
      reviews,
    })
  } catch (error) {
    console.error('Get reviews error:', error.message)

    res.status(500).json({
      message: 'Server error while fetching reviews',
    })
  }
}

// CREATE PRODUCT REVIEW
export const createReview = async (req, res) => {
  try {
    const productId = Number(req.params.productId)
    const { rating, comment } = req.body

    if (!Number.isInteger(productId) || productId < 1) {
      return res.status(400).json({
        message: 'Invalid product ID',
      })
    }

    const numericRating = Number(rating)

    if (
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return res.status(400).json({
        message: 'Rating must be a whole number between 1 and 5',
      })
    }

    if (
      typeof comment !== 'string' ||
      comment.trim().length < 5 ||
      comment.trim().length > 1000
    ) {
      return res.status(400).json({
        message: 'Review must be between 5 and 1000 characters',
      })
    }

    const product = await Product.findOne({ id: productId })

    if (!product) {
      return res.status(404).json({
        message: 'Product not found',
      })
    }

    const user = await User.findById(req.user.id)

    if (!user) {
      return res.status(401).json({
        message: 'User not found. Please log in again.',
      })
    }

    const existingReview = await Review.findOne({
      product: product._id,
      user: user._id,
    })

    if (existingReview) {
      return res.status(409).json({
        message: 'You have already reviewed this product',
      })
    }

    const review = await Review.create({
      product: product._id,
      user: user._id,
      rating: numericRating,
      comment: comment.trim(),
    })

    await review.populate('user', 'name')

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      review,
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'You have already reviewed this product',
      })
    }

    console.error('Create review error:', error.message)

    res.status(500).json({
      message: 'Server error while submitting review',
    })
  }
}
