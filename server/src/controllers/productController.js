import Product from '../models/Product.js'

// GET /api/products
export const getProducts = async (req, res) => {
  try {
    const products = await Product.find().sort({ id: 1 })

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    })
  } catch (error) {
    console.error('Get products error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve products.',
    })
  }
}

// GET /api/products/:id
export const getProductById = async (req, res) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID.',
      })
    }

    const product = await Product.findOne({ id })

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      })
    }

    return res.status(200).json({
      success: true,
      product,
    })
  } catch (error) {
    console.error('Get product error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve product.',
    })
  }
}

// POST /api/products — Admin only
export const createProduct = async (req, res) => {
  try {
    const { name, category, price, image, tag, description } = req.body

    if (
      !name?.trim() ||
      !category?.trim() ||
      !image?.trim() ||
      !description?.trim() ||
      !Number.isFinite(Number(price)) ||
      Number(price) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid product details.',
      })
    }

    const lastProduct = await Product.findOne().sort({ id: -1 })
    const id = lastProduct ? lastProduct.id + 1 : 1

    const product = await Product.create({
      id,
      name,
      category,
      price: Number(price),
      image,
      tag,
      description,
    })

    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      product,
    })
  } catch (error) {
    console.error('Create product error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to create product.',
    })
  }
}

// PUT /api/products/:id — Admin only
export const updateProduct = async (req, res) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID.',
      })
    }

    const allowedFields = [
      'name',
      'category',
      'price',
      'image',
      'tag',
      'description',
    ]

    const updates = {}

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field]
      }
    }

    if (updates.price !== undefined) {
      updates.price = Number(updates.price)

      if (!Number.isFinite(updates.price) || updates.price <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Price must be greater than zero.',
        })
      }
    }

    const product = await Product.findOneAndUpdate(
      { id },
      updates,
      {
        new: true,
        runValidators: true,
      }
    )

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      product,
    })
  } catch (error) {
    console.error('Update product error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to update product.',
    })
  }
}

// DELETE /api/products/:id — Admin only
export const deleteProduct = async (req, res) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID.',
      })
    }

    const product = await Product.findOneAndDelete({ id })

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Product deleted successfully.',
    })
  } catch (error) {
    console.error('Delete product error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to delete product.',
    })
  }
}