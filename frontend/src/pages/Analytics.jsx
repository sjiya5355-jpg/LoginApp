import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip, Legend, CartesianGrid,
} from 'recharts'
import API from '../api'
import Button from '../components/Button'
import Loader from '../components/Loader'

const COLORS = ['#2563eb', '#16a34a', '#dc2626', '#f59e0b', '#7c3aed']

function Analytics() {
  const navigate = useNavigate()
  const [data, setData] = useState(null)

  useEffect(() => {
    const load = async () => {
      try {
        const res = await API.get('/dashboard/charts')
        setData(res.data)
      } catch (error) {
        alert('Unable to load charts')
      }
    }
    load()
  }, [])

  if (!data) return <Loader text="Loading charts..." />

  const box = { width: '100%', height: 280, marginBottom: '30px' }

  return (
    <div style={{ padding: '20px' }}>
      <h1>Analytics</h1>
      <Button onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>

      <h3>Department wise leave days (Bar)</h3>
      <div style={box}>
        <ResponsiveContainer>
          <BarChart data={data.departmentLeaves}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="days" fill="#2563eb" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <h3>Leave status (Pie)</h3>
      <div style={box}>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data.leaveStatus} dataKey="value" nameKey="name" label>
              {data.leaveStatus.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <h3>Monthly leave trend (Line)</h3>
      <div style={box}>
        <ResponsiveContainer>
          <LineChart data={data.monthlyLeaves}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Line type="monotone" dataKey="leaves" stroke="#16a34a" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <h3>Assets given per month (Area)</h3>
      <div style={box}>
        <ResponsiveContainer>
          <AreaChart data={data.assetMonthly}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Area type="monotone" dataKey="assigned" stroke="#7c3aed" fill="#c4b5fd" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default Analytics