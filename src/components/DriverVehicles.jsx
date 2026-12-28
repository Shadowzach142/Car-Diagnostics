import React, { useMemo, useState } from 'react';
import { useFleet } from '../context/FleetContext';
import { getVehicleImage } from '../data/fleetData';
import {
  expiryState,
  formatDate,
  getVehicleAvailability,
  getUpcomingBookings
} from '../utils/driverHelpers';
import { Route, CalendarDays, Gauge, ChevronDown } from 'lucide-react';

const docPill = (label, dateStr) => {
  const s = expiryState(dateStr);
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', fontSize: '0.78rem' }}>
      <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{label}</span>
      <span className={`badge badge-${s.tone}`} title={`Until ${formatDate(dateStr)}`}>{s.label}</span>
    </div>
  );
};

export const DriverVehicles = () => {
  const {
    driverVehicles = [],
    bookings = [],
    branches = [],
    globalSearch,
    setActiveTab,
    setModalType,
    setTripDraft
  } = useFleet();

  const [expandedIds, setExpandedIds] = useState({});
  const toggleCard = (id) => setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const list = useMemo(() => {
    const q = (globalSearch || '').toLowerCase().trim();
    if (!q) return driverVehicles;
    return driverVehicles.filter(v =>
      [v.code, v.plateNo, v.makeModel, v.classification].some(f => String(f || '').toLowerCase().includes(q))
    );
  }, [driverVehicles, globalSearch]);

  return (
    <div className="page" style={{ overflowY: 'auto' }}>
      <div className="page-toolbar drv-veh-toolbar">
        <span className="stat-chip drv-veh-desktop-chip"><strong>{driverVehicles.length}</strong> authorized {driverVehicles.length === 1 ? 'vehicle' : 'vehicles'}</span>
        <span className="card-sub drv-veh-desktop-sub">You can only see vehicles the Operations Director cleared you to drive.</span>
        <span className="drv-veh-mobile-summary">
          <strong>{driverVehicles.length}</strong> authorized {driverVehicles.length === 1 ? 'vehicle' : 'vehicles'} &middot; Cleared by Operations Director
        </span>
      </div>

      {list.length === 0 ? (
        <div className="card"><div className="empty-state">No vehicles to show.</div></div>
      ) : (
        <>
        {/* Desktop (>= 769px) Grid */}
        <div className="drv-veh-desktop-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '0.9rem', alignItems: 'stretch' }}>
          {list.map(v => {
            const a = getVehicleAvailability(v, bookings);
            const upcoming = getUpcomingBookings(v, bookings, 3);
            const branch = branches.find(b => b.id === v.branchId);
            return (
              <div key={v.id} className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}>
                <img src={getVehicleImage(v)} alt={v.code} style={{ width: '100%', height: 150, objectFit: 'cover', display: 'block', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 }} />
                <div style={{ padding: '0.9rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.7rem', flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', alignItems: 'flex-start' }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 800, fontSize: '0.98rem', color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {v.plateNo || v.code} <span className="mono" style={{ fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.8rem' }}>· {v.code}</span>
                      </div>
                      <div
                        title={`${v.makeModel} · ${v.year}`}
                        style={{
                          fontSize: '0.78rem',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.4,
                          minHeight: '2.8em',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden'
                        }}
                      >
                        {v.makeModel} · {v.year}
                      </div>
                    </div>
                    <span className={`badge badge-${a.tone}`} style={{ flexShrink: 0 }}>{a.label}</span>
                  </div>

                  <div
                    title={a.detail}
                    style={{
                      fontSize: '0.78rem',
                      color: 'var(--text-secondary)',
                      lineHeight: 1.4,
                      minHeight: '2.8em',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden'
                    }}
                  >
                    {a.detail}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.5rem', alignItems: 'stretch' }}>
                    <div style={{ background: 'var(--bg-surface-subtle)', border: '1px solid var(--border-light)', borderRadius: 8, padding: '0.5rem 0.65rem', minHeight: '68px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Odometer</div>
                      <div style={{ fontWeight: 800, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Gauge size={13} /> {(v.odometerKm || 0).toLocaleString()} km</div>
                    </div>
                    <div style={{ background: 'var(--bg-surface-subtle)', border: '1px solid var(--border-light)', borderRadius: 8, padding: '0.5rem 0.65rem', minHeight: '68px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Station</div>
                      <div
                        title={branch?.municipality || '—'}
                        style={{
                          fontWeight: 700,
                          fontSize: '0.84rem',
                          lineHeight: 1.25,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden'
                        }}
                      >
                        {branch?.municipality || '—'}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    {docPill('Insurance', v.insuranceExpiryDate)}
                    {docPill('LTO registration', v.registrationExpiryDate)}
                  </div>

                  <div style={{ minHeight: '4.1rem', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.3rem' }}>Next schedules</div>
                    {upcoming.length === 0 ? (
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4, minHeight: '2.8em' }}>No upcoming schedules.</div>
                    ) : (
                      <div
                        title={upcoming.map(b => `${formatDate(b.date)} · ${b.title}`).join('\n')}
                        style={{
                          fontSize: '0.78rem',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.4,
                          minHeight: '2.8em',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden'
                        }}
                      >
                        {upcoming.map(b => (
                          <div key={b.id} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            <strong style={{ color: 'var(--text-main)' }}>{formatDate(b.date)}</strong> · {b.title}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto', paddingTop: '0.35rem' }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      style={{ flex: 1, justifyContent: 'center', opacity: v.status === 'ACTIVE' ? 1 : 0.5 }}
                      disabled={v.status !== 'ACTIVE'}
                      onClick={() => { setTripDraft({ vehicleId: v.id }); setModalType('log-trip'); }}
                    >
                      <Route size={14} /> Log trip
                    </button>
                    <button type="button" className="btn btn-sm btn-outline" onClick={() => setActiveTab('bookings')}>
                      <CalendarDays size={14} /> Calendar
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile (< 768px) Collapsible Compact Cards */}
        <div className="drv-veh-mobile-list">
          {list.map((v) => {
            const a = getVehicleAvailability(v, bookings);
            const upcoming = getUpcomingBookings(v, bookings, 2);
            const branch = branches.find((b) => b.id === v.branchId);
            const ins = expiryState(v.insuranceExpiryDate);
            const lto = expiryState(v.registrationExpiryDate);
            const isExpanded = Boolean(expandedIds[v.id]);

            return (
              <div
                key={`m-${v.id}`}
                className="drv-veh-mobile-card"
                role="button"
                tabIndex={0}
                aria-expanded={isExpanded}
                onClick={() => toggleCard(v.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleCard(v.id);
                  }
                }}
              >
                <div className="drv-veh-mobile-head">
                  <img src={getVehicleImage(v)} alt={v.code} className="drv-veh-mobile-thumb" />
                  <div className="drv-veh-mobile-main">
                    <div className="drv-veh-mobile-top">
                      <span className="drv-veh-mobile-plate">{v.plateNo || v.code}</span>
                      <span className="mono drv-veh-mobile-code">{v.code}</span>
                      <span className={`badge badge-${a.tone} dash-mobile-alert-badge`}>{a.label}</span>
                    </div>
                    <div className="drv-veh-mobile-model">
                      {v.makeModel} &middot; {v.year}
                    </div>
                  </div>
                  <ChevronDown size={16} className={`dash-mobile-alert-chevron${isExpanded ? ' rotated' : ''}`} />
                </div>

                {isExpanded && (
                  <div className="drv-veh-mobile-body">
                    {/* 2-col Odometer + Station */}
                    <div className="drv-veh-mobile-metrics">
                      <div className="drv-veh-mobile-tile">
                        <span className="drv-veh-mobile-tile-label">Odometer</span>
                        <span className="drv-veh-mobile-tile-val mono">
                          <Gauge size={12} style={{ flexShrink: 0 }} /> {(v.odometerKm || 0).toLocaleString()} km
                        </span>
                      </div>
                      <div className="drv-veh-mobile-tile">
                        <span className="drv-veh-mobile-tile-label">Station</span>
                        <span className="drv-veh-mobile-tile-val">{branch?.municipality || '—'}</span>
                      </div>
                    </div>

                    {/* Side-by-side Insurance & LTO Reg */}
                    <div className="drv-veh-mobile-docs">
                      <div className="drv-veh-mobile-doc-item">
                        <span className="drv-veh-mobile-tile-label">Insurance</span>
                        <span className={`badge badge-${ins.tone} dash-mobile-alert-badge`} title={`Until ${formatDate(v.insuranceExpiryDate)}`}>
                          {ins.label}
                        </span>
                      </div>
                      <div className="drv-veh-mobile-doc-item">
                        <span className="drv-veh-mobile-tile-label">LTO Reg</span>
                        <span className={`badge badge-${lto.tone} dash-mobile-alert-badge`} title={`Until ${formatDate(v.registrationExpiryDate)}`}>
                          {lto.label}
                        </span>
                      </div>
                    </div>

                    {/* Assignment / Next schedules */}
                    <div className="drv-veh-mobile-sched">
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', lineHeight: 1.35 }}>
                        {a.detail}
                      </div>
                      {upcoming.length > 0 && (
                        <div style={{ marginTop: '0.25rem', fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                          <span style={{ fontWeight: 700, textTransform: 'uppercase', fontSize: '0.64rem', letterSpacing: '0.05em', marginRight: '0.35rem' }}>
                            Next:
                          </span>
                          <strong style={{ color: 'var(--text-main)' }}>{formatDate(upcoming[0].date)}</strong> &middot; {upcoming[0].title}
                        </div>
                      )}
                    </div>

                    {/* Bottom 2-col Actions */}
                    <div className="drv-veh-mobile-actions">
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        style={{ opacity: v.status === 'ACTIVE' ? 1 : 0.5 }}
                        disabled={v.status !== 'ACTIVE'}
                        onClick={(e) => {
                          e.stopPropagation();
                          setTripDraft({ vehicleId: v.id });
                          setModalType('log-trip');
                        }}
                      >
                        <Route size={13} /> Log trip
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveTab('bookings');
                        }}
                      >
                        <CalendarDays size={13} /> Calendar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        </>
      )}
    </div>
  );
};
