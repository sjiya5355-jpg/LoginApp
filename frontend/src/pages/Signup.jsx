import SignupForm from '../auth/signup'
import { useNavigate } from 'react-router-dom'

function Signup() {
  const navigate = useNavigate()

  return (
    <SignupForm onLogin={() => navigate('/login')} />
  )
}

export default Signup