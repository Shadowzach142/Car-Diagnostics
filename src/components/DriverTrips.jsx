import React, { useMemo, useState } from 'react';
import { useFleet } from '../context/FleetContext';
import { monthKey, formatDate, formatMonthLabel, sumKm, tripRouteLabel } from '../utils/driverHelpers';
import { Route, Download } from 'lucide-react';

export const DriverTrips = () => {
  const {
    activeDriver,
    driverVehicles = [],
    driverTripLogs = [],
    globalSearch,
    setModalType,
    setTripDraft
  } = useFleet();

  const [range, setRange] = useState('MONTH'); // 'MONTH' | 'ALL'
  const [vehicleFilter, setVehicleFilter] = useState('ALL');
  const currentMonth = useMemo(() => monthKey(), []);

  const rows = useMemo(() => {
    let list = [...driverTripLogs].sort((a, b) =>
      String(b.date).localeCompare(String(a.date)) || String(b.createdAt).localeCompare(String(a.createdAt))
    );
    if (range === 'MONTH') list = list.filter(t => String(t.date).slice(0, 7) === currentMonth);
    if (vehicleFilter !== 'ALL') list = list.filter(t => t.vehicleCode === vehicleFilter);
    const q = (globalSearch || '').toLowerCase().trim();
    if (q) {
      list = list.filter(t =>
        [t.vehicleCode, t.plateNo, t.from, t.to, t.purpose, t.notes].some(f => String(f || '').toLowerCase().includes(q))
      );
    }
    return list;
  }, [driverTripLogs, range, vehicleFilter, currentMonth, globalSearch]);

  const totalKm = sumKm(rows);

  const shortMonthLabel = useMemo(() => {
    if (!currentMonth || !/^\d{4}-\d{2}$/.test(currentMonth)) return formatMonthLabel(currentMonth);
    const [y, m] = currentMonth.split('-').map(Number);
    return new Date(y, (m || 1) - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  }, [currentMonth]);

  const exportCsv = () => {
    const esc = (v) => {
      const raw = String(v ?? '');
      const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const header = ['Trip ID', 'Date', 'Vehicle', 'Plate', 'Route', 'Round trip', 'Distance (km)', 'Notes'];
    const body = rows.map(t => [t.id, t.date, t.vehicleCode, t.plateNo, tripRouteLabel(t), t.roundTrip ? 'Yes' : 'No', t.distanceKm, t.notes].map(esc).join(','));
    const blob = new Blob([[header.join(','), ...body].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trip-log-${(activeDriver?.name || 'driver').replace(/\s+/g, '-').toLowerCase()}-${currentMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page">
      <div className="page-toolbar drv-trips-toolbar">
        <div className="drv-trips-row-1">
          <select className="form-select toolbar-select" value={vehicleFilter} onChange={(e) => setVehicleFilter(e.target.value)} aria-label="Filter by vehicle">
            <option value="ALL">All my vehicles</option>
            {driverVehicles.map(v => <option key={v.id} value={v.code}>{v.plateNo || v.code} · {v.code}</option>)}
          </select>

          <div className="segmented drv-trips-range" role="group" aria-label="Report range">
            <button type="button" className={range === 'MONTH' ? 'active' : ''} onClick={() => setRange('MONTH')}>
              <span className="drv-trips-desktop-only">{formatMonthLabel(currentMonth)}</span>
              <span className="drv-trips-mobile-only">{shortMonthLabel}</span>
            </button>
            <button type="button" className={range === 'ALL' ? 'active' : ''} onClick={() => setRange('ALL')}>
              <span className="drv-trips-desktop-only">All history</span>
              <span className="drv-trips-mobile-only">All</span>
            </button>
          </div>
        </div>

        <span className="stat-chip drv-trips-desktop-only"><strong>{rows.length}</strong> trips</span>
        <span className="stat-chip drv-trips-desktop-only"><strong>{totalKm.toLocaleString()}</strong> km</span>

        <span className="spacer" />

        <div className="drv-trips-row-2">
          <span className="drv-trips-mobile-stat">
            <strong>{rows.length}</strong> {rows.length === 1 ? 'trip' : 'trips'} &middot; <strong>{totalKm.toLocaleString()}</strong> km
          </span>

          <div className="drv-trips-actions">
            <button type="button" className="btn btn-outline btn-sm drv-trips-csv-btn" onClick={exportCsv} disabled={rows.length === 0}>
              <Download size={14} />
              <span className="drv-trips-desktop-only">Export CSV</span>
              <span className="drv-trips-mobile-only">CSV</span>
            </button>
            <button type="button" className="btn btn-primary btn-sm drv-trips-log-btn" onClick={() => { setTripDraft(null); setModalType('log-trip'); }}>
              <Route size={14} /> Log a Trip
            </button>
          </div>
        </div>
      </div>

      <div className="card page-body" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap desktop-only-table" style={{ overflow: 'auto' }}>
          <table className="data-table" aria-label="My trip logs">
            <thead>
              <tr>
                <th>Date</th>
                <th>Vehicle</th>
                <th>Route</th>
                <th>Notes</th>
                <th style={{ textAlign: 'right' }}>Distance</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={5}><div className="empty-state">No trips logged {range === 'MONTH' ? 'this month' : 'yet'}. Tap <strong>Log a Trip</strong> after you use a vehicle.</div></td></tr>
              ) : (
                rows.map(t => (
                  <tr key={t.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{formatDate(t.date)}</div>
                      <span className="cell-sub mono">{t.id}</span>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div className="cell-strong">{t.plateNo || t.vehicleCode}</div>
                      <span className="cell-sub">{t.vehicleCode}</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{tripRouteLabel(t)}{t.roundTrip ? ' ⇄' : ''}</div>
                    </td>
                    <td style={{ fontSize: '0.82rem', color: t.notes ? 'var(--text-main)' : 'var(--text-muted)' }}>{t.notes || '—'}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 800 }}>{Number(t.distanceKm).toLocaleString()} km</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Compact Mobile Trip Cards (< 768px only) */}
        <div className="mobile-list-stack" style={{ border: 'none', borderRadius: 0, boxShadow: 'none' }}>
          {rows.length === 0 ? (
            <div className="empty-state" style={{ padding: '1.75rem 1rem', fontSize: '0.82rem' }}>
              No trips logged {range === 'MONTH' ? 'this month' : 'yet'}. Tap <strong>Log a Trip</strong> after you use a vehicle.
            </div>
          ) : (
            rows.map(t => (
              <div key={`m-${t.id}`} className="mobile-list-row" style={{ cursor: 'default' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flex: '1 1 0', minWidth: 0 }}>
                    <strong style={{ fontSize: '0.84rem', color: 'var(--text-main)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {tripRouteLabel(t)}
                    </strong>
                    {t.roundTrip && (
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', flexShrink: 0 }} title="Round trip" aria-label="Round trip">
                        ⇄
                      </span>
                    )}
                  </div>
                  <span className="badge badge-ok mono" style={{ flexShrink: 0, fontSize: '0.72rem', fontVariantNumeric: 'tabular-nums' }}>
                    {Number(t.distanceKm).toLocaleString()} km
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginTop: '4px', fontSize: '0.74rem', color: 'var(--text-secondary)', minWidth: 0 }}>
                  <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.plateNo || t.vehicleCode} <span className="mono" style={{ color: 'var(--text-muted)' }}>&middot; {t.vehicleCode}</span>
                  </span>
                  <span className="mono" style={{ color: 'var(--text-muted)', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>{formatDate(t.date)}</span>
                </div>
                {t.notes && (
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '3px', overflowWrap: 'break-word' }}>{t.notes}</div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
