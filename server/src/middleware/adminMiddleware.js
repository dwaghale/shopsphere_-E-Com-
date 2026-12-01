
import User from '../models/User.js'

const adminMiddleware = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)

    if (!user) {
      return res.status(401).json({
        message: 'User not found. Please log in again.',
      })
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        message: 'Access denied. Admin privileges required.',
      })
    }

    next()
  } catch (error) {
    console.error('Admin authorization error:', error.message)

    return res.status(500).json({
      message: 'Unable to verify admin permissions.',
    })
  }
}

export default adminMiddleware
