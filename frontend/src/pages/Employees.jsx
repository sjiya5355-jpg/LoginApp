import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import API from '../api'
import Loader from '../components/Loader'

const IMAGE_BASE = 'https://loginapp-backend-pbqd.onrender.com/api'

function Employees() {
  const navigate = useNavigate()

  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [sort, setSort] = useState('id')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)

  const fetchEmployees = async () => {
    try {
      const res = await API.get('/employees/paged', {
        params: { page, limit: 5, search, department_id: departmentId, sort, order },
      })
      setEmployees(res.data.data)
      setPages(res.data.pages)
      setTotal(res.data.total)
    } catch (error) {
      alert('Unable to load employees')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const loadDepartments = async () => {
      try {
        const res = await API.get('/departments')
        setDepartments(res.data)
      } catch (error) {
        console.log('Unable to load departments')
      }
    }
    loadDepartments()
  }, [])

  useEffect(() => {
    fetchEmployees()
  }, [page, search, departmentId, sort, order])

  const handleSearch = (e) => {
    e.preventDefault()
    setPage(1)
    setSearch(searchInput)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this employee?')) return
    try {
      await API.delete(`/employees/${id}`)
      fetchEmployees()
    } catch (error) {
      alert('Delete failed')
    }
  }

  if (loading) {
    return <Loader text="Loading employees..." />
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>Employees</h1>
      <button onClick={() => navigate('/dashboard')}>Back to Dashboard</button>
      <button onClick={() => navigate('/employees/add')}>Add Employee</button>

      <form onSubmit={handleSearch} style={{ margin: '15px 0' }}>
        <input
          placeholder="Search name, designation, phone"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />{' '}
        <button type="submit">Search</button>{' '}
        <select
          value={departmentId}
          onChange={(e) => {
            setPage(1)
            setDepartmentId(e.target.value)
          }}
        >
          <option value="">All departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.department_name}
            </option>
          ))}
        </select>{' '}
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="id">Sort: Newest</option>
          <option value="designation">Sort: Designation</option>
          <option value="salary">Sort: Salary</option>
        </select>{' '}
        <select value={order} onChange={(e) => setOrder(e.target.value)}>
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>
      </form>

      <table border="1" cellPadding="8" style={{ width: '100%' }}>
        <thead>
          <tr>
            <th>Photo</th>
            <th>Name</th>
            <th>Department</th>
            <th>Designation</th>
            <th>Phone</th>
            <th>Skills</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {employees.length === 0 && (
            <tr>
              <td colSpan="7">No employees found</td>
            </tr>
          )}

          {employees.map((emp) => (
            <tr key={emp.id}>
              <td>
                {emp.employee_images.length > 0 ? (
                  <img
                    src={IMAGE_BASE + emp.employee_images[0].image_url}
                    alt="employee"
                    width="60"
                  />
                ) : (
                  'No photo'
                )}
              </td>
              <td>{emp.users?.name}</td>
              <td>{emp.departments?.department_name}</td>
              <td>{emp.designation}</td>
              <td>{emp.phone}</td>
              <td>
                {emp.employee_skills.map((es) => es.skills.skill_name).join(', ')}
              </td>
              <td>
                <button onClick={() => navigate(`/employees/view/${emp.id}`)}>
                  View
                </button>{' '}
                <button onClick={() => navigate(`/employees/edit/${emp.id}`)}>
                  Edit
                </button>{' '}
                <button onClick={() => handleDelete(emp.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginTop: '15px' }}>
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
          Previous
        </button>{' '}
        Page {page} of {pages} ({total} employees){' '}
        <button disabled={page >= pages} onClick={() => setPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  )
}

export default Employees