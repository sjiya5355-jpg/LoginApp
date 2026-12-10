import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import API from '../api'

function AddEmployee() {
  const navigate = useNavigate()

  const [users, setUsers] = useState([])
  const [departments, setDepartments] = useState([])
  const [skills, setSkills] = useState([])
  const [images, setImages] = useState([])
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    user_id: '',
    department_id: '',
    designation: '',
    phone: '',
    address: '',
    salary: '',
    skill_ids: [],
  })

  // load users, departments and skills for the form
  useEffect(() => {
    const loadData = async () => {
      try {
        const deptRes = await API.get('/departments')
        const skillRes = await API.get('/skills')
        const userRes = await API.get('/users')

        setDepartments(deptRes.data)
        setSkills(skillRes.data)
        setUsers(userRes.data)
      } catch (error) {
        alert('Unable to load users, departments and skills')
      }
    }
    loadData()
  }, [])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  // tick or untick a skill
  const handleSkillChange = (skillId) => {
    if (form.skill_ids.includes(skillId)) {
      setForm({
        ...form,
        skill_ids: form.skill_ids.filter((id) => id !== skillId),
      })
    } else {
      setForm({ ...form, skill_ids: [...form.skill_ids, skillId] })
    }
  }

  const handleImages = (e) => {
    const files = Array.from(e.target.files)
    if (files.length > 5) {
      alert('You can upload maximum 5 images')
      e.target.value = ''
      return
    }
    setImages(files)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)

    try {
      // 1. create the employee
      const res = await API.post('/employees', form)
      const employeeId = res.data.id

      // 2. upload images (only if some were selected)
      if (images.length > 0) {
        const formData = new FormData()
        images.forEach((file) => formData.append('images', file))
        await API.post(`/employees/${employeeId}/images`, formData)
      }

      alert('Employee added successfully!')
      navigate('/employees')
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to add employee')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="container">
      <div className="form-box">
        <h1>Add Employee</h1>

        <form onSubmit={handleSubmit}>
          <select
            name="user_id"
            value={form.user_id}
            onChange={handleChange}
            required
          >
            <option value="">Select User</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>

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

          <p><b>Images (max 5, JPG/PNG/WEBP, 2 MB each):</b></p>
          <input
            type="file"
            accept="image/png, image/jpeg, image/webp"
            multiple
            onChange={handleImages}
          />

          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Employee'}
          </button>
        </form>

        <button onClick={() => navigate('/employees')}>Cancel</button>
      </div>
    </div>
  )
}

export default AddEmployee