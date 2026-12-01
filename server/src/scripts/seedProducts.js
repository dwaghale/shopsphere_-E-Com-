import 'dotenv/config'
import mongoose from 'mongoose'

import connectDB from '../config/db.js'
import Product from '../models/Product.js'
import { products } from '../data/products.js'

const seedProducts = async () => {
  try {
    await connectDB()

    const operations = products.map((product) => ({
      updateOne: {
        filter: { id: product.id },
        update: { $set: product },
        upsert: true,
      },
    }))

    await Product.bulkWrite(operations)

    console.log(`${products.length} products migrated successfully.`)
  } catch (error) {
    console.error('Product migration failed:', error.message)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}

seedProducts()