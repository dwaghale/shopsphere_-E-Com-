
import crypto from 'crypto'
import Order from '../models/Order.js'
import { products } from '../data/products.js'

// Create a new order
export const createOrder = async (req, res) => {
  try {
    const { customer, items, paymentMethod } = req.body

    // Check customer details and cart items
    if (!customer || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: 'Customer details and cart items are required.',
      })
    }

    // Validate customer details
    const requiredFields = [
      'fullName',
      'email',
      'phone',
      'address',
      'city',
      'state',
      'pincode',
    ]

    for (const field of requiredFields) {
      if (!customer[field]?.toString().trim()) {
        return res.status(400).json({
          message: `${field} is required.`,
        })
      }
    }

    // Verify products using the backend product catalog
    const verifiedItems = []

    for (const item of items) {
      const product = products.find(
        (product) => product.id === Number(item.id)
      )

      if (!product) {
        return res.status(400).json({
          message: 'Invalid product in cart.',
        })
      }

      const quantity = Number(item.quantity)

      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        return res.status(400).json({
          message: 'Invalid product quantity.',
        })
      }

      if (
        typeof item.selectedSize !== 'string' ||
        !item.selectedSize.trim()
      ) {
        return res.status(400).json({
          message: 'Invalid product size.',
        })
      }

      // Use trusted product details from the backend
      verifiedItems.push({
        id: product.id,
        name: product.name,
        category: product.category,
        price: product.price,
        image: product.image,
        selectedSize: item.selectedSize.trim(),
        quantity,
      })
    }

    // Validate payment method
    if (paymentMethod && paymentMethod !== 'Cash on Delivery') {
      return res.status(400).json({
        message: 'Unsupported payment method.',
      })
    }

    // Calculate order totals using verified items
    const subtotal = verifiedItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    )

    const totalItems = verifiedItems.reduce(
      (total, item) => total + item.quantity,
      0
    )

    const shipping = subtotal >= 2999 ? 0 : 99
    const grandTotal = subtotal + shipping

    // Save order in MongoDB
    const order = await Order.create({
      orderId: `SS${Date.now()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      user: req.user.id,
      customer,
      items: verifiedItems,
      totalItems,
      subtotal,
      shipping,
      grandTotal,
      paymentMethod: 'Cash on Delivery',
    })

    return res.status(201).json({
      message: 'Order placed successfully.',
      order,
    })
  } catch (error) {
    console.error('Create order error:', error.message)

    return res.status(500).json({
      message: 'Unable to place order. Please try again.',
    })
  }
}

// Get orders belonging to the logged-in user
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .sort({ createdAt: -1 })

    return res.status(200).json({
      count: orders.length,
      orders,
    })
  } catch (error) {
    console.error('Get orders error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve orders.',
    })
  }
}

// Get one order belonging to the logged-in user
export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user.id,
    })

    if (!order) {
      return res.status(404).json({
        message: 'Order not found.',
      })
    }

    return res.status(200).json({ order })
  } catch (error) {
    return res.status(400).json({
      message: 'Invalid order ID.',
    })
  }
}
// Cancel an order belonging to the logged-in user
export const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user.id,
    })

    if (!order) {
      return res.status(404).json({
        message: 'Order not found.',
      })
    }

    if (order.status !== 'Placed') {
      return res.status(400).json({
        message: 'This order can no longer be cancelled.',
      })
    }

    order.status = 'Cancelled'
    await order.save()

    return res.status(200).json({
      message: 'Order cancelled successfully.',
      order,
    })
  } catch (error) {
    return res.status(400).json({
      message: 'Unable to cancel this order.',
    })
  }
}
