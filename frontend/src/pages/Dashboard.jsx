import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import API from '../api'
import { setUser, logout } from '../redux/authSlice'
import { useAuth } from '../context/AuthContext'
import Card from '../components/Card'
import Loader from '../components/Loader'

function Dashboard() {
  const navigate = useNavigate()
  const dispatch = useDispatch()


  const user = useSelector((state) => state.auth.user)
  const token = useSelector((state) => state.auth.token)
  const { role } = useAuth()

  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)
  const [unread, setUnread] = useState(0)

  const fetchStats = async () => {
    try {
      const res = await API.get('/dashboard/stats')
      setStats(res.data)
      const n = await API.get('/notifications/unread-count')
      setUnread(n.data.count)
    } catch (error) {
      console.log('Unable to load stats', error)
    }
  }

  useEffect(() => {
    if (!token) {
      navigate('/')
      return
    }

    const fetchProfile = async () => {
      try {
        const response = await API.get('/users/profile', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        dispatch(setUser(response.data.user))
        fetchStats()
      } catch (error) {
        alert('Unable to load profile. Please login again.')
        dispatch(logout())
        localStorage.removeItem('token')
        navigate('/')
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [navigate, dispatch, token])

  const handleLogout = () => {
    dispatch(logout())
    localStorage.removeItem('token')
    localStorage.removeItem('refreshToken')
    alert('Logged out successfully!')
    navigate('/')
  }

  if (loading) {
    return <Loader text="Loading profile..." />
  }

  return (
    <div className="container">
      <div className="form-box">
        <h1>Welcome to Dashboard! 🎉</h1>

        {user && (
          <>
            <h2>Hello, {user.name}!</h2>
            <p><strong>Name:</strong> {user.name}</p>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>User ID:</strong> {user.id}</p>
            <p><b>Role:</b> {user.role}</p>
            <p><b>Last Login:</b> {new Date(user.last_login).toLocaleString()}</p>
          </>
        )}
        {/* NEW: stats cards */}
        {stats && (
          <div style={{ display: 'flex', gap: '10px', margin: '15px 0', flexWrap: 'wrap' }}>
            <Card title="Employees" value={stats.totalEmployees} />
            <Card title="Departments" value={stats.totalDepartments} />
            <Card title="Skills" value={stats.totalSkills} />
            <Card title="Images" value={stats.totalImages} />
            <Card title="Leave Requests" value={stats.totalLeaveRequests} />
            <Card title="Pending" value={stats.pendingLeaves} />
            <Card title="Approved" value={stats.approvedLeaves} />
            <Card title="Rejected" value={stats.rejectedLeaves} />
          </div>
        )}

        <button onClick={() => navigate('/employees')}>
          View Employees
        </button>
        <button onClick={() => navigate('/departments')}>Departments</button>
        <button onClick={() => navigate('/skills')}>Skills</button>
        <button onClick={() => navigate('/leaves')}>My leaves</button>
        <button onClick={() => navigate('/assets')}>Assets</button>
        <button onClick={() => navigate('/notifications')}>
          Notifications {unread > 0 && `(${unread})`}
        </button>
        {['manager', 'hr', 'admin'].includes(role) && (
          <button onClick={() => navigate('/approvals')}>Approvals</button>
        )}
        {['hr', 'admin'].includes(role) && (
          <button onClick={() => navigate('/reports')}>Reports</button>
        )}
        {['manager', 'hr', 'admin'].includes(role) && (
          <button onClick={() => navigate('/analytics')}>Analytics</button>
        )}
        {role === 'admin' && (
          <button onClick={() => navigate('/audit')}>Audit Logs</button>
        )}
        <button onClick={handleLogout}>
          Logout
        </button>
      </div>
    </div>
  )
}

export default Dashboard