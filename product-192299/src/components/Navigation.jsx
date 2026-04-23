export default function Navigation({ currentPage, onNavigate }) {
  const pages = [
    { id: 'painter', name: 'Stiffness Painter', icon: '🎨' },
    { id: 'fem', name: 'FEM Simulation', icon: '⚙️' },
    { id: 'arena', name: 'RL Arena', icon: '🏁' },
    { id: 'dashboard', name: 'Dashboard', icon: '📊' }
  ]

  return (
    <nav style={{
      background: 'var(--bg-panel)',
      borderBottom: '1px solid var(--border)',
      padding: '15px 0',
      position: 'sticky',
      top: 0,
      zIndex: 1000
    }}>
      <div className="container" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '15px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <h1 style={{
            fontSize: '20px',
            fontWeight: 700,
            background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-cyan))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: 0
          }}>
            FlexWeave Stiffness Sculptor
          </h1>
          <span className="badge badge-blue" style={{ fontSize: '10px' }}>
            FEM + RL
          </span>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {pages.map(page => (
            <button
              key={page.id}
              onClick={() => onNavigate(page.id)}
              className={currentPage === page.id ? 'btn btn-primary' : 'btn btn-secondary'}
              style={{
                fontSize: '13px',
                padding: '8px 16px'
              }}
            >
              <span style={{ marginRight: '6px' }}>{page.icon}</span>
              {page.name}
            </button>
          ))}
        </div>
      </div>

      <div className="container" style={{ marginTop: '10px' }}>
        <p style={{
          margin: 0,
          fontSize: '12px',
          color: 'var(--text-secondary)',
          lineHeight: '1.5'
        }}>
          Interactive Real-Time Variable-Stiffness Textile Gripper FEM Topology Optimization &
          Multi-Material Flexible Manufacturing Part Handling Strategy Auto-Discovery Racing Arena
        </p>
      </div>
    </nav>
  )
}
