
import { useState, type FormEvent, type ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import axios from 'axios'
import './Checkout.css'

type RazorpayPaymentResponse = {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

type RazorpayOptions = {
  key: string
  amount: number
  currency: string
  name: string
  description: string
  order_id: string
  prefill: {
    name: string
    email: string
    contact: string
  }
  theme: {
    color: string
  }
  handler: (response: RazorpayPaymentResponse) => void
  modal: {
    ondismiss: () => void
  }
}

type RazorpayInstance = {
  open: () => void
  on: (event: string, callback: (response: any) => void) => void
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true)
      return
    }

    const existingScript = document.getElementById('razorpay-checkout')

    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(true))
      existingScript.addEventListener('error', () => resolve(false))
      return
    }

    const script = document.createElement('script')
    script.id = 'razorpay-checkout'
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)

    document.body.appendChild(script)
  })
}

function Checkout() {
  const { cartItems, totalPrice, totalItems, clearCart } = useCart()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  })

  const [paymentMethod, setPaymentMethod] = useState<
    'Cash on Delivery' | 'Razorpay'
  >('Cash on Delivery')

  const [placingOrder, setPlacingOrder] = useState(false)

  const shipping = totalPrice >= 2999 ? 0 : 99
  const grandTotal = totalPrice + shipping

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!cartItems.length || placingOrder) return

    setPlacingOrder(true)

    try {
      const token = localStorage.getItem('shopsphere_token')

      if (!token) {
        navigate('/login')
        return
      }

      const headers = {
        Authorization: `Bearer ${token}`,
      }

      // Existing Cash on Delivery flow
      if (paymentMethod === 'Cash on Delivery') {
        const response = await axios.post(
          '/api/orders',
          {
            customer: form,
            items: cartItems,
            paymentMethod: 'Cash on Delivery',
          },
          { headers }
        )

        localStorage.setItem(
          'shopsphere-last-order',
          JSON.stringify(response.data.order)
        )

        clearCart()
        navigate('/order-success')
        return
      }

      // Load Razorpay Checkout
      const scriptLoaded = await loadRazorpayScript()

      if (!scriptLoaded || !window.Razorpay) {
        throw new Error('Unable to load Razorpay Checkout. Please try again.')
      }

      // Create Razorpay order on our backend
      const response = await axios.post(
        '/api/orders/razorpay/create-order',
        {
          customer: form,
          items: cartItems,
        },
        { headers }
      )

      const {
        keyId,
        amount,
        currency,
        razorpayOrderId,
      } = response.data

      if (!keyId || !razorpayOrderId) {
        throw new Error('Unable to initialize online payment.')
      }

      const options: RazorpayOptions = {
        key: keyId,
        amount,
        currency,
        name: 'ShopSphere',
        description: 'Order Payment',
        order_id: razorpayOrderId,

        prefill: {
          name: form.fullName,
          email: form.email,
          contact: form.phone,
        },

        theme: {
          color: '#171717',
        },

        handler: async (paymentResponse) => {
          try {
            // Verify payment on our backend
            const verificationResponse = await axios.post(
              '/api/orders/razorpay/verify',
              paymentResponse,
              { headers }
            )

            const verifiedOrder = verificationResponse.data.order

            localStorage.setItem(
              'shopsphere-last-order',
              JSON.stringify(verifiedOrder)
            )

            clearCart()
            navigate('/order-success')
          } catch (error) {
            console.error('Payment verification failed:', error)
            setPlacingOrder(false)

            alert(
              axios.isAxiosError(error)
                ? error.response?.data?.message ||
                    'Payment verification failed. Please contact support.'
                : 'Payment verification failed. Please contact support.'
            )
          }
        },

        modal: {
          ondismiss: () => {
            setPlacingOrder(false)
          },
        },
      }

      const razorpay = new window.Razorpay(options)

      razorpay.on('payment.failed', (response) => {
        console.error('Razorpay payment failed:', response)
        setPlacingOrder(false)

        alert(
          response.error?.description ||
            'Payment failed. Please try again.'
        )
      })

      razorpay.open()
    } catch (error) {
      console.error('Checkout error:', error)

      if (axios.isAxiosError(error)) {
        alert(
          error.response?.data?.message ||
            'Unable to place your order. Please try again.'
        )
      } else {
        alert(
          error instanceof Error
            ? error.message
            : 'Something went wrong. Please try again.'
        )
      }

      setPlacingOrder(false)
    }
  }

  if (cartItems.length === 0) {
    return (
      <main className="checkout-empty">
        <h1>Your bag is empty.</h1>
        <p>Add something to your bag before checkout.</p>
        <Link to="/">CONTINUE SHOPPING</Link>
      </main>
    )
  }

  return (
    <main className="checkout-page">
      <div className="checkout-heading">
        <p>SHOPSPHERE / CHECKOUT</p>
        <h1>Almost yours.</h1>
        <span>Complete your details to place your order.</span>
      </div>

      <form className="checkout-layout" onSubmit={handleSubmit}>
        <div className="checkout-form">

          <section className="checkout-section">
            <span className="checkout-step">01</span>
            <div>
              <h2>Contact information</h2>
              <p>Where can we reach you?</p>
            </div>

            <div className="checkout-fields">
              <label>
                Full name
                <input
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder="Your full name"
                  required
                  minLength={2}
                  autoComplete="name"
                />
              </label>

              <label>
                Email address
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                />
              </label>

              <label>
                Phone number
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="10-digit mobile number"
                  pattern="[6-9][0-9]{9}"
                  title="Enter a valid 10-digit Indian mobile number"
                  required
                  autoComplete="tel"
                />
              </label>
            </div>
          </section>

          <section className="checkout-section">
            <span className="checkout-step">02</span>
            <div>
              <h2>Delivery address</h2>
              <p>Where should we deliver your order?</p>
            </div>

            <div className="checkout-fields">
              <label>
                Street address
                <input
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="House number, street, area"
                  required
                  autoComplete="street-address"
                />
              </label>

              <div className="checkout-two-columns">
                <label>
                  City
                  <input
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="City"
                    required
                    autoComplete="address-level2"
                  />
                </label>

                <label>
                  State
                  <input
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    placeholder="State"
                    required
                    autoComplete="address-level1"
                  />
                </label>
              </div>

              <label>
                PIN code
                <input
                  name="pincode"
                  value={form.pincode}
                  onChange={handleChange}
                  placeholder="6-digit PIN code"
                  pattern="[0-9]{6}"
                  required
                  autoComplete="postal-code"
                />
              </label>
            </div>
          </section>

          <section className="checkout-section payment-section">
            <span className="checkout-step">03</span>
            <div>
              <h2>Payment method</h2>
              <p>Choose how you want to pay.</p>
            </div>

            <label className="payment-option">
              <div>
                <strong>Cash on Delivery</strong>
                <p>Pay when your order arrives.</p>
              </div>

              <input
                type="radio"
                name="paymentMethod"
                value="Cash on Delivery"
                checked={paymentMethod === 'Cash on Delivery'}
                onChange={() => setPaymentMethod('Cash on Delivery')}
              />
            </label>

            <label className="payment-option">
              <div>
                <strong>Pay Online with Razorpay</strong>
                <p>Pay securely using UPI, cards or net banking.</p>
              </div>

              <input
                type="radio"
                name="paymentMethod"
                value="Razorpay"
                checked={paymentMethod === 'Razorpay'}
                onChange={() => setPaymentMethod('Razorpay')}
              />
            </label>
          </section>

          <button
            type="submit"
            className="place-order-button"
            disabled={placingOrder}
          >
            {placingOrder
              ? 'PROCESSING...'
              : paymentMethod === 'Razorpay'
                ? `PAY ₹${grandTotal.toLocaleString('en-IN')}`
                : `PLACE ORDER — ₹${grandTotal.toLocaleString('en-IN')}`}
          </button>

          <p className="checkout-terms">
            By placing your order, you agree to our shopping terms.
          </p>
        </div>

        <aside className="checkout-summary">
          <h2>Your order</h2>

          <p className="summary-count">{totalItems} items</p>

          {cartItems.map((item) => (
            <div
              className="checkout-product"
              key={`${item.id}-${item.selectedSize}`}
            >
              <img src={item.image} alt={item.name} />
              <div>
                <h3>{item.name}</h3>
                <p>Size: {item.selectedSize} · Qty: {item.quantity}</p>
                <strong>
                  ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                </strong>
              </div>
            </div>
          ))}

          <div className="checkout-price-row">
            <span>Subtotal</span>
            <span>₹{totalPrice.toLocaleString('en-IN')}</span>
          </div>

          <div className="checkout-price-row">
            <span>Shipping</span>
            <span>{shipping === 0 ? 'FREE' : `₹${shipping}`}</span>
          </div>

          <div className="checkout-grand-total">
            <span>Total</span>
            <strong>₹{grandTotal.toLocaleString('en-IN')}</strong>
          </div>

          <p className="checkout-delivery-note">
            {shipping === 0
              ? 'Your order qualifies for free shipping.'
              : `Add ₹${(2999 - totalPrice).toLocaleString('en-IN')} more for free shipping.`}
          </p>
        </aside>
      </form>
    </main>
  )
}

export default Checkout
