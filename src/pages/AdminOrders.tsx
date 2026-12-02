
import { useEffect, useState, type CSSProperties } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'

type OrderItem = {
  id: number
  name: string
  price: number
  quantity: number
  selectedSize: string
}

type Order = {
  _id: string
  orderId: string
  customer: {
    fullName: string
    email: string
    phone: string
    address: string
    city: string
    state: string
    pincode: string
  }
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

const statuses = [
  'Placed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
]

function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState('')

  const fetchOrders = async () => {
    try {
      setLoading(true)
      setError('')

      const token = localStorage.getItem('shopsphere_token')

      const response = await axios.get('/api/orders/admin/all', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      setOrders(response.data.orders || [])
    } catch (err) {
      console.error('Fetch orders error:', err)
      setError('Unable to load orders. Please refresh the page.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  const handleStatusChange = async (
    orderId: string,
    newStatus: string
  ) => {
    try {
      setUpdatingId(orderId)

      const token = localStorage.getItem('shopsphere_token')

      await axios.patch(
        `/api/orders/admin/${orderId}/status`,
        { status: newStatus },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          order._id === orderId
            ? { ...order, status: newStatus }
            : order
        )
      )
    } catch (err) {
      console.error('Update status error:', err)
      alert('Unable to update order status.')
    } finally {
      setUpdatingId('')
    }
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('en-IN')
  }

  const styles: Record<string, CSSProperties> = {
    page: {
      minHeight: '100vh',
      background: '#f5f5f5',
      padding: '30px',
      color: '#222',
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '15px',
      marginBottom: '25px',
    },
    backLink: {
      color: '#555',
      textDecoration: 'none',
      fontWeight: 600,
    },
    summary: {
      display: 'flex',
      gap: '15px',
      flexWrap: 'wrap',
      marginBottom: '25px',
    },
    summaryCard: {
      background: '#fff',
      padding: '20px',
      borderRadius: '10px',
      flex: '1',
      minWidth: '150px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
    },
    orderCard: {
      background: '#fff',
      padding: '22px',
      borderRadius: '10px',
      marginBottom: '18px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
    },
    section: {
      marginTop: '18px',
      paddingTop: '15px',
      borderTop: '1px solid #eee',
    },
    select: {
      padding: '10px',
      border: '1px solid #ccc',
      borderRadius: '6px',
      background: '#fff',
      minWidth: '150px',
    },
  }

  if (loading) {
    return <div style={styles.page}>Loading orders...</div>
  }

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <h1>Order Management</h1>
          <p>View and manage customer orders.</p>
        </div>

        <Link to="/admin" style={styles.backLink}>
          ← Back to Dashboard
        </Link>
      </header>

      {error && (
        <p style={{ color: 'red' }}>{error}</p>
      )}

      <div style={styles.summary}>
        <div style={styles.summaryCard}>
          <h3>Total Orders</h3>
          <h2>{orders.length}</h2>
        </div>

        <div style={styles.summaryCard}>
          <h3>Processing</h3>
          <h2>
            {orders.filter((order) => order.status === 'Processing').length}
          </h2>
        </div>

        <div style={styles.summaryCard}>
          <h3>Shipped</h3>
          <h2>
            {orders.filter((order) => order.status === 'Shipped').length}
          </h2>
        </div>

        <div style={styles.summaryCard}>
          <h3>Delivered</h3>
          <h2>
            {orders.filter((order) => order.status === 'Delivered').length}
          </h2>
        </div>
      </div>

      <h2>All Customer Orders</h2>

      {orders.length === 0 && !error && (
        <p>No orders found.</p>
      )}

      {orders.map((order) => (
        <div key={order._id} style={styles.orderCard}>
          <div style={styles.header}>
            <div>
              <h3>{order.orderId}</h3>
              <p>{formatDate(order.createdAt)}</p>
            </div>

            <div>
              <strong>₹{order.grandTotal.toLocaleString('en-IN')}</strong>
              <p>{order.status}</p>
            </div>
          </div>

          <div style={styles.section}>
            <h3>Customer Details</h3>
            <p><strong>Name:</strong> {order.customer.fullName}</p>
            <p><strong>Email:</strong> {order.customer.email}</p>
            <p><strong>Phone:</strong> {order.customer.phone}</p>
            <p>
              <strong>Address:</strong>{' '}
              {order.customer.address}, {order.customer.city},{' '}
              {order.customer.state} - {order.customer.pincode}
            </p>
          </div>

          <div style={styles.section}>
            <h3>Ordered Products</h3>

            {order.items.map((item, index) => (
              <div key={`${item.id}-${index}`}>
                <p>
                  <strong>{item.name}</strong>
                  {' '} | Size: {item.selectedSize}
                  {' '} | Quantity: {item.quantity}
                  {' '} | ₹{item.price.toLocaleString('en-IN')}
                </p>
              </div>
            ))}
          </div>

          <div style={styles.section}>
            <h3>Payment Details</h3>
            <p><strong>Subtotal:</strong> ₹{order.subtotal}</p>
            <p><strong>Shipping:</strong> ₹{order.shipping}</p>
            <p><strong>Grand Total:</strong> ₹{order.grandTotal}</p>
            <p><strong>Payment Method:</strong> {order.paymentMethod}</p>
            <p><strong>Payment Status:</strong> {order.paymentStatus}</p>
          </div>

          <div style={styles.section}>
            <h3>Update Order Status</h3>

            <select
              style={styles.select}
              value={order.status}
              disabled={updatingId === order._id}
              onChange={(event) =>
                handleStatusChange(order._id, event.target.value)
              }
            >
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            {updatingId === order._id && (
              <span> Updating...</span>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

export default AdminOrders
