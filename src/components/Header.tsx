import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Dog } from 'lucide-react';
import './Header.css';

interface HeaderProps {
  puppyName?: string;
}

export function Header({ puppyName }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="header">
      <div className="header-content">
        <Link to="/" className="header-logo">
          <Dog size={24} strokeWidth={1.5} />
          <span>First Year Guide</span>
        </Link>

        {puppyName && (
          <span className="header-puppy-name">{puppyName}</span>
        )}

        {/* Desktop Navigation */}
        <nav className="header-nav-desktop">
          <Link to="/" className={isActive('/') ? 'active' : ''}>
            Home
          </Link>
          <Link to="/timeline" className={isActive('/timeline') ? 'active' : ''}>
            Timeline
          </Link>
          <Link to="/risks" className={isActive('/risks') ? 'active' : ''}>
            Health Risks
          </Link>
        </nav>

        {/* Mobile Menu Button */}
        <button
          className="header-menu-btn"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      <nav className={`header-nav-mobile ${menuOpen ? 'open' : ''}`}>
        <Link
          to="/"
          className={isActive('/') ? 'active' : ''}
          onClick={() => setMenuOpen(false)}
        >
          Home
        </Link>
        <Link
          to="/timeline"
          className={isActive('/timeline') ? 'active' : ''}
          onClick={() => setMenuOpen(false)}
        >
          Timeline
        </Link>
        <Link
          to="/risks"
          className={isActive('/risks') ? 'active' : ''}
          onClick={() => setMenuOpen(false)}
        >
          Health Risks
        </Link>
      </nav>

      {/* Mobile overlay */}
      {menuOpen && (
        <div className="header-overlay" onClick={() => setMenuOpen(false)} />
      )}
    </header>
  );
}
