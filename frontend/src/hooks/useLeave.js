import { useEffect, useState } from 'react'
import API from '../api'

export function useLeave() {
  const [types, setTypes] = useState([])
  const [balance, setBalance] = useState([])
  const [leaves, setLeaves] = useState([])

  const loadData = async () => {
    try {
      const typesRes = await API.get('/leaves/types')
      const balanceRes = await API.get('/leaves/balance')
      const leavesRes = await API.get('/leaves/my')
      setTypes(typesRes.data)
      setBalance(balanceRes.data)
      setLeaves(leavesRes.data)
    } catch (error) {
      alert('Unable to load leave data')
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // error ko page par chhodte hain, taaki page alert dikha sake
  const applyLeave = async (form) => {
    await API.post('/leaves/apply', form)
    await loadData()
  }

  return { types, balance, leaves, applyLeave }
}