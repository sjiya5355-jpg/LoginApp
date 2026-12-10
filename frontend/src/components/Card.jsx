function Card({ title, value }) {
  return (
    <div style={{ border: '1px solid gray', padding: '12px', minWidth: '110px' }}>
      <h2>{value}</h2>
      <p>{title}</p>
    </div>
  )
}

export default Card