import React from 'react';
import { Settings, Info } from 'lucide-react';

function Header() {
  return (
    <header className="header">
      <div className="header-left">
        <div className="logo">
          <div className="logo-icon">△</div>
          <div className="logo-text">
            <span className="company">DELBY AI</span>
            <span className="tagline">Sensor Data Platform for Autonomous Vehicles</span>
          </div>
        </div>
      </div>

      <div className="header-center">
        <h1 className="app-title">ShadowMorph Coupling Sculptor</h1>
        <p className="app-subtitle">
          Interactive Shadow Hand Joint Coupling Optimization & Grasp Quality Prediction
        </p>
      </div>

      <div className="header-right">
        <button className="icon-button" title="Settings">
          <Settings size={20} />
        </button>
        <button className="icon-button" title="Documentation">
          <Info size={20} />
        </button>
      </div>
    </header>
  );
}

export default Header;
