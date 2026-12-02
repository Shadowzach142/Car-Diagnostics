import React from 'react';
import { useFleet } from '../context/FleetContext';
import { Route } from 'lucide-react';

export const TripLogs = () => {
  const { tripLogs = [] } = useFleet();

  return (
    <div className="page">
      <div className="page-toolbar">
        <span className="stat-chip">TRIPS <strong>{tripLogs.length}</strong></span>
      </div>

      <div className="page-body">
        <div className="card empty-state" style={{ padding: '3rem 1rem' }}>
          <Route size={32} color="var(--text-tertiary)" style={{ marginBottom: '0.75rem' }} />
          <strong>Fleet trip logs will appear here.</strong>
        </div>
      </div>
    </div>
  );
};
