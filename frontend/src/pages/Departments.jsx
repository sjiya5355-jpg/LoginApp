import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import API from '../api'

function Departments() {
  const navigate = useNavigate()
  const [departments, setDepartments] = useState([])
  const [name, setName] = useState('')
  const [editId, setEditId] = useState(null) // NEW
  const [editName, setEditName] = useState('') // NEW

  const loadDepartments = async () => {
    try {
      const res = await API.get('/departments')
      setDepartments(res.data)
    } catch (error) {
      alert('Unable to load departments')
    }
  }

  useEffect(() => {
    loadDepartments()
  }, [])

  const handleAdd = async (e) => {
    e.preventDefault()
    try {
      await API.post('/departments', { department_name: name })
      setName('')
      loadDepartments()
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to add department')
    }
  }

  // NEW: save the edited name
  const handleUpdate = async (id) => {
    try {
      await API.put(`/departments/${id}`, { department_name: editName })
      setEditId(null)
      loadDepartments()
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to update department')
    }
  }

  // NEW: delete a department
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this department?')) return
    try {
      await API.delete(`/departments/${id}`)
      loadDepartments()
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to delete department')
    }
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>Departments</h1>
      <button onClick={() => navigate('/dashboard')}>Back to Dashboard</button>

      <form onSubmit={handleAdd} style={{ margin: '15px 0' }}>
        <input
          type="text"
          placeholder="New department name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <button type="submit">Add</button>
      </form>

      <table border="1" cellPadding="8">
        <thead>
          <tr>
            <th>ID</th>
            <th>Department Name</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {departments.map((d) => (
            <tr key={d.id}>
              <td>{d.id}</td>
              <td>
                {editId === d.id ? (
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                ) : (
                  d.department_name
                )}
              </td>
              <td>
                {editId === d.id ? (
                  <>
                    <button onClick={() => handleUpdate(d.id)}>Save</button>{' '}
                    <button onClick={() => setEditId(null)}>Cancel</button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        setEditId(d.id)
                        setEditName(d.department_name)
                      }}
                    >
                      Edit
                    </button>{' '}
                    <button onClick={() => handleDelete(d.id)}>Delete</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default Departments