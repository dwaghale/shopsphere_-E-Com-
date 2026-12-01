
import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import connectDB from './config/db.js'
import authRoutes from './routes/authRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import productRoutes from './routes/productRoutes.js'

// Load environment variables
dotenv.config()

// Create Express application
const app = express()

// Middleware
app.use(cors())
app.use(express.json())

// Test route
app.get('/', (req, res) => {
  res.send('ShopSphere API is running!')
})

// Authentication routes
app.use('/api/auth', authRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/products', productRoutes)

// Server port
const PORT = process.env.PORT || 5000

// Start server after database connection
const startServer = async () => {
  try {
    await connectDB()

    app.listen(PORT, () => {
      console.log(`ShopSphere server running on port ${PORT}`)
    })
  } catch (error) {
    console.error('Server startup failed:', error.message)
    process.exit(1)
  }
}

startServer()
