import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import API from '../api'

function Reports() {
  const navigate = useNavigate()
  const [data, setData] = useState(null)

  useEffect(() => {
    const load = async () => {
      try {
        const res = await API.get('/reports')
        setData(res.data)
      } catch (error) {
        alert(error.response?.data?.message || 'Unable to load reports')
      }
    }
    load()
  }, [])

  if (!data) {
    return (
      <div style={{ padding: '20px' }}>
        <h2>Loading reports...</h2>
        <button onClick={() => navigate('/dashboard')}>Back to Dashboard</button>
      </div>
    )
  }

  const mostAbsent = data.employeeWise[0]

  return (
    <div style={{ padding: '20px' }}>
      <h1>HR Reports</h1>
      <button onClick={() => navigate('/dashboard')}>Back to Dashboard</button>

      <h3>Most Absent Employee</h3>
      <p>
        {mostAbsent
          ? `${mostAbsent.name} (${mostAbsent.total_days} days)`
          : 'No data yet'}
      </p>

      <h3>Employee Wise Leave</h3>
      <table border="1" cellPadding="8">
        <thead>
          <tr>
            <th>Rank</th>
            <th>Employee</th>
            <th>Requests</th>
            <th>Total Days</th>
            <th>Avg Days</th>
          </tr>
        </thead>
        <tbody>
          {data.employeeWise.map((r) => (
            <tr key={r.name}>
              <td>{r.rank_no}</td>
              <td>{r.name}</td>
              <td>{r.requests}</td>
              <td>{r.total_days}</td>
              <td>{r.avg_days}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Department Wise Leave</h3>
      <table border="1" cellPadding="8">
        <thead>
          <tr>
            <th>Department</th>
            <th>Requests</th>
            <th>Total Days</th>
          </tr>
        </thead>
        <tbody>
          {data.departmentWise.length === 0 && (
            <tr>
              <td colSpan="3">No data yet</td>
            </tr>
          )}
          {data.departmentWise.map((r) => (
            <tr key={r.department_name}>
              <td>{r.department_name}</td>
              <td>{r.requests}</td>
              <td>{r.total_days}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Monthly Leave Trend</h3>
      <table border="1" cellPadding="8">
        <thead>
          <tr>
            <th>Month</th>
            <th>Requests</th>
          </tr>
        </thead>
        <tbody>
          {data.monthlyTrend.map((r) => (
            <tr key={r.month}>
              <td>{r.month}</td>
              <td>{r.requests}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Leave Balance Report</h3>
      <table border="1" cellPadding="8">
        <thead>
          <tr>
            <th>Employee</th>
            <th>Leave Type</th>
            <th>Available Days</th>
          </tr>
        </thead>
        <tbody>
          {data.balances.map((r, i) => (
            <tr key={i}>
              <td>{r.name}</td>
              <td>{r.leave_name}</td>
              <td>{r.available_days}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default Reports