
import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { Link, Route, Routes, useNavigate } from 'react-router-dom'

import { useCart } from './context/CartContext'
import type { Product } from './data/products'
import { useAuth } from './context/AuthContext'

import ProductDetails from './pages/ProductDetails'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import OrderSuccess from './pages/OrderSuccess'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import OrderDetails from './pages/OrderDetails'
import AdminDashboard from './pages/AdminDashboard'
import AdminOrders from './pages/AdminOrders'

import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'

import './App.css'

const SIZES = ['S', 'M', 'L', 'XL']

type ProductCardProps = {
  product: Product
  index: number
  isWishlisted: boolean
  onToggleWishlist: (id: number) => void
  onAddToCart: (product: Product, size: string) => void
}

function ProductCard({
  product,
  index,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
}: ProductCardProps) {
  const [selectedSize, setSelectedSize] = useState('')
  const [added, setAdded] = useState(false)

  const handleAdd = () => {
    if (!selectedSize) {
      alert('Please select a size first.')
      return
    }

    onAddToCart(product, selectedSize)
    setAdded(true)

    window.setTimeout(() => {
      setAdded(false)
    }, 2500)
  }

  return (
    <article className="product-card" key={product.id}>
      <div className="product-image-wrap">
        <Link
          to={`/products/${product.id}`}
          className="product-image-link"
          aria-label={`View ${product.name}`}
        >
          <img
            src={product.image}
            alt={product.name}
            loading={index > 3 ? 'lazy' : 'eager'}
          />

          {product.tag && (
            <span className="product-tag">{product.tag}</span>
          )}

          <span className="add-button">
            VIEW PRODUCT <span>↗</span>
          </span>
        </Link>

        <button
          type="button"
          className={`wishlist-button ${isWishlisted ? 'wishlisted' : ''}`}
          onClick={() => onToggleWishlist(product.id)}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={isWishlisted}
        >
          {isWishlisted ? '♥' : '♡'}
        </button>
      </div>

      <div className="product-info">
        <div>
          <h3>{product.name}</h3>
          <p>{product.category} · ShopSphere Essentials</p>
        </div>

        <span className="product-price">
          ₹{product.price.toLocaleString('en-IN')}
        </span>
      </div>

      <div className="quick-add">
        <label htmlFor={`size-${product.id}`}>Choose size</label>

        <select
          id={`size-${product.id}`}
          value={selectedSize}
          onChange={(event) => {
            setSelectedSize(event.target.value)
            setAdded(false)
          }}
        >
          <option value="">Select size</option>
          {SIZES.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>

        <button type="button" onClick={handleAdd}>
          {added ? 'ADDED TO BAG ✓' : 'ADD TO BAG'}
        </button>
      </div>

      {added && (
        <p className="quick-add-message">
          Added successfully · Size {selectedSize}
        </p>
      )}
    </article>
  )
}

type ProductSectionProps = {
  id?: string
  title: string
  eyebrow: string
  description: string
  products: Product[]
  wishlist: number[]
  onToggleWishlist: (id: number) => void
  onAddToCart: (product: Product, size: string) => void
}

function ProductSection({
  id,
  title,
  eyebrow,
  description,
  products,
  wishlist,
  onToggleWishlist,
  onAddToCart,
}: ProductSectionProps) {
  return (
    <section className="collection" id={id}>
      <div className="section-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
          <p className="section-description">{description}</p>
        </div>
      </div>

      {products.length === 0 ? (
        <p className="product-message">
          No products available in this section.
        </p>
      ) : (
        <div className="product-grid">
          {products.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              index={index}
              isWishlisted={wishlist.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function HomePage() {
  const [activeCategory, setActiveCategory] = useState('All')
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [wishlist, setWishlist] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('shopsphere-wishlist')
      return saved ? JSON.parse(saved) as number[] : []
    } catch {
      return []
    }
  })
  const [showWishlist, setShowWishlist] = useState(false)

  const { totalItems, addToCart } = useCart()
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await axios.get('/api/products')
        setProducts(response.data.products || [])
      } catch {
        setError('Unable to load products. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    fetchProducts()
  }, [])

  useEffect(() => {
    localStorage.setItem('shopsphere-wishlist', JSON.stringify(wishlist))
  }, [wishlist])

  const toggleWishlist = (id: number) => {
    setWishlist((current) =>
      current.includes(id)
        ? current.filter((itemId) => itemId !== id)
        : [...current, id]
    )
  }

  const handleAddToCart = (product: Product, size: string) => {
    addToCart(product, size, 1)
  }

  const bestSellers = useMemo(() => {
    const tagged = products.filter((product) =>
      /BESTSELLER|POPULAR|TRENDING/i.test(product.tag || '')
    )

    return tagged.length ? tagged : products
  }, [products])

  const newArrivals = useMemo(() => {
    const tagged = products.filter((product) =>
      /NEW ARRIVAL/i.test(product.tag || '')
    )

    return tagged.length ? tagged : [...products].slice(-6).reverse()
  }, [products])

  const menProducts = products.filter(
    (product) => product.category.toLowerCase() === 'men'
  )

  const womenProducts = products.filter(
    (product) => product.category.toLowerCase() === 'women'
  )

  const filteredProducts =
    activeCategory === 'All'
      ? products
      : products.filter(
          (product) =>
            product.category.toLowerCase() === activeCategory.toLowerCase()
        )

  const wishlistProducts = products.filter((product) =>
    wishlist.includes(product.id)
  )

  if (loading) {
    return (
      <div className="app">
        <div className="loading-screen">Loading ShopSphere...</div>
      </div>
    )
  }

  return (
    <div className="app" id="top">
      <div className="announcement">
        FREE SHIPPING ON ORDERS ABOVE ₹2,999 <span>·</span> EASY RETURNS
      </div>

      <header className="navbar">
        <Link to="/" className="brand" aria-label="ShopSphere home">
          SHOP<span>SPHERE</span>
          <small>THE ART OF EVERYDAY</small>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <a href="#new-arrivals">NEW ARRIVALS</a>
          <a href="#men-collection">MEN</a>
          <a href="#women-collection">WOMEN</a>
          <a href="#about">OUR STORY</a>
        </nav>

        <div className="nav-actions">
          <button
            className="icon-button"
            onClick={() =>
              document
                .getElementById('all-products')
                ?.scrollIntoView({ behavior: 'smooth' })
            }
          >
            SHOP
          </button>

          <button
            className="icon-button wishlist-nav-button"
            onClick={() => {
              setShowWishlist((current) => !current)
              window.setTimeout(() => {
                document
                  .getElementById('wishlist-section')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }, 50)
            }}
          >
            SAVED ({wishlist.length})
          </button>

          <button
            className="bag-button"
            onClick={() => navigate('/cart')}
          >
            BAG ({totalItems})
          </button>

          {user ? (
            <>
              {user.role === 'admin' && (
                <button
                  className="icon-button"
                  onClick={() => navigate('/admin')}
                >
                  ADMIN
                </button>
              )}

              <button
                className="icon-button account-button"
                onClick={() => navigate('/profile')}
              >
                {(user.name || user.email || 'ACCOUNT').toUpperCase()}
              </button>

              <button
                className="icon-button logout-button"
                onClick={() => {
                  logout()
                  navigate('/login')
                }}
              >
                LOG OUT
              </button>
            </>
          ) : (
            <button
              className="icon-button"
              onClick={() => navigate('/login')}
            >
              ACCOUNT
            </button>
          )}
        </div>
      </header>

      <main>
        <section className="hero">
          <img
            className="hero-image"
            src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=1800"
            alt="ShopSphere seasonal fashion collection"
          />

          <div className="hero-overlay" />

          <div className="hero-content">
            <p className="eyebrow">THE NEW SEASON · 2026</p>

            <h1>
              Find your
              <br />
              everyday style.
            </h1>

            <p className="hero-description">
              Fresh fits. Timeless essentials.
              <br />
              Everything you need, all in one place.
            </p>

            <a href="#all-products" className="hero-cta">
              START SHOPPING <span>↗</span>
            </a>
          </div>

          <div className="hero-bottom">
            <span>01 — THE EVERYDAY EDIT</span>
            <span>MADE FOR YOUR EVERYDAY.</span>
          </div>

          <span className="hero-index">SHOPSPHERE / 2026</span>
        </section>

        <section
          className="category-section"
          aria-labelledby="category-title"
        >
          <div className="market-heading category-heading">
            <div>
              <p className="eyebrow">FIND YOUR FIT</p>
              <h2 id="category-title">Shop by category.</h2>
            </div>
          </div>

          <div className="category-grid">
            <a href="#men-collection" className="category-tile men-tile">
              <img
                src="https://images.unsplash.com/photo-1516257984-b1b4d707412e?w=900"
                alt="Men's clothing collection"
              />
              <span className="category-shade" />
              <span className="category-tile-copy">
                <small>EXPLORE THE EDIT</small>
                <strong>Men</strong>
                <b>SHOP MEN ↗</b>
              </span>
            </a>

            <a href="#women-collection" className="category-tile women-tile">
              <img
                src="https://images.unsplash.com/photo-1483985988355-763728e1935b?w=900"
                alt="Women's clothing collection"
              />
              <span className="category-shade" />
              <span className="category-tile-copy">
                <small>EXPLORE THE EDIT</small>
                <strong>Women</strong>
                <b>SHOP WOMEN ↗</b>
              </span>
            </a>
          </div>
        </section>

        {showWishlist && (
          <section className="collection wishlist-section" id="wishlist-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">YOUR FAVOURITES</p>
                <h2>Saved items.</h2>
                <p className="section-description">
                  Products you have added to your wishlist.
                </p>
              </div>

              <button
                className="filter"
                onClick={() => setShowWishlist(false)}
              >
                CLOSE
              </button>
            </div>

            {wishlistProducts.length === 0 ? (
              <p className="product-message">
                Your wishlist is empty. Tap the heart on a product to save it.
              </p>
            ) : (
              <div className="product-grid">
                {wishlistProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={index}
                    isWishlisted={wishlist.includes(product.id)}
                    onToggleWishlist={toggleWishlist}
                    onAddToCart={handleAddToCart}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {error ? (
          <p className="product-message error-message home-error">{error}</p>
        ) : (
          <>
            <ProductSection
              title="Best sellers."
              eyebrow="CUSTOMER FAVOURITES"
              description="The pieces everyone is adding to their wardrobe."
              products={bestSellers}
              wishlist={wishlist}
              onToggleWishlist={toggleWishlist}
              onAddToCart={handleAddToCart}
            />

            <ProductSection
              id="new-arrivals"
              title="Just dropped."
              eyebrow="NEW ARRIVALS"
              description="Meet the latest additions to ShopSphere."
              products={newArrivals}
              wishlist={wishlist}
              onToggleWishlist={toggleWishlist}
              onAddToCart={handleAddToCart}
            />

            <ProductSection
              id="men-collection"
              title="The men's edit."
              eyebrow="MADE FOR HIM"
              description="Everyday staples and standout pieces for him."
              products={menProducts}
              wishlist={wishlist}
              onToggleWishlist={toggleWishlist}
              onAddToCart={handleAddToCart}
            />

            <ProductSection
              id="women-collection"
              title="The women's edit."
              eyebrow="MADE FOR HER"
              description="Easy essentials and new favourites for her."
              products={womenProducts}
              wishlist={wishlist}
              onToggleWishlist={toggleWishlist}
              onAddToCart={handleAddToCart}
            />

            <section className="collection" id="all-products">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">THE SHOPSPHERE STORE</p>
                  <h2>Explore everything.</h2>
                  <p className="section-description">
                    Discover all {products.length} pieces in our collection.
                  </p>
                </div>

                <div className="filters" aria-label="Filter products">
                  {['All', 'Men', 'Women'].map((category) => (
                    <button
                      key={category}
                      className={
                        activeCategory === category ? 'filter active' : 'filter'
                      }
                      onClick={() => setActiveCategory(category)}
                      aria-pressed={activeCategory === category}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <p className="product-message">
                  No products available in this category.
                </p>
              ) : (
                <div className="product-grid">
                  {filteredProducts.map((product, index) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      index={index}
                      isWishlisted={wishlist.includes(product.id)}
                      onToggleWishlist={toggleWishlist}
                      onAddToCart={handleAddToCart}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        <section className="story" id="about">
          <p className="eyebrow">OUR PHILOSOPHY</p>

          <h2>
            Good style.
            <br />
            Every single day.
          </h2>

          <p>
            We bring together everyday essentials and modern styles that make
            getting dressed feel effortless. Find pieces you love and make them
            your own.
          </p>

          <a href="#all-products" className="story-link">
            DISCOVER SHOPSPHERE <span>↗</span>
          </a>
        </section>
      </main>

      <footer className="footer">
        <Link to="/" className="brand">
          SHOP<span>SPHERE</span>
          <small>THE ART OF EVERYDAY</small>
        </Link>

        <p>© 2026 ShopSphere. All rights reserved.</p>

        <a
          href="#top"
          onClick={(event) => {
            event.preventDefault()
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          className="footer-link"
        >
          BACK TO TOP ↑
        </a>
      </footer>
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/products/:id" element={<ProductDetails />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/order-success" element={<OrderSuccess />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/profile" element={<Profile />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/orders/:id" element={<OrderDetails />} />
      </Route>

      <Route element={<AdminRoute />}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/orders" element={<AdminOrders />} />
      </Route>

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
    </Routes>
  )
}

export default App
