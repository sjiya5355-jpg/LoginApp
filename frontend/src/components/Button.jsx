function Button({ children, onClick, type = 'button', disabled = false, color = '#2563eb' }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        background: color,
        color: 'white',
        border: 'none',
        padding: '8px 14px',
        borderRadius: '6px',
        marginRight: '8px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {children}
    </button>
  )
}

export default Button