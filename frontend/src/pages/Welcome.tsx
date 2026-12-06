
import { Link } from 'react-router-dom'

function Welcome() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: '#f4f7fb',
        padding: '20px',
        boxSizing: 'border-box'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '440px',
          background: '#ffffff',
          padding: '35px',
          borderRadius: '16px',
          boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
          textAlign: 'center'
        }}
      >
        <h1 style={{ color: '#2563eb', marginBottom: '8px' }}>
          SmartQueue
        </h1>

        <p style={{ color: '#64748b', marginBottom: '30px' }}>
          Smart Queue Management System
        </p>

        <h2>Welcome!</h2>

        <p style={{ color: '#64748b', marginBottom: '25px' }}>
          Choose how you want to continue.
        </p>

        <div style={{ display: 'grid', gap: '15px' }}>
          <Link to="/login" style={linkStyle('#2563eb')}>
            Admin / Staff Login
          </Link>

          <Link to="/customer-login" style={linkStyle('#059669')}>
            Customer Login
          </Link>

          <Link to="/register" style={linkStyle('#7c3aed')}>
            New Customer? Register
          </Link>
        </div>

        <p style={{ color: '#94a3b8', fontSize: '12px', marginTop: '30px' }}>
          SmartQueue © 2026
        </p>
      </div>
    </div>
  )
}

function linkStyle(background: string): React.CSSProperties {
  return {
    display: 'block',
    padding: '14px',
    background,
    color: '#ffffff',
    textDecoration: 'none',
    borderRadius: '8px',
    fontWeight: 600
  }
}

export default Welcome
