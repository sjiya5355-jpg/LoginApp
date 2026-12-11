import { useState } from 'react'
import axios from 'axios'

function Signup({ onLogin }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: ''
  })

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      const res = await axios.post(
        'https://loginapp-backend-pbqd.onrender.com/api/auth/signup',
        form
      )

      alert(res.data.message + '! Please login.')
      onLogin()
    } catch (err) {
      alert(
        err.response?.data?.message || 'Signup failed'
      )
    }
  }

  return (
    <div className="container">
      <div className="form-box">
        <h1>Create Account</h1>
        <p>Sign up for a new account</p>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            name="name"
            placeholder="Full Name"
            value={form.name}
            onChange={handleChange}
            required
          />

          <input
            type="email"
            name="email"
            placeholder="Email Address"
            value={form.email}
            onChange={handleChange}
            required
          />

          <input
            type="password"
            name="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            required
          />

          <button type="submit">
            Sign Up
          </button>
        </form>

        <p>
          Already have an account?{' '}
          <span
            onClick={onLogin}
            style={{ cursor: 'pointer', fontWeight: 'bold' }}
          >
            Login
          </span>
        </p>
      </div>
    </div>
  )
}

export default Signup