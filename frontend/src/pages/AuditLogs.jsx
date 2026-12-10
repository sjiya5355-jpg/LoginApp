import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import API from '../api'
import Table from '../components/Table'
import Button from '../components/Button'

function AuditLogs() {
  const navigate = useNavigate()
  const [logs, setLogs] = useState([])

  useEffect(() => {
    const load = async () => {
      try {
        const res = await API.get('/audit')
        setLogs(res.data)
      } catch (error) {
        alert(error.response?.data?.message || 'Unable to load audit logs')
      }
    }
    load()
  }, [])

  const show = (data) => (data ? JSON.stringify(data) : '-')

  return (
    <div style={{ padding: '20px' }}>
      <h1>Audit Logs</h1>
      <Button onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>

      <Table
        columns={[
          { key: 'id', label: 'ID' },
          { key: 'table_name', label: 'Table' },
          { key: 'action_type', label: 'Action' },
          { key: 'record_id', label: 'Record' },
          { key: 'old_data', label: 'Old Data', render: (l) => show(l.old_data) },
          { key: 'new_data', label: 'New Data', render: (l) => show(l.new_data) },
          { key: 'performed_by', label: 'By' },
          { key: 'created_at', label: 'When', render: (l) => String(l.created_at).slice(0, 16).replace('T', ' ') },
        ]}
        data={logs}
        emptyText="No audit logs yet"
      />
    </div>
  )
}

export default AuditLogs