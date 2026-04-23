import React from 'react';

const Header: React.FC = () => {
  return (
    <header style={styles.header}>
      <div style={styles.container}>
        <div style={styles.logo}>
          <div style={styles.logoIcon}>⚡</div>
          <div>
            <h1 style={styles.title}>
              <span className="gradient-text">Reflex</span>
            </h1>
            <p style={styles.subtitle}>Real-Time Pedestrian Micro-Movement Predictor</p>
          </div>
        </div>

        <div style={styles.branding}>
          <div style={styles.brandName}>Delby AI</div>
          <div style={styles.tagline}>Sensor Data Platform for Autonomous Vehicles</div>
        </div>
      </div>

      <div style={styles.infoBar}>
        <div style={styles.infoItem}>
          <span style={styles.infoLabel}>Architecture:</span>
          <span style={styles.infoValue}>U-Net Transformer</span>
        </div>
        <div style={styles.infoItem}>
          <span style={styles.infoLabel}>Target Latency:</span>
          <span style={styles.infoValue}>&lt;50ms</span>
        </div>
        <div style={styles.infoItem}>
          <span style={styles.infoLabel}>Inspired by:</span>
          <span style={styles.infoValue}>Nature Table Tennis Robot (20ms)</span>
        </div>
      </div>
    </header>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  header: {
    background: 'linear-gradient(180deg, #141a3a 0%, #0a0e27 100%)',
    borderBottom: '1px solid var(--border-color)',
    padding: '20px 0',
  },
  container: {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '0 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '20px',
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  logoIcon: {
    fontSize: '48px',
    lineHeight: 1,
  },
  title: {
    fontSize: '32px',
    fontWeight: 'bold',
    margin: 0,
  },
  subtitle: {
    fontSize: '14px',
    color: 'var(--text-secondary)',
    margin: '4px 0 0 0',
  },
  branding: {
    textAlign: 'right' as const,
  },
  brandName: {
    fontSize: '24px',
    fontWeight: 'bold',
    background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  tagline: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    marginTop: '4px',
  },
  infoBar: {
    maxWidth: '1400px',
    margin: '16px auto 0',
    padding: '0 20px',
    display: 'flex',
    gap: '32px',
    flexWrap: 'wrap',
  },
  infoItem: {
    display: 'flex',
    gap: '8px',
    fontSize: '14px',
  },
  infoLabel: {
    color: 'var(--text-secondary)',
  },
  infoValue: {
    color: 'var(--accent-cyan)',
    fontWeight: '600',
  },
};

export default Header;
