
import 'dotenv/config'
import connectDB from './config/db.js'
import Product from './models/Product.js'

const newProducts = [
  {
    id: 5,
    name: 'Premium Oversized T-Shirt',
    category: 'Men',
    price: 1299,
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=700',
    tag: 'BESTSELLER',
    description: 'A relaxed oversized cotton T-shirt for everyday comfort.',
  },
  {
    id: 6,
    name: 'Classic Denim Jeans',
    category: 'Men',
    price: 2199,
    image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=700',
    tag: 'POPULAR',
    description: 'Classic denim jeans designed for versatile everyday styling.',
  },
  {
    id: 7,
    name: 'Casual Linen Shirt',
    category: 'Men',
    price: 1899,
    image: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=700',
    tag: 'NEW ARRIVAL',
    description: 'A lightweight linen shirt for effortless casual styling.',
  },
  {
    id: 8,
    name: 'Minimal White Sneakers',
    category: 'Men',
    price: 2799,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700',
    tag: 'TRENDING',
    description: 'Modern everyday sneakers with a clean minimalist design.',
  },
  {
    id: 9,
    name: 'Everyday Casual Hoodie',
    category: 'Men',
    price: 1999,
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=700',
    description: 'A comfortable hoodie for relaxed everyday outfits.',
  },
  {
    id: 10,
    name: 'Classic Formal Blazer',
    category: 'Men',
    price: 3999,
    image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=700',
    tag: 'PREMIUM',
    description: 'A refined blazer for smart and formal occasions.',
  },
  {
    id: 11,
    name: 'Relaxed Fit Cargo Pants',
    category: 'Men',
    price: 2299,
    image: 'https://images.unsplash.com/photo-1517438476312-10d79c077509?w=700',
    description: 'Relaxed cargo pants combining utility and modern style.',
  },
  {
    id: 12,
    name: 'Essential Polo T-Shirt',
    category: 'Men',
    price: 1499,
    image: 'https://images.unsplash.com/photo-1625910513413-5fc45e9d7c0a?w=700',
    description: 'A versatile polo T-shirt for everyday wear.',
  },
  {
    id: 13,
    name: 'Urban Bomber Jacket',
    category: 'Men',
    price: 3499,
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=700',
    tag: 'TRENDING',
    description: 'A modern bomber jacket with a timeless urban look.',
  },
  {
    id: 14,
    name: 'Everyday Cotton Shorts',
    category: 'Men',
    price: 1199,
    image: 'https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=700',
    description: 'Comfortable cotton shorts for relaxed everyday outfits.',
  },
  {
    id: 15,
    name: 'Elegant Floral Dress',
    category: 'Women',
    price: 2799,
    image: 'https://images.unsplash.com/photo-1612336307429-8a898d10e223?w=700',
    tag: 'BESTSELLER',
    description: 'An elegant floral dress for everyday occasions.',
  },
  {
    id: 16,
    name: 'Classic Women Handbag',
    category: 'Women',
    price: 2499,
    image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=700',
    tag: 'POPULAR',
    description: 'A stylish handbag designed for everyday essentials.',
  },
  {
    id: 17,
    name: 'Minimal Summer Top',
    category: 'Women',
    price: 1199,
    image: 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?w=700',
    tag: 'NEW ARRIVAL',
    description: 'A minimal top for effortless summer styling.',
  },
  {
    id: 18,
    name: 'High Waist Denim Jeans',
    category: 'Women',
    price: 2199,
    image: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=700',
    description: 'Modern high-waist jeans with a flattering fit.',
  },
  {
    id: 19,
    name: 'Everyday White Sneakers',
    category: 'Women',
    price: 2599,
    image: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=700',
    tag: 'TRENDING',
    description: 'Versatile sneakers for comfortable everyday wear.',
  },
  {
    id: 20,
    name: 'Elegant Shoulder Bag',
    category: 'Women',
    price: 2999,
    image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=700',
    description: 'A contemporary shoulder bag for everyday styling.',
  },
  {
    id: 21,
    name: 'Relaxed Summer Shirt',
    category: 'Women',
    price: 1699,
    image: 'https://images.unsplash.com/photo-1564257577-6a9e3c1d7f5b?w=700',
    description: 'A relaxed shirt designed for warm-weather comfort.',
  },
  {
    id: 22,
    name: 'Premium Casual Jacket',
    category: 'Women',
    price: 3599,
    image: 'https://images.unsplash.com/photo-1548624149-f32b4c6f4a5a?w=700',
    tag: 'PREMIUM',
    description: 'A versatile jacket for modern everyday outfits.',
  },
  {
    id: 23,
    name: 'Minimal Everyday Skirt',
    category: 'Women',
    price: 1899,
    image: 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=700',
    description: 'A timeless skirt for versatile wardrobe combinations.',
  },
  {
    id: 24,
    name: 'Classic Summer Outfit',
    category: 'Women',
    price: 3299,
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=700',
    tag: 'POPULAR',
    description: 'A coordinated seasonal look for everyday occasions.',
  },
]

const seedProducts = async () => {
  try {
    await connectDB()

    let added = 0
    let skipped = 0

    for (const product of newProducts) {
      const result = await Product.updateOne(
        { id: product.id },
        { $setOnInsert: product },
        { upsert: true }
      )

      if (result.upsertedCount > 0) {
        added++
      } else {
        skipped++
      }
    }

    const total = await Product.countDocuments()

    console.log('Product seeding completed!')
    console.log(`New products added: ${added}`)
    console.log(`Existing products skipped: ${skipped}`)
    console.log(`Total products in database: ${total}`)

    process.exit(0)
  } catch (error) {
    console.error('Product seeding failed:', error.message)
    process.exit(1)
  }
}

seedProducts()

