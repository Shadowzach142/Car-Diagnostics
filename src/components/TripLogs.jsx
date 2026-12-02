import React, { useMemo, useState } from 'react';
import { useFleet } from '../context/FleetContext';
import { formatDate, formatMonthLabel, monthKey, sumKm, tripRouteLabel } from '../utils/driverHelpers';

const INPUT_MODE_LABEL = {
  ROUTE: 'Route',
  ODOMETER: 'Odometer',
  CUSTOM: 'Custom'
};

export const TripLogs = () => {
  const {
    tripLogs = [],
    vehicles = [],
    drivers = [],
    globalSearch
  } = useFleet();

  const [range, setRange] = useState('MONTH');
  const [vehicleFilter, setVehicleFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');

  const currentMonth = useMemo(() => monthKey(), []);

  const departments = useMemo(
    () => [...new Set(drivers.map(d => d.department).filter(Boolean))].sort(),
    [drivers]
  );

  const driverById = useMemo(() => {
    const map = {};
    drivers.forEach(d => { map[d.id] = d; });
    return map;
  }, [drivers]);

  const rows = useMemo(() => {
    const q = (globalSearch || '').toLowerCase().trim();
    let list = [...tripLogs].sort((a, b) =>
      String(b.date).localeCompare(String(a.date)) ||
      String(b.createdAt).localeCompare(String(a.createdAt))
    );

    if (range === 'MONTH') {
      list = list.filter(t => String(t.date).slice(0, 7) === currentMonth);
    }
    if (vehicleFilter !== 'ALL') {
      list = list.filter(t => t.vehicleCode === vehicleFilter);
    }
    if (deptFilter !== 'ALL') {
      list = list.filter(t => (driverById[t.driverId]?.department || '') === deptFilter);
    }
    if (q) {
      list = list.filter(t => {
        const driver = driverById[t.driverId];
        return [
          t.driverName,
          driver?.employeeId,
          t.vehicleCode,
          t.plateNo,
          t.from,
          t.to,
          t.purpose,
          t.notes
        ].some(field => String(field || '').toLowerCase().includes(q));
      });
    }
    return list;
  }, [tripLogs, range, vehicleFilter, deptFilter, globalSearch, currentMonth, driverById]);

  const totalKm = sumKm(rows);

  return (
    <div className="page">
      <div className="page-toolbar">
        <select
          className="form-select toolbar-select"
          value={vehicleFilter}
          onChange={(e) => setVehicleFilter(e.target.value)}
          aria-label="Filter by vehicle"
        >
          <option value="ALL">All vehicles</option>
          {vehicles.map(v => (
            <option key={v.id} value={v.code}>{v.code} · {v.plateNo}</option>
          ))}
        </select>

        <select
          className="form-select toolbar-select"
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          aria-label="Filter by department"
        >
          <option value="ALL">All departments</option>
          {departments.map(dept => (
            <option key={dept} value={dept}>{dept}</option>
          ))}
        </select>

        <div className="segmented" role="group" aria-label="Report range">
          <button
            type="button"
            className={range === 'MONTH' ? 'active' : ''}
            onClick={() => setRange('MONTH')}
          >
            {formatMonthLabel(currentMonth)}
          </button>
          <button
            type="button"
            className={range === 'ALL' ? 'active' : ''}
            onClick={() => setRange('ALL')}
          >
            All history
          </button>
        </div>

        <span className="stat-chip"><strong>{rows.length}</strong> trips</span>
        <span className="stat-chip"><strong>{totalKm.toLocaleString()}</strong> km</span>

        <span className="spacer" />
      </div>

      <div className="card page-body" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap" style={{ overflow: 'auto' }}>
          <table className="data-table" aria-label="Fleet trip logs">
            <thead>
              <tr>
                <th>Date</th>
                <th>Driver</th>
                <th>Vehicle</th>
                <th>Route</th>
                <th>Entry</th>
                <th style={{ textAlign: 'right' }}>Distance</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">
                      No trips logged {range === 'MONTH' ? 'this month' : 'yet'} for the selected filters.
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map(t => {
                  const driver = driverById[t.driverId];
                  const routeLabel = tripRouteLabel(t);
                  return (
                    <tr key={t.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{formatDate(t.date)}</div>
                        <span className="cell-sub mono">{t.id}</span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div className="cell-strong">{t.driverName}</div>
                        <span className="cell-sub mono">{driver?.employeeId || t.driverId}</span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div className="cell-strong">{t.vehicleCode}</div>
                        <span className="cell-sub">{t.plateNo}</span>
                      </td>
                      <td style={{ minWidth: '160px' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>
                          {routeLabel}{t.roundTrip ? ' ⇄' : ''}
                        </div>
                        {t.purpose && (
                          <span className="cell-sub">{t.purpose}</span>
                        )}
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        {INPUT_MODE_LABEL[t.inputMode] || t.inputMode || '—'}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 800 }}>
                        {Number(t.distanceKm).toLocaleString()} km
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
