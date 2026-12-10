import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLeave } from '../hooks/useLeave'
import Table from '../components/Table'
import Button from '../components/Button'

function Leaves() {
  const navigate = useNavigate()
  const { types, balance, leaves, applyLeave } = useLeave()

  const [leaveTypeId, setLeaveTypeId] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [reason, setReason] = useState('')

  const handleApply = async (e) => {
    e.preventDefault()
    try {
      await applyLeave({
        leave_type_id: leaveTypeId,
        from_date: fromDate,
        to_date: toDate,
        reason,
      })
      alert('Leave applied successfully')
      setLeaveTypeId('')
      setFromDate('')
      setToDate('')
      setReason('')
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to apply leave')
    }
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>My Leaves</h1>
      <Button onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>

      <h3>Leave Balance</h3>
      <Table
        columns={[
          { key: 'type', label: 'Leave Type', render: (b) => b.leave_types?.leave_name },
          { key: 'available_days', label: 'Available Days' },
        ]}
        data={balance}
      />

      <h3>Apply Leave</h3>
      <form onSubmit={handleApply}>
        <select
          value={leaveTypeId}
          onChange={(e) => setLeaveTypeId(e.target.value)}
          required
        >
          <option value="">Select leave type</option>
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.leave_name}
            </option>
          ))}
        </select>{' '}
        <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} required />{' '}
        <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} required />{' '}
        <input
          type="text"
          placeholder="Reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
        />{' '}
        <Button type="submit">Apply</Button>
      </form>

      <h3>Leave History</h3>
      <Table
        columns={[
          { key: 'id', label: 'ID' },
          { key: 'type', label: 'Type', render: (l) => l.leave_types?.leave_name },
          { key: 'from', label: 'From', render: (l) => String(l.from_date).slice(0, 10) },
          { key: 'to', label: 'To', render: (l) => String(l.to_date).slice(0, 10) },
          { key: 'total_days', label: 'Days' },
          { key: 'reason', label: 'Reason' },
          { key: 'status', label: 'Status' },
        ]}
        data={leaves}
        emptyText="No leaves applied yet"
      />
    </div>
  )
}

export default Leaves