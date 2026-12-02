
import { useEffect, useState, type FormEvent, type ChangeEvent, type CSSProperties } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'

type Product = {
  _id: string
  id: number
  name: string
  category: string
  price: number
  image: string
  tag?: string
  description: string
}

const emptyForm = {
  name: '',
  category: 'Men',
  price: '',
  image: '',
  tag: '',
  description: '',
}

function AdminDashboard() {
  const navigate = useNavigate()

  const [products, setProducts] = useState<Product[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const token = localStorage.getItem('shopsphere_token')

  const headers = {
    Authorization: `Bearer ${token}`,
  }

  const fetchProducts = async () => {
    try {
      setError('')
      const response = await axios.get('/api/products')
      setProducts(response.data.products || [])
    } catch {
      setError('Unable to load products. Please refresh the page.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setSaving(true)
    setError('')
    setMessage('')

    const productData = {
      ...form,
      price: Number(form.price),
    }

    try {
      if (editingId !== null) {
        await axios.put(
          `/api/products/${editingId}`,
          productData,
          { headers }
        )

        setMessage('Product updated successfully!')
      } else {
        await axios.post(
          '/api/products',
          productData,
          { headers }
        )

        setMessage('Product added successfully!')
      }

      resetForm()
      await fetchProducts()
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        'Unable to save product. Please check your details.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (product: Product) => {
    setEditingId(product.id)

    setForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      image: product.image,
      tag: product.tag || '',
      description: product.description,
    })

    setMessage('')
    setError('')

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (product: Product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    )

    if (!confirmed) return

    try {
      setError('')
      setMessage('')

      await axios.delete(`/api/products/${product.id}`, {
        headers,
      })

      setMessage('Product deleted successfully!')
      await fetchProducts()
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        'Unable to delete this product.'
      )
    }
  }

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <p style={styles.brand}>SHOPSPHERE</p>

          <h1 style={styles.heading}>
            Admin Dashboard
          </h1>

          <p style={styles.subtitle}>
            Manage your store and products
          </p>
        </div>

        <div style={styles.headerActions}>
          <button
            style={styles.backButton}
            onClick={() => navigate('/admin/orders')}
          >
            Manage Orders
          </button>

          <button
            style={styles.backButton}
            onClick={() => navigate('/')}
          >
            View Store ↗
          </button>
        </div>
      </header>

      <main style={styles.container}>
        <section style={styles.stats}>
          <div style={styles.statCard}>
            <p style={styles.statLabel}>
              TOTAL PRODUCTS
            </p>

            <h2 style={styles.statNumber}>
              {products.length}
            </h2>
          </div>

          <div style={styles.statCard}>
            <p style={styles.statLabel}>
              MEN'S PRODUCTS
            </p>

            <h2 style={styles.statNumber}>
              {products.filter((p) => p.category === 'Men').length}
            </h2>
          </div>

          <div style={styles.statCard}>
            <p style={styles.statLabel}>
              WOMEN'S PRODUCTS
            </p>

            <h2 style={styles.statNumber}>
              {products.filter((p) => p.category === 'Women').length}
            </h2>
          </div>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>
            {editingId !== null ? 'Edit Product' : 'Add New Product'}
          </h2>

          <form onSubmit={handleSubmit} style={styles.form}>
            <label style={styles.label}>
              Product Name

              <input
                style={styles.input}
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter product name"
                required
              />
            </label>

            <div style={styles.formRow}>
              <label style={styles.label}>
                Category

                <select
                  style={styles.input}
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                >
                  <option value="Men">Men</option>
                  <option value="Women">Women</option>
                </select>
              </label>

              <label style={styles.label}>
                Price (₹)

                <input
                  style={styles.input}
                  type="number"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  placeholder="Enter price"
                  min="1"
                  required
                />
              </label>
            </div>

            <label style={styles.label}>
              Image URL

              <input
                style={styles.input}
                name="image"
                value={form.image}
                onChange={handleChange}
                placeholder="https://example.com/image.jpg"
                required
              />
            </label>

            <label style={styles.label}>
              Product Tag (Optional)

              <input
                style={styles.input}
                name="tag"
                value={form.tag}
                onChange={handleChange}
                placeholder="NEW, BESTSELLER, etc."
              />
            </label>

            <label style={styles.label}>
              Description

              <textarea
                style={styles.textarea}
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe your product..."
                rows={4}
                required
              />
            </label>

            {error && (
              <p style={styles.error}>
                {error}
              </p>
            )}

            {message && (
              <p style={styles.success}>
                {message}
              </p>
            )}

            <div style={styles.formActions}>
              <button
                type="submit"
                style={styles.primaryButton}
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId !== null
                    ? 'Update Product'
                    : 'Add Product'}
              </button>

              {editingId !== null && (
                <button
                  type="button"
                  style={styles.cancelButton}
                  onClick={resetForm}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </section>

        <section style={styles.panel}>
          <div style={styles.listHeader}>
            <h2 style={styles.sectionTitle}>
              All Products
            </h2>

            <span style={styles.count}>
              {products.length} products
            </span>
          </div>

          {loading ? (
            <p>Loading products...</p>
          ) : products.length === 0 ? (
            <p>No products found.</p>
          ) : (
            <div style={styles.productList}>
              {products.map((product) => (
                <article
                  key={product._id}
                  style={styles.productRow}
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    style={styles.productImage}
                  />

                  <div style={styles.productDetails}>
                    <strong>{product.name}</strong>

                    <span style={styles.muted}>
                      {product.category} · ₹
                      {product.price.toLocaleString('en-IN')}
                    </span>

                    <span style={styles.productId}>
                      Product ID: {product.id}
                    </span>
                  </div>

                  <div style={styles.productActions}>
                    <button
                      style={styles.editButton}
                      onClick={() => handleEdit(product)}
                    >
                      Edit
                    </button>

                    <button
                      style={styles.deleteButton}
                      onClick={() => handleDelete(product)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: '100vh',
    background: '#f5f5f2',
    color: '#20201e',
    fontFamily: 'Arial, sans-serif',
  },

  header: {
    background: '#171715',
    color: '#fff',
    padding: '30px 6%',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 20,
    flexWrap: 'wrap',
  },

  headerActions: {
    display: 'flex',
    gap: 12,
    flexWrap: 'wrap',
  },

  brand: {
    letterSpacing: '3px',
    fontSize: 12,
    margin: '0 0 10px',
  },

  heading: {
    fontSize: 30,
    margin: 0,
  },

  subtitle: {
    color: '#bdbdb7',
    marginBottom: 0,
  },

  backButton: {
    padding: '12px 20px',
    background: '#fff',
    color: '#171715',
    border: 'none',
    cursor: 'pointer',
  },

  container: {
    maxWidth: 1150,
    margin: '35px auto',
    padding: '0 20px',
  },

  stats: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: 18,
    marginBottom: 25,
  },

  statCard: {
    background: '#fff',
    padding: 22,
    border: '1px solid #e7e7e2',
  },

  statLabel: {
    color: '#777',
    fontSize: 12,
    letterSpacing: 1,
  },

  statNumber: {
    fontSize: 30,
    margin: '12px 0 0',
  },

  panel: {
    background: '#fff',
    padding: 25,
    border: '1px solid #e7e7e2',
    marginBottom: 25,
  },

  sectionTitle: {
    fontSize: 21,
    margin: '0 0 22px',
  },

  form: {
    display: 'grid',
    gap: 16,
  },

  formRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: 16,
  },

  label: {
    display: 'grid',
    gap: 8,
    fontSize: 13,
    fontWeight: 600,
  },

  input: {
    width: '100%',
    boxSizing: 'border-box',
    padding: 12,
    border: '1px solid #d8d8d2',
    background: '#fff',
    fontSize: 14,
  },

  textarea: {
    width: '100%',
    boxSizing: 'border-box',
    padding: 12,
    border: '1px solid #d8d8d2',
    resize: 'vertical',
    fontFamily: 'inherit',
    fontSize: 14,
  },

  formActions: {
    display: 'flex',
    gap: 12,
    flexWrap: 'wrap',
  },

  primaryButton: {
    background: '#171715',
    color: '#fff',
    border: 'none',
    padding: '13px 22px',
    cursor: 'pointer',
  },

  cancelButton: {
    background: '#eee',
    border: 'none',
    padding: '13px 22px',
    cursor: 'pointer',
  },

  error: {
    color: '#b42318',
    margin: 0,
  },

  success: {
    color: '#16713a',
    margin: 0,
  },

  listHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
  },

  count: {
    color: '#777',
    fontSize: 13,
  },

  productList: {
    display: 'grid',
    gap: 12,
  },

  productRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 15,
    borderTop: '1px solid #eee',
    padding: '15px 0',
    flexWrap: 'wrap',
  },

  productImage: {
    width: 65,
    height: 75,
    objectFit: 'cover',
    background: '#eee',
  },

  productDetails: {
    display: 'grid',
    gap: 5,
    flex: 1,
    minWidth: 150,
  },

  muted: {
    color: '#666',
    fontSize: 13,
  },

  productId: {
    color: '#999',
    fontSize: 11,
  },

  productActions: {
    display: 'flex',
    gap: 8,
  },

  editButton: {
    background: '#eee',
    border: 'none',
    padding: '9px 15px',
    cursor: 'pointer',
  },

  deleteButton: {
    background: '#a52a2a',
    color: '#fff',
    border: 'none',
    padding: '9px 15px',
    cursor: 'pointer',
  },
}

export default AdminDashboard
