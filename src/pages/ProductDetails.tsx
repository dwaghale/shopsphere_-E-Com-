
import { useEffect, useState } from 'react'
import axios from 'axios'
import { Link, useParams } from 'react-router-dom'
import type { Product } from '../data/products'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import './ProductDetails.css'

type Review = {
  _id: string
  rating: number
  comment: string
  createdAt: string
  user: {
    _id: string
    name: string
  }
}

function ProductDetails() {
  const { id } = useParams()
  const { addToCart } = useCart()
  const { user, loading: authLoading } = useAuth()

  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedSize, setSelectedSize] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)

  const [reviews, setReviews] = useState<Review[]>([])
  const [averageRating, setAverageRating] = useState(0)
  const [totalReviews, setTotalReviews] = useState(0)
  const [reviewsLoading, setReviewsLoading] = useState(true)

  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [reviewMessage, setReviewMessage] = useState('')
  const [reviewError, setReviewError] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const [hoverRating, setHoverRating] = useState(0)

  const fetchReviews = async () => {
    if (!id) return

    try {
      setReviewsLoading(true)

      const response = await axios.get(`/api/reviews/${id}`)

      setReviews(response.data.reviews || [])
      setAverageRating(response.data.averageRating || 0)
      setTotalReviews(response.data.totalReviews || 0)
    } catch (error) {
      console.error('Unable to fetch reviews:', error)
    } finally {
      setReviewsLoading(false)
    }
  }

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true)
        setError('')
        setProduct(null)

        const response = await axios.get(`/api/products/${id}`)
        setProduct(response.data.product)
      } catch {
        setError('Unable to load this product. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    if (id) {
      fetchProduct()
      fetchReviews()
    }
  }, [id])

  const handleSubmitReview = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setReviewMessage('')
    setReviewError('')

    if (!user) {
      setReviewError('Please log in to submit a review.')
      return
    }

    if (comment.trim().length < 5) {
      setReviewError('Your review must contain at least 5 characters.')
      return
    }

    const token = localStorage.getItem('shopsphere_token')

    if (!token) {
      setReviewError('Your login session has expired. Please log in again.')
      return
    }

    try {
      setSubmittingReview(true)

      const response = await axios.post(
        `/api/reviews/${id}`,
        {
          rating,
          comment: comment.trim(),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      setReviewMessage(response.data.message || 'Review submitted successfully!')
      setComment('')
      setRating(5)

      await fetchReviews()
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setReviewError(
          error.response?.data?.message ||
          'Unable to submit your review. Please try again.'
        )
      } else {
        setReviewError('Something went wrong. Please try again.')
      }
    } finally {
      setSubmittingReview(false)
    }
  }

  if (loading) {
    return (
      <div className="not-found">
        <h2>Loading product...</h2>
      </div>
    )
  }

  if (error) {
    return (
      <div className="not-found">
        <h2>{error}</h2>
        <Link to="/">Return to homepage</Link>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="not-found">
        <h2>Product not found</h2>
        <Link to="/">Return to homepage</Link>
      </div>
    )
  }

  const sizes = ['S', 'M', 'L', 'XL']

  const handleAddToCart = () => {
    if (!selectedSize) {
      alert('Please select a size first.')
      return
    }

    addToCart(product, selectedSize, quantity)
    setAdded(true)
  }

  const renderStars = (value: number) => {
    return (
      <span className="review-stars" aria-label={`${value} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <span key={star} className={star <= value ? 'star-filled' : 'star-empty'}>
            ★
          </span>
        ))}
      </span>
    )
  }

  return (
    <main className="product-details">
      <div className="product-breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>{product.category}</span>
        <span>/</span>
        <span>{product.name}</span>
      </div>

      <div className="details-layout">
        <div className="details-image">
          <img src={product.image} alt={product.name} />
          <span className="image-label">SHOPSPHERE COLLECTION</span>
        </div>

        <div className="details-info">
          <p className="details-category">
            THE EVERYDAY COLLECTION
          </p>

          <h1>{product.name}</h1>

          <h2>
            ₹{product.price.toLocaleString('en-IN')}
          </h2>

          <div className="product-rating-summary">
            {renderStars(Math.round(averageRating))}
            <span>
              {averageRating.toFixed(1)} ({totalReviews}{' '}
              {totalReviews === 1 ? 'review' : 'reviews'})
            </span>
          </div>

          <div className="details-divider" />

          <p className="details-description">
            {product.description}
          </p>

          <div className="size-section">
            <div className="section-heading">
              <h3>Select Size</h3>
              <span>
                {selectedSize
                  ? `Selected: ${selectedSize}`
                  : 'Choose your size'}
              </span>
            </div>

            <div className="size-options">
              {sizes.map((size) => (
                <button
                  key={size}
                  className={
                    selectedSize === size
                      ? 'size-option selected'
                      : 'size-option'
                  }
                  onClick={() => {
                    setSelectedSize(size)
                    setAdded(false)
                  }}
                  aria-pressed={selectedSize === size}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div className="quantity-section">
            <h3>Quantity</h3>

            <div className="quantity-control">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
              >
                −
              </button>

              <span>{quantity}</span>

              <button
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>

          <button
            className="details-add-button"
            onClick={handleAddToCart}
          >
            {added
              ? 'ADDED TO BAG ✓'
              : `ADD TO BAG — ₹${(product.price * quantity).toLocaleString('en-IN')}`}
          </button>

          {added && (
            <p className="added-message">
              ✓ Successfully added {quantity} item(s), size {selectedSize}.
              <Link to="/cart"> View Bag</Link>
            </p>
          )}

          <div className="details-extra">
            <p>✓ Premium quality essentials</p>
            <p>✓ Easy returns and exchanges</p>
            <p>✓ Secure shopping experience</p>
          </div>

          <p className="details-footer-note">
            LESS, BUT BETTER. MADE FOR EVERYDAY.
          </p>
        </div>
      </div>

      {/* CUSTOMER REVIEWS */}
      <section className="reviews-section">
        <div className="reviews-header">
          <p className="details-category">CUSTOMER FEEDBACK</p>
          <h2>Ratings & Reviews</h2>

          <div className="reviews-overview">
            {renderStars(Math.round(averageRating))}
            <strong>{averageRating.toFixed(1)} / 5</strong>
            <span>
              Based on {totalReviews}{' '}
              {totalReviews === 1 ? 'review' : 'reviews'}
            </span>
          </div>
        </div>

        {/* REVIEW FORM */}
        <div className="review-form-container">
          <h3>Write a Review</h3>

          {authLoading ? (
            <p>Checking your login status...</p>
          ) : user ? (
            <form className="review-form" onSubmit={handleSubmitReview}>
              <label>Choose your rating</label>

              <div className="rating-input">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={
                      star <= (hoverRating || rating)
                        ? 'rating-star active'
                        : 'rating-star'
                    }
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    aria-label={`Rate ${star} out of 5 stars`}
                  >
                    ★
                  </button>
                ))}
              </div>

              <label htmlFor="review-comment">
                Your review
              </label>

              <textarea
                id="review-comment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Share your experience with this product..."
                rows={5}
                minLength={5}
                maxLength={1000}
                required
              />

              <p className="review-character-count">
                {comment.length}/1000 characters
              </p>

              {reviewError && (
                <p className="review-error">{reviewError}</p>
              )}

              {reviewMessage && (
                <p className="review-success">{reviewMessage}</p>
              )}

              <button
                type="submit"
                className="review-submit-button"
                disabled={submittingReview}
              >
                {submittingReview ? 'SUBMITTING...' : 'SUBMIT REVIEW'}
              </button>
            </form>
          ) : (
            <p className="review-login-message">
              Please <Link to="/login">log in</Link> to write a review.
            </p>
          )}
        </div>

        {/* REVIEW LIST */}
        <div className="review-list">
          <h3>Customer Reviews ({totalReviews})</h3>

          {reviewsLoading ? (
            <p>Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <p className="no-reviews">
              No reviews yet. Be the first to review this product!
            </p>
          ) : (
            reviews.map((review) => (
              <article className="review-card" key={review._id}>
                <div className="review-card-header">
                  <div>
                    <h4>{review.user?.name || 'Customer'}</h4>
                    {renderStars(review.rating)}
                  </div>

                  <time dateTime={review.createdAt}>
                    {new Date(review.createdAt).toLocaleDateString('en-IN')}
                  </time>
                </div>

                <p>{review.comment}</p>
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  )
}

export default ProductDetails
