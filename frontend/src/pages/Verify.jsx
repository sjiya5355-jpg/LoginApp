import { useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";

function Verify() {
  const { token } = useParams();
  const [message, setMessage] = useState("Verifying your email...");
  const called = useRef(false);

  useEffect(() => {
    if (called.current) return;
    called.current = true;

    const verifyEmail = async () => {
      try {
        const res = await axios.get(
          "https://loginapp-backend-pbqd.onrender.com/api/auth/verify-email/" + token
        );
        setMessage(res.data.message);
      } catch (err) {
        setMessage(err.response?.data?.message || "Something went wrong");
      }
    };
    verifyEmail();
  }, [token]);

  return (
    <div>
      <h2>Email Verification</h2>
      <p>{message}</p>
      <Link to="/">Go to Login</Link>
    </div>
  );
}

export default Verify;