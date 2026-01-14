import { Link } from 'react-router-dom';
import { ArrowLeft, Grid } from 'lucide-react';

export function BackToApps() {
  return (
    <>
      <Link to="/apps" className="back-to-apps-link">
        <ArrowLeft size={18} />
        <Grid size={16} />
        <span>All Apps</span>
      </Link>
      <style>{`
        .back-to-apps-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: #a78bfa;
          text-decoration: none;
          font-size: 14px;
          font-weight: 500;
          padding: 8px 16px;
          border-radius: 8px;
          background: rgba(167, 139, 250, 0.1);
          transition: all 0.2s;
          margin: 16px 24px;
          position: absolute;
          top: 0;
          left: 0;
          z-index: 100;
        }
        .back-to-apps-link:hover {
          background: rgba(167, 139, 250, 0.2);
          color: #c4b5fd;
        }
      `}</style>
    </>
  );
}
