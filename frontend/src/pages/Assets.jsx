import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import API from '../api'
import { useAuth } from '../context/AuthContext'
import Table from '../components/Table'
import Button from '../components/Button'
import Modal from '../components/Modal'

function Assets() {
  const navigate = useNavigate()
  const { role } = useAuth()
  const canManage = ['hr', 'admin'].includes(role)

  const [assets, setAssets] = useState([])
  const [myAssets, setMyAssets] = useState([])
  const [employees, setEmployees] = useState([])

  // add asset form
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [type, setType] = useState('')
  const [date, setDate] = useState('')
  const [cost, setCost] = useState('')

  // assign popup
  const [assignAsset, setAssignAsset] = useState(null)
  const [employeeId, setEmployeeId] = useState('')

  // history popup
  const [historyAsset, setHistoryAsset] = useState(null)
  const [history, setHistory] = useState([])

  const loadData = async () => {
    try {
      const res = await API.get('/assets')
      const mine = await API.get('/assets/my')
      setAssets(res.data)
      setMyAssets(mine.data)
      if (canManage) {
        const emp = await API.get('/employees')
        setEmployees(emp.data)
      }
    } catch (error) {
      alert('Unable to load assets')
    }
  }

  useEffect(() => {
    loadData()
  }, [role])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await API.post('/assets', {
        asset_code: code,
        asset_name: name,
        asset_type: type,
        purchase_date: date,
        purchase_cost: Number(cost),
      })
      setCode('')
      setName('')
      setType('')
      setDate('')
      setCost('')
      loadData()
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to add asset')
    }
  }

  const handleAssign = async () => {
    if (!employeeId) {
      alert('Please select an employee')
      return
    }
    try {
      await API.post(`/assets/${assignAsset.id}/assign`, {
        employee_id: Number(employeeId),
      })
      setAssignAsset(null)
      setEmployeeId('')
      loadData()
    } catch (error) {
      alert(error.response?.data?.message || 'Assign failed')
    }
  }

  const handleReturn = async (asset) => {
    const status = window.prompt(
      'Type one: Returned, Damaged or Lost',
      'Returned'
    )
    if (status === null) return
    try {
      await API.post(`/assets/${asset.id}/return`, { status })
      loadData()
    } catch (error) {
      alert(error.response?.data?.message || 'Return failed')
    }
  }

  const openHistory = async (asset) => {
    try {
      const res = await API.get(`/assets/${asset.id}/history`)
      setHistory(res.data)
      setHistoryAsset(asset)
    } catch (error) {
      alert('Unable to load history')
    }
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>Assets</h1>
      <Button onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>

      {canManage && (
        <>
          <h3>Add Asset</h3>
          <form onSubmit={handleCreate}>
            <input placeholder="Code (LAP-003)" value={code} onChange={(e) => setCode(e.target.value)} required />{' '}
            <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />{' '}
            <input placeholder="Type (Laptop)" value={type} onChange={(e) => setType(e.target.value)} required />{' '}
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />{' '}
            <input type="number" placeholder="Cost" value={cost} onChange={(e) => setCost(e.target.value)} required />{' '}
            <Button type="submit">Add</Button>
          </form>
        </>
      )}

      <h3>All Assets</h3>
      <Table
        columns={[
          { key: 'asset_code', label: 'Code' },
          { key: 'asset_name', label: 'Name' },
          { key: 'asset_type', label: 'Type' },
          { key: 'purchase_cost', label: 'Cost' },
          { key: 'status', label: 'Status' },
          { key: 'assigned_to', label: 'Assigned To', render: (a) => a.assigned_to || '-' },
          {
            key: 'action',
            label: 'Action',
            render: (a) => (
              <>
                <Button color="#6b7280" onClick={() => openHistory(a)}>History</Button>
                {canManage && a.status === 'Available' && (
                  <Button onClick={() => setAssignAsset(a)}>Assign</Button>
                )}
                {canManage && a.status === 'Allocated' && (
                  <Button color="#dc2626" onClick={() => handleReturn(a)}>Return</Button>
                )}
              </>
            ),
          },
        ]}
        data={assets}
        emptyText="No assets yet"
      />

      <h3>My Assets</h3>
      <Table
        columns={[
          { key: 'asset_code', label: 'Code' },
          { key: 'asset_name', label: 'Name' },
          { key: 'asset_type', label: 'Type' },
          { key: 'allocated_date', label: 'Given On', render: (a) => String(a.allocated_date).slice(0, 10) },
          { key: 'status', label: 'Status' },
        ]}
        data={myAssets}
        emptyText="No assets assigned to you"
      />

      <Modal
        open={Boolean(assignAsset)}
        title={`Assign ${assignAsset?.asset_name || ''}`}
        onClose={() => setAssignAsset(null)}
      >
        <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
          <option value="">Select employee</option>
          {employees.map((emp) => (
            <option key={emp.id} value={emp.users?.id}>
              {emp.users?.name}
            </option>
          ))}
        </select>{' '}
        <Button onClick={handleAssign}>Assign</Button>
      </Modal>

      <Modal
        open={Boolean(historyAsset)}
        title={`History: ${historyAsset?.asset_name || ''}`}
        onClose={() => setHistoryAsset(null)}
      >
        <Table
          columns={[
            { key: 'action', label: 'Action' },
            { key: 'remarks', label: 'Remarks' },
            { key: 'done_by', label: 'By' },
            { key: 'created_at', label: 'When', render: (h) => String(h.created_at).slice(0, 10) },
          ]}
          data={history}
          emptyText="No history"
        />
      </Modal>
    </div>
  )
}

export default Assets