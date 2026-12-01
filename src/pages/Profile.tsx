
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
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

function Profile() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()

  const [orders, setOrders] = useState<Order[]>([])
  const [ordersLoading, setOrdersLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (loading || !user) return

    const fetchOrders = async () => {
      try {
        const token = localStorage.getItem('shopsphere_token')

        if (!token) {
          setError('Please log in again to view your orders.')
          return
        }

        const response = await axios.get('/api/orders/my-orders', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        setOrders(response.data.orders)
      } catch (error) {
        if (axios.isAxiosError(error)) {
          setError(
            error.response?.data?.message ||
            'Unable to load your orders. Please try again.'
          )
        } else {
          setError('Something went wrong while loading your orders.')
        }
      } finally {
        setOrdersLoading(false)
      }
    }

    fetchOrders()
  }, [user, loading])

  if (loading) {
    return <div className="auth-page">Loading profile...</div>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="auth-page">
      <Link to="/" className="auth-brand">
        SHOP<span>SPHERE</span>
      </Link>

      <div className="auth-card">
        <p className="eyebrow">YOUR ACCOUNT</p>
        <h1>My profile.</h1>

        <div className="profile-details">
          <p><strong>Full Name</strong></p>
          <p>{user.name}</p>

          <p><strong>Email Address</strong></p>
          <p>{user.email}</p>
        </div>

        <hr />

        <section className="profile-orders">
          <p className="eyebrow">YOUR PURCHASES</p>
          <h2>My Orders</h2>

          {ordersLoading ? (
            <p>Loading your orders...</p>
          ) : error ? (
            <p>{error}</p>
          ) : orders.length === 0 ? (
            <div>
              <p>You haven't placed any orders yet.</p>
              <Link to="/">START SHOPPING</Link>
            </div>
          ) : (
            <div>
              {orders.map((order) => (
                <div
                  key={order._id}
                  className="profile-order-card"
                >
                  <div>
                    <strong>{order.orderId}</strong>
                    <p>
                      {new Date(order.createdAt).toLocaleDateString('en-IN')}
                    </p>
                  </div>

                  <p>
                    {order.totalItems} items · ₹
                    {order.grandTotal.toLocaleString('en-IN')}
                  </p>

                  <p>
                    Order status: <strong>{order.status}</strong>
                  </p>

                  <p>
                    Payment: {order.paymentMethod} ({order.paymentStatus})
                  </p>
                  <Link to={`/orders/${order._id}`}>
                      VIEW ORDER DETAILS
                  </Link>

                  <div>
                    {order.items.map((item, index) => (
                      <p key={`${item.id}-${item.selectedSize}-${index}`}>
                        {item.name} · Size: {item.selectedSize} · Qty: {item.quantity}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <button
          className="profile-logout"
          onClick={handleLogout}
        >
          LOG OUT
        </button>

        <p className="auth-switch">
          <Link to="/">Continue shopping</Link>
        </p>
      </div>
    </div>
  )
}

export default Profile
