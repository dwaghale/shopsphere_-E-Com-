
import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

type OrderItem = {
  id: number
  name: string
  price: number
  quantity: number
  selectedSize: string
  image: string
}

type Order = {
  _id: string
  orderId: string
  items: OrderItem[]
  totalItems: number
  subtotal: number
  shipping: number
  grandTotal: number
  paymentMethod: string
  paymentStatus: string
  status: string
  createdAt: string
}

function OrderDetails() {
  const { id } = useParams()
  const { user, loading } = useAuth()

  const [order, setOrder] = useState<Order | null>(null)
  const [fetching, setFetching] = useState(true)
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(false)

  useEffect(() => {
    if (loading || !user || !id) return

    const fetchOrder = async () => {
      try {
        const token = localStorage.getItem('shopsphere_token')

        const response = await axios.get(`/api/orders/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        setOrder(response.data.order)
      } catch (error) {
        if (axios.isAxiosError(error)) {
          setError(
            error.response?.data?.message || 'Unable to load this order.'
          )
        } else {
          setError('Something went wrong.')
        }
      } finally {
        setFetching(false)
      }
    }

    fetchOrder()
  }, [id, user, loading])

  // Cancel order
  const handleCancelOrder = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this order?'
    )

    if (!confirmed || !order) return

    try {
      setCancelling(true)

      const token = localStorage.getItem('shopsphere_token')

      const response = await axios.patch(
        `/api/orders/${order._id}/cancel`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      setOrder(response.data.order)
      alert('Your order has been cancelled successfully.')
    } catch (error) {
      if (axios.isAxiosError(error)) {
        alert(
          error.response?.data?.message || 'Unable to cancel order.'
        )
      } else {
        alert('Something went wrong.')
      }
    } finally {
      setCancelling(false)
    }
  }

  if (loading) return <main className="auth-page">Loading...</main>

  if (!user) return <Navigate to="/login" replace />

  if (fetching) {
    return <main className="auth-page">Loading order details...</main>
  }

  if (error || !order) {
    return (
      <main className="auth-page">
        <h2>{error || 'Order not found.'}</h2>
        <Link to="/profile">BACK TO PROFILE</Link>
      </main>
    )
  }

  const steps = ['Placed', 'Processing', 'Shipped', 'Delivered']
  const currentStep = steps.indexOf(order.status)

  return (
    <main className="auth-page">
      <div className="auth-card order-details-card">
        <p className="eyebrow">SHOPSPHERE · ORDER DETAILS</p>
        <h1>Your order.</h1>

        <p><strong>Order number:</strong> {order.orderId}</p>
        <p>
          <strong>Order date:</strong>{' '}
          {new Date(order.createdAt).toLocaleDateString('en-IN')}
        </p>

        <hr />

        <h2>Order tracking</h2>

        {order.status === 'Cancelled' ? (
          <p><strong>This order has been cancelled.</strong></p>
        ) : (
          <div className="order-tracking">
            {steps.map((step, index) => (
              <div key={step}>
                <span>{index <= currentStep ? '✓' : '○'}</span>
                <p>{step}</p>
              </div>
            ))}
          </div>
        )}

        <hr />

        <h2>Ordered products</h2>

        {order.items.map((item, index) => (
          <div
            key={`${item.id}-${item.selectedSize}-${index}`}
            className="order-detail-product"
          >
            <img src={item.image} alt={item.name} />
            <div>
              <h3>{item.name}</h3>
              <p>Size: {item.selectedSize}</p>
              <p>Quantity: {item.quantity}</p>
              <strong>
                ₹{(item.price * item.quantity).toLocaleString('en-IN')}
              </strong>
            </div>
          </div>
        ))}

        <hr />

        <h2>Payment summary</h2>
        <p>Subtotal: ₹{order.subtotal.toLocaleString('en-IN')}</p>
        <p>Shipping: {order.shipping === 0 ? 'FREE' : `₹${order.shipping}`}</p>
        <h2>Total: ₹{order.grandTotal.toLocaleString('en-IN')}</h2>

        <p>Payment method: {order.paymentMethod}</p>
        <p>Payment status: {order.paymentStatus}</p>
        <p>Order status: {order.status}</p>

        {order.status === 'Placed' && (
          <button
            type="button"
            className="profile-logout"
            onClick={handleCancelOrder}
            disabled={cancelling}
          >
            {cancelling ? 'CANCELLING...' : 'CANCEL ORDER'}
          </button>
        )}

        <p>
          <Link to="/profile">BACK TO MY ORDERS</Link>
        </p>
      </div>
    </main>
  )
}

export default OrderDetails
