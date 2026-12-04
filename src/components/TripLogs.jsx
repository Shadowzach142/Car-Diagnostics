import React, { useMemo, useState } from 'react';
import { useFleet } from '../context/FleetContext';
import { formatDate, formatMonthLabel, monthKey, sumKm, tripRouteLabel } from '../utils/driverHelpers';
import { Download, Printer } from 'lucide-react';

const INPUT_MODE_LABEL = {
  ROUTE: 'Route',
  ODOMETER: 'Odometer',
  CUSTOM: 'Custom'
};

const textButtonStyle = {
  background: 'none',
  border: 'none',
  padding: 0,
  cursor: 'pointer',
  color: 'var(--text-main)',
  font: 'inherit',
  fontWeight: 600,
  textAlign: 'left'
};

const deleteButtonStyle = {
  background: 'none',
  border: 'none',
  padding: 0,
  cursor: 'pointer',
  color: 'var(--text-secondary)',
  fontSize: '0.78rem',
  fontWeight: 600
};

export const TripLogs = () => {
  const {
    tripLogs = [],
    vehicles = [],
    drivers = [],
    globalSearch,
    settings,
    deleteTripLog,
    setSelectedDriver,
    setSelectedVehicle,
    setModalType
  } = useFleet();

  const [range, setRange] = useState('MONTH');
  const [vehicleFilter, setVehicleFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');

  const currentMonth = useMemo(() => monthKey(), []);
  const isDirector = settings?.currentRole === 'DIRECTOR';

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

  const topDrivers = useMemo(() => {
    const map = new Map();
    rows.forEach(t => {
      const entry = map.get(t.driverId) || { id: t.driverId, name: t.driverName, trips: 0, km: 0 };
      entry.trips += 1;
      entry.km += Number(t.distanceKm) || 0;
      map.set(t.driverId, entry);
    });
    return [...map.values()].sort((a, b) => b.km - a.km).slice(0, 5);
  }, [rows]);

  const topVehicles = useMemo(() => {
    const map = new Map();
    rows.forEach(t => {
      const entry = map.get(t.vehicleCode) || { code: t.vehicleCode, plate: t.plateNo, trips: 0, km: 0 };
      entry.trips += 1;
      entry.km += Number(t.distanceKm) || 0;
      map.set(t.vehicleCode, entry);
    });
    return [...map.values()].sort((a, b) => b.km - a.km).slice(0, 5);
  }, [rows]);

  const openDriver = (driver) => {
    if (!driver) return;
    setSelectedDriver(driver);
    setModalType('driver-detail');
  };

  const openVehicle = (vehicleCode) => {
    const vehicle = vehicles.find(v => v.code === vehicleCode);
    if (!vehicle) return;
    setSelectedVehicle(vehicle);
    setModalType('vehicle-detail');
  };

  const handleDelete = (trip) => {
    if (!window.confirm('Delete this trip log? This cannot be undone.')) return;
    deleteTripLog(trip.id);
  };

  const exportCsv = () => {
    if (rows.length === 0) return;
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = [
      'Trip ID', 'Date', 'Driver', 'Employee ID', 'Vehicle', 'Plate',
      'Route', 'Round trip', 'Entry mode', 'Distance (km)', 'Purpose', 'Notes'
    ];
    const body = rows.map(t => {
      const driver = driverById[t.driverId];
      return [
        t.id,
        t.date,
        t.driverName,
        driver?.employeeId || '',
        t.vehicleCode,
        t.plateNo,
        tripRouteLabel(t),
        t.roundTrip ? 'Yes' : 'No',
        INPUT_MODE_LABEL[t.inputMode] || t.inputMode || '',
        t.distanceKm,
        t.purpose,
        t.notes
      ].map(esc).join(',');
    });
    const blob = new Blob([[header.join(','), ...body].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fleet-trip-logs-${range === 'ALL' ? 'all-history' : monthKey()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page">
      <div className="page-toolbar no-print">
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

        <button type="button" className="btn btn-outline btn-sm" onClick={exportCsv} disabled={rows.length === 0}>
          <Download size={14} /> Export CSV
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>
          <Printer size={14} /> Print
        </button>
      </div>

      <div
        className="no-print"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
          gap: '0.9rem',
          marginBottom: '1rem'
        }}
      >
        <section className="card" style={{ padding: '0.9rem 1rem' }}>
          <div className="card-head" style={{ marginBottom: '0.4rem' }}>
            <div>
              <h2 className="card-title" style={{ fontSize: '0.95rem' }}>Top drivers this period</h2>
              <div className="card-sub">Ranked by total kilometers</div>
            </div>
          </div>
          {topDrivers.length === 0 ? (
            <div className="card-sub">No trips in this period.</div>
          ) : (
            topDrivers.map(d => (
              <div
                key={d.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: '1rem',
                  padding: '0.4rem 0',
                  borderTop: '1px solid var(--border-light)',
                  fontSize: '0.84rem'
                }}
              >
                <span style={{ fontWeight: 600, color: 'var(--text-main)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
                <span style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {d.trips} trips · {d.km.toLocaleString()} km
                </span>
              </div>
            ))
          )}
        </section>

        <section className="card" style={{ padding: '0.9rem 1rem' }}>
          <div className="card-head" style={{ marginBottom: '0.4rem' }}>
            <div>
              <h2 className="card-title" style={{ fontSize: '0.95rem' }}>Top vehicles this period</h2>
              <div className="card-sub">Ranked by total kilometers</div>
            </div>
          </div>
          {topVehicles.length === 0 ? (
            <div className="card-sub">No trips in this period.</div>
          ) : (
            topVehicles.map(v => (
              <div
                key={v.code}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: '1rem',
                  padding: '0.4rem 0',
                  borderTop: '1px solid var(--border-light)',
                  fontSize: '0.84rem'
                }}
              >
                <span style={{ fontWeight: 600, color: 'var(--text-main)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {v.code} <span style={{ fontWeight: 500, color: 'var(--text-muted)' }}>· {v.plate}</span>
                </span>
                <span style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {v.trips} trips · {v.km.toLocaleString()} km
                </span>
              </div>
            ))
          )}
        </section>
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
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="empty-state">
                      No trips logged {range === 'MONTH' ? 'this month' : 'yet'} for the selected filters.
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map(t => {
                  const driver = driverById[t.driverId];
                  const vehicleExists = vehicles.some(v => v.code === t.vehicleCode);
                  const routeLabel = tripRouteLabel(t);
                  return (
                    <tr key={t.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{formatDate(t.date)}</div>
                        <span className="cell-sub mono">{t.id}</span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {driver ? (
                          <button
                            type="button"
                            className="cell-strong"
                            style={textButtonStyle}
                            onClick={() => openDriver(driver)}
                            title={`Open ${t.driverName}'s employee profile`}
                          >
                            {t.driverName}
                          </button>
                        ) : (
                          <div className="cell-strong">{t.driverName}</div>
                        )}
                        <span className="cell-sub mono">{driver?.employeeId || t.driverId}</span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {vehicleExists ? (
                          <button
                            type="button"
                            className="cell-strong"
                            style={textButtonStyle}
                            onClick={() => openVehicle(t.vehicleCode)}
                            title={`Open ${t.vehicleCode} vehicle profile`}
                          >
                            {t.vehicleCode}
                          </button>
                        ) : (
                          <div className="cell-strong">{t.vehicleCode}</div>
                        )}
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
                      <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            onClick={() => openVehicle(t.vehicleCode)}
                            disabled={!vehicleExists}
                          >
                            View
                          </button>
                          {isDirector && (
                            <button
                              type="button"
                              style={deleteButtonStyle}
                              onClick={() => handleDelete(t)}
                              title={`Delete trip log ${t.id}`}
                            >
                              Delete
                            </button>
                          )}
                        </div>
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
