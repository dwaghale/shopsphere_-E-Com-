
import crypto from 'crypto'
import Razorpay from 'razorpay'
import Order from '../models/Order.js'
import Product from '../models/Product.js'

// Initialize Razorpay only when needed
const getRazorpay = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error('Razorpay API keys are missing from server/.env')
  }

  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  })
}

// Validate customer details and verify cart products using MongoDB
const prepareOrderData = async (customer, items) => {
  if (!customer || !Array.isArray(items) || items.length === 0) {
    throw new Error('Customer details and cart items are required.')
  }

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
      throw new Error(`${field} is required.`)
    }
  }

  const verifiedItems = []

  for (const item of items) {
    const product = await Product.findOne({
      id: Number(item.id),
    })

    if (!product) {
      throw new Error('Invalid product in cart.')
    }

    const quantity = Number(item.quantity)

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      throw new Error('Invalid product quantity.')
    }

    if (
      typeof item.selectedSize !== 'string' ||
      !item.selectedSize.trim()
    ) {
      throw new Error('Invalid product size.')
    }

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

  return {
    customer,
    items: verifiedItems,
    totalItems,
    subtotal,
    shipping,
    grandTotal,
  }
}

// Create a new COD order
export const createOrder = async (req, res) => {
  try {
    const { customer, items, paymentMethod } = req.body

    if (paymentMethod && paymentMethod !== 'Cash on Delivery') {
      return res.status(400).json({
        message: 'Unsupported payment method.',
      })
    }

    const orderData = await prepareOrderData(customer, items)

    const order = await Order.create({
      orderId: `SS${Date.now()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      user: req.user.id,
      ...orderData,
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'Pending',
    })

    return res.status(201).json({
      message: 'Order placed successfully.',
      order,
    })
  } catch (error) {
    console.error('Create COD order error:', error.message)

    return res.status(400).json({
      message: error.message || 'Unable to place your order.',
    })
  }
}

// Create a Razorpay order
export const createRazorpayOrder = async (req, res) => {
  try {
    const { customer, items } = req.body

    const orderData = await prepareOrderData(customer, items)

    const orderId = `SS${Date.now()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`

    const razorpay = getRazorpay()

    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(orderData.grandTotal * 100),
      currency: 'INR',
      receipt: orderId,
      notes: {
        shopSphereOrderId: orderId,
        userId: req.user.id.toString(),
      },
    })

    const order = await Order.create({
      orderId,
      user: req.user.id,
      ...orderData,
      paymentMethod: 'Razorpay',
      paymentStatus: 'Pending',
      razorpayOrderId: razorpayOrder.id,
    })

    return res.status(201).json({
      message: 'Razorpay order created successfully.',
      keyId: process.env.RAZORPAY_KEY_ID,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      order,
    })
  } catch (error) {
    console.error('Create Razorpay order error:', error.message)

    return res.status(400).json({
      message: error.message || 'Unable to create payment order.',
    })
  }
}

// Verify Razorpay payment from the checkout response
export const verifyRazorpayPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        message: 'Payment verification details are required.',
      })
    }

    const order = await Order.findOne({
      razorpayOrderId: razorpay_order_id,
      user: req.user.id,
      paymentMethod: 'Razorpay',
    })

    if (!order) {
      return res.status(404).json({
        message: 'Order not found.',
      })
    }

    if (order.paymentStatus === 'Paid') {
      return res.status(200).json({
        message: 'Payment already verified.',
        order,
      })
    }

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${order.razorpayOrderId}|${razorpay_payment_id}`)
      .digest('hex')

    const receivedBuffer = Buffer.from(razorpay_signature, 'hex')
    const expectedBuffer = Buffer.from(expectedSignature, 'hex')

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
    ) {
      return res.status(400).json({
        message: 'Invalid payment signature.',
      })
    }

    const razorpay = getRazorpay()
    const payment = await razorpay.payments.fetch(razorpay_payment_id)

    if (
      payment.order_id !== order.razorpayOrderId ||
      payment.amount !== Math.round(order.grandTotal * 100) ||
      payment.currency !== 'INR' ||
      payment.status !== 'captured'
    ) {
      return res.status(400).json({
        message: 'Payment is not captured or payment details do not match.',
      })
    }

    order.razorpayPaymentId = razorpay_payment_id
    order.razorpaySignature = razorpay_signature
    order.paymentStatus = 'Paid'

    await order.save()

    return res.status(200).json({
      message: 'Payment verified successfully.',
      order,
    })
  } catch (error) {
    console.error('Razorpay verification error:', error.message)

    return res.status(500).json({
      message: 'Unable to verify payment. Please contact support if money was deducted.',
    })
  }
}

// Handle Razorpay webhook notifications
export const handleRazorpayWebhook = async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET
    const signature = req.headers['x-razorpay-signature']

    if (!webhookSecret) {
      console.error('Razorpay webhook secret is missing.')

      return res.status(500).json({
        message: 'Webhook configuration is missing.',
      })
    }

    if (!signature || !Buffer.isBuffer(req.body)) {
      console.error('Invalid webhook request:', {
        signaturePresent: Boolean(signature),
        bodyIsBuffer: Buffer.isBuffer(req.body),
      })

      return res.status(400).json({
        message: 'Invalid webhook request.',
      })
    }

    // Calculate expected signature using the original raw body
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(req.body)
      .digest('hex')

    // Validate signature format
    const validSignatureFormat =
      typeof signature === 'string' &&
      /^[a-f0-9]{64}$/i.test(signature)

    if (!validSignatureFormat) {
      console.error('Invalid Razorpay signature format.')

      return res.status(400).json({
        message: 'Invalid webhook signature format.',
      })
    }

    const receivedBuffer = Buffer.from(signature, 'hex')
    const expectedBuffer = Buffer.from(expectedSignature, 'hex')

    const signatureMatches =
      receivedBuffer.length === expectedBuffer.length &&
      crypto.timingSafeEqual(receivedBuffer, expectedBuffer)

    // Safe diagnostics: never log the secret or actual signature
    console.log('Webhook signature diagnostics:', {
      bodyIsBuffer: Buffer.isBuffer(req.body),
      bodyLength: req.body.length,
      signaturePresent: Boolean(signature),
      signatureLength: signature.length,
      secretLength: webhookSecret.length,
      contentType: req.headers['content-type'],
      signatureMatches,
    })

    if (!signatureMatches) {
      console.error('Razorpay webhook signature verification failed.')

      return res.status(400).json({
        message: 'Invalid webhook signature.',
      })
    }

    // Parse event only after successful signature verification
    const event = JSON.parse(req.body.toString('utf8'))

    console.log('Razorpay webhook event received:', event.event)

    // Process only confirmed payment events
    if (
      event.event !== 'payment.captured' &&
      event.event !== 'order.paid'
    ) {
      return res.status(200).json({
        message: 'Webhook received. No action required.',
      })
    }

    const payment = event.payload?.payment?.entity
    const razorpayOrder = event.payload?.order?.entity

    const razorpayOrderId =
      payment?.order_id || razorpayOrder?.id

    if (!razorpayOrderId) {
      return res.status(400).json({
        message: 'Razorpay order ID is missing from webhook.',
      })
    }

    const order = await Order.findOne({
      razorpayOrderId,
      paymentMethod: 'Razorpay',
    })

    if (!order) {
      console.error(
        'Webhook received for unknown order:',
        razorpayOrderId
      )

      return res.status(200).json({
        message: 'Order not found. Webhook acknowledged.',
      })
    }

    // Ignore duplicate notifications
    if (order.paymentStatus === 'Paid') {
      return res.status(200).json({
        message: 'Payment was already recorded.',
      })
    }

    // Validate payment details
    if (
      !payment ||
      payment.status !== 'captured' ||
      payment.amount !== Math.round(order.grandTotal * 100) ||
      payment.currency !== 'INR' ||
      payment.order_id !== order.razorpayOrderId
    ) {
      console.error(
        'Webhook payment details did not match order:',
        order.orderId
      )

      return res.status(400).json({
        message: 'Payment details do not match the order.',
      })
    }

    // Update order after successful verification
    order.razorpayPaymentId = payment.id
    order.paymentStatus = 'Paid'

    await order.save()

    console.log(
      'Razorpay webhook: payment recorded for order',
      order.orderId
    )

    return res.status(200).json({
      message: 'Webhook processed successfully.',
    })
  } catch (error) {
    console.error('Razorpay webhook error:', error.message)

    return res.status(500).json({
      message: 'Unable to process Razorpay webhook.',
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

    if (order.paymentStatus === 'Paid') {
      return res.status(400).json({
        message: 'Paid orders require a refund before cancellation.',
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

// ADMIN: Get all customer orders
export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })

    return res.status(200).json({
      count: orders.length,
      orders,
    })
  } catch (error) {
    console.error('Get all orders error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve all orders.',
    })
  }
}

// ADMIN: Update an order's status
export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body

    const allowedStatuses = [
      'Placed',
      'Processing',
      'Shipped',
      'Delivered',
      'Cancelled',
    ]

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Invalid order status.',
        allowedStatuses,
      })
    }

    const order = await Order.findById(req.params.id)

    if (!order) {
      return res.status(404).json({
        message: 'Order not found.',
      })
    }

    if (order.paymentStatus === 'Paid' && status === 'Cancelled') {
      return res.status(400).json({
        message: 'Paid orders require a refund before cancellation.',
      })
    }

    order.status = status
    await order.save()

    return res.status(200).json({
      message: 'Order status updated successfully.',
      order,
    })
  } catch (error) {
    console.error('Update order status error:', error.message)

    return res.status(400).json({
      message: 'Unable to update order status.',
    })
  }
}
