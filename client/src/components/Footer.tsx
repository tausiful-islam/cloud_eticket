import { useEffect, useState } from 'react';
import { api } from '../services/api';

export default function Footer() {
  const [instance, setInstance] = useState<string | null>(null);

  // Re-fetch on every page load so a load balancer demo shows which instance answered.
  useEffect(() => {
    api.instance().then(setInstance).catch(() => setInstance(null));
  }, []);

  return (
    <footer className="footer">
      <div className="container footer-inner">
        <span>Seatly is an academic cloud computing prototype. No real tickets or payments.</span>
        <span className="instance-badge" title="Application instance that served this page's API requests">
          <span className="dot" aria-hidden="true" /> Served by: {instance ?? 'unknown'}
        </span>
      </div>
    </footer>
  );
}
