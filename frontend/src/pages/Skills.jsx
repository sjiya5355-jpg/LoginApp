import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import API from '../api'

function Skills() {
  const navigate = useNavigate()
  const [skills, setSkills] = useState([])
  const [name, setName] = useState('')
  const [editId, setEditId] = useState(null) // NEW
  const [editName, setEditName] = useState('') // NEW

  const loadSkills = async () => {
    try {
      const res = await API.get('/skills')
      setSkills(res.data)
    } catch (error) {
      alert('Unable to load skills')
    }
  }

  useEffect(() => {
    loadSkills()
  }, [])

  const handleAdd = async (e) => {
    e.preventDefault()
    try {
      await API.post('/skills', { skill_name: name })
      setName('')
      loadSkills()
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to add skill')
    }
  }

  // NEW: save the edited name
  const handleUpdate = async (id) => {
    try {
      await API.put(`/skills/${id}`, { skill_name: editName })
      setEditId(null)
      loadSkills()
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to update skill')
    }
  }

  // NEW: delete a skill
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this skill?')) return
    try {
      await API.delete(`/skills/${id}`)
      loadSkills()
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to delete skill')
    }
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>Skills</h1>
      <button onClick={() => navigate('/dashboard')}>Back to Dashboard</button>

      <form onSubmit={handleAdd} style={{ margin: '15px 0' }}>
        <input
          type="text"
          placeholder="New skill name"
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
            <th>Skill Name</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {skills.map((s) => (
            <tr key={s.id}>
              <td>{s.id}</td>
              <td>
                {editId === s.id ? (
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                ) : (
                  s.skill_name
                )}
              </td>
              <td>
                {editId === s.id ? (
                  <>
                    <button onClick={() => handleUpdate(s.id)}>Save</button>{' '}
                    <button onClick={() => setEditId(null)}>Cancel</button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        setEditId(s.id)
                        setEditName(s.skill_name)
                      }}
                    >
                      Edit
                    </button>{' '}
                    <button onClick={() => handleDelete(s.id)}>Delete</button>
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

export default Skills