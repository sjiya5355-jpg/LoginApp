import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import API from '../api'
import Button from '../components/Button'

function Notifications() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])

  const loadData = async () => {
    try {
      const res = await API.get('/notifications')
      setItems(res.data)
    } catch (error) {
      alert('Unable to load notifications')
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const markRead = async (id) => {
    await API.put(`/notifications/${id}/read`)
    loadData()
  }

  const markAllRead = async () => {
    await API.put('/notifications/read-all')
    loadData()
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>Notifications</h1>
      <Button onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>
      <Button color="#6b7280" onClick={markAllRead}>Mark all as read</Button>

      {items.length === 0 && <p>No notifications yet</p>}

      {items.map((n) => (
        <div
          key={n.id}
          style={{
            border: '1px solid gray',
            padding: '10px',
            margin: '10px 0',
            background: n.is_read ? 'transparent' : 'rgba(37, 99, 235, 0.15)',
          }}
        >
          <strong>{n.title}</strong>
          <p style={{ margin: '4px 0' }}>{n.message}</p>
          <small>{String(n.created_at).slice(0, 16).replace('T', ' ')}</small>{' '}
          {!n.is_read && (
            <Button onClick={() => markRead(n.id)}>Mark read</Button>
          )}
        </div>
      ))}
    </div>
  )
}

export default Notifications