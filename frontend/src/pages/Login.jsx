import { useState } from 'react'
import axios from 'axios'
import { useNavigate, Link } from "react-router-dom";
import { useDispatch } from 'react-redux'
import { loginSuccess } from '../redux/authSlice'


function Login() {
  const navigate = useNavigate()
  const dispatch = useDispatch()

  const [form, setForm] = useState({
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
        'https://loginapp-backend-pbqd.onrender.com/api/auth/login',
        form
      )

      localStorage.setItem('token', res.data.accessToken)
      localStorage.setItem('refreshToken', res.data.refreshToken)

      dispatch(
        loginSuccess({
          user: res.data.user,
          token: res.data.accessToken,
        })
      )

      alert('Login Success!')
      navigate('/dashboard')

    } catch (err) {
      alert(err.response?.data?.message || 'Login failed')
    }
  }

  return (
    <div className="container">
      <div className="form-box">
        <h1>Welcome Back!</h1>
        <p>Login to your account</p>

        <form onSubmit={handleSubmit}>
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

          <button type="submit">Login</button>
        </form>
        <p><Link to="/forgot-password">Forgot Password?</Link></p>
        <p>
          Don't have an account? <Link to="/signup">Sign Up</Link>
        </p>
      </div>
    </div>
  )
}

export default Login