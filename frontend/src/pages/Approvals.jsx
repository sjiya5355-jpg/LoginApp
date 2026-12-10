import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import API from '../api'

function Approvals() {
  const navigate = useNavigate()
  const [leaves, setLeaves] = useState([])

  const loadPending = async () => {
    try {
      const res = await API.get('/leaves/pending')
      setLeaves(res.data)
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to load pending leaves')
    }
  }

  useEffect(() => {
    loadPending()
  }, [])

  const handleApprove = async (id) => {
    if (!window.confirm('Approve this leave?')) return
    try {
      await API.put(`/leaves/${id}/approve`, { remarks: 'Approved' })
      loadPending()
    } catch (error) {
      alert(error.response?.data?.message || 'Approve failed')
    }
  }

  const handleReject = async (id) => {
    const remarks = window.prompt('Reason for rejection?')
    if (remarks === null) return
    try {
      await API.put(`/leaves/${id}/reject`, { remarks })
      loadPending()
    } catch (error) {
      alert(error.response?.data?.message || 'Reject failed')
    }
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>Leave Approvals</h1>
      <button onClick={() => navigate('/dashboard')}>Back to Dashboard</button>

      <table border="1" cellPadding="8" style={{ marginTop: '15px' }}>
        <thead>
          <tr>
            <th>ID</th>
            <th>Employee</th>
            <th>Type</th>
            <th>From</th>
            <th>To</th>
            <th>Days</th>
            <th>Reason</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {leaves.length === 0 && (
            <tr>
              <td colSpan="8">No pending leaves</td>
            </tr>
          )}
          {leaves.map((l) => (
            <tr key={l.id}>
              <td>{l.id}</td>
              <td>{l.users?.name}</td>
              <td>{l.leave_types?.leave_name}</td>
              <td>{String(l.from_date).slice(0, 10)}</td>
              <td>{String(l.to_date).slice(0, 10)}</td>
              <td>{l.total_days}</td>
              <td>{l.reason}</td>
              <td>
                <button onClick={() => handleApprove(l.id)}>Approve</button>{' '}
                <button onClick={() => handleReject(l.id)}>Reject</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default Approvals