import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import API from '../api'

const IMAGE_BASE = 'https://loginapp-backend-pbqd.onrender.com/api'

function EmployeeProfile() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [employee, setEmployee] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchEmployee = async () => {
      try {
        const res = await API.get(`/employees/${id}`)
        setEmployee(res.data)
      } catch (error) {
        alert('Unable to load employee')
      } finally {
        setLoading(false)
      }
    }

    fetchEmployee()
  }, [id])

  if (loading) {
    return <h2>Loading profile...</h2>
  }

  if (!employee) {
    return (
      <div style={{ padding: '20px' }}>
        <h2>Employee not found</h2>
        <button onClick={() => navigate('/employees')}>Back to Employees</button>
      </div>
    )
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>Employee Profile</h1>
      <button onClick={() => navigate('/employees')}>Back to Employees</button>{' '}
      <button onClick={() => navigate(`/employees/edit/${employee.id}`)}>
        Edit
      </button>

      <div style={{ marginTop: '15px' }}>
        <p><strong>Name:</strong> {employee.users?.name}</p>
        <p><strong>Email:</strong> {employee.users?.email}</p>
        <p><strong>Department:</strong> {employee.departments?.department_name}</p>
        <p><strong>Designation:</strong> {employee.designation}</p>
        <p><strong>Phone:</strong> {employee.phone}</p>
        <p><strong>Address:</strong> {employee.address}</p>
        <p><strong>Salary:</strong> {employee.salary}</p>
      </div>

      <h3>Skills</h3>
      {employee.employee_skills.length === 0 ? (
        <p>No skills added</p>
      ) : (
        <ul>
          {employee.employee_skills.map((es) => (
            <li key={es.skill_id}>{es.skills.skill_name}</li>
          ))}
        </ul>
      )}

      <h3>Images</h3>
      {employee.employee_images.length === 0 ? (
        <p>No images uploaded</p>
      ) : (
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {employee.employee_images.map((img) => (
            <img
              key={img.id}
              src={IMAGE_BASE + img.image_url}
              alt="employee"
              width="150"
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default EmployeeProfile