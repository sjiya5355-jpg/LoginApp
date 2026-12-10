import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import API from '../api'

function EditEmployee() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [departments, setDepartments] = useState([])
  const [skills, setSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    department_id: '',
    designation: '',
    phone: '',
    address: '',
    salary: '',
    skill_ids: [],
  })

  useEffect(() => {
    const loadData = async () => {
      try {
        const deptRes = await API.get('/departments')
        const skillRes = await API.get('/skills')
        const empRes = await API.get(`/employees/${id}`)

        setDepartments(deptRes.data)
        setSkills(skillRes.data)

        const emp = empRes.data
        setForm({
          department_id: emp.department_id || '',
          designation: emp.designation || '',
          phone: emp.phone || '',
          address: emp.address || '',
          salary: emp.salary || '',
          skill_ids: emp.employee_skills.map((es) => es.skill_id),
        })
      } catch (error) {
        alert('Unable to load employee')
        navigate('/employees')
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [id, navigate])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSkillChange = (skillId) => {
    if (form.skill_ids.includes(skillId)) {
      setForm({
        ...form,
        skill_ids: form.skill_ids.filter((sid) => sid !== skillId),
      })
    } else {
      setForm({ ...form, skill_ids: [...form.skill_ids, skillId] })
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await API.put(`/employees/${id}`, form)
      alert('Employee updated successfully!')
      navigate('/employees')
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to update employee')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <h2>Loading employee...</h2>
  }

  return (
    <div className="container">
      <div className="form-box">
        <h1>Edit Employee</h1>

        <form onSubmit={handleSubmit}>
          <select
            name="department_id"
            value={form.department_id}
            onChange={handleChange}
            required
          >
            <option value="">Select Department</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.department_name}
              </option>
            ))}
          </select>

          <input
            type="text"
            name="designation"
            placeholder="Designation"
            value={form.designation}
            onChange={handleChange}
            required
          />

          <input
            type="text"
            name="phone"
            placeholder="Phone"
            value={form.phone}
            onChange={handleChange}
          />

          <input
            type="text"
            name="address"
            placeholder="Address"
            value={form.address}
            onChange={handleChange}
          />

          <input
            type="number"
            name="salary"
            placeholder="Salary"
            value={form.salary}
            onChange={handleChange}
          />

          <p><b>Skills:</b></p>
          {skills.map((s) => (
            <label key={s.id} style={{ display: 'block', textAlign: 'left' }}>
              <input
                type="checkbox"
                checked={form.skill_ids.includes(s.id)}
                onChange={() => handleSkillChange(s.id)}
              />{' '}
              {s.skill_name}
            </label>
          ))}

          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Update Employee'}
          </button>
        </form>
        <button onClick={() => navigate(`/employees/edit/${emp.id}`)}>Edit</button>

        <button onClick={() => navigate('/employees')}>Cancel</button>
      </div>
    </div>
  )
}

export default EditEmployee