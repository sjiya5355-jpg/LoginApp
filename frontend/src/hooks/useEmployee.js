import { useEffect, useState } from 'react'
import API from '../api'

export function useEmployee() {
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchEmployees = async () => {
    try {
      const res = await API.get('/employees')
      setEmployees(res.data)
    } catch (error) {
      alert('Unable to load employees')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEmployees()
  }, [])

  const deleteEmployee = async (id) => {
    try {
      await API.delete(`/employees/${id}`)
      fetchEmployees()
    } catch (error) {
      alert('Delete failed')
    }
  }

  return { employees, loading, deleteEmployee }
}