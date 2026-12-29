import React, { useMemo, useState } from 'react';
import { useFleet } from '../context/FleetContext';
import { getVehicleImage } from '../data/fleetData';
import { expiryState, formatDate, monthKey, sumKm } from '../utils/driverHelpers';
import { Pencil, Save, X, Phone, Mail, Building2, MapPin, IdCard } from 'lucide-react';

const StatTile = ({ label, children, mono = false }) => (
  <div className="drv-prof-tile">
    <div className="drv-prof-tile-label">{label}</div>
    <div className={`drv-prof-tile-value${mono ? ' mono' : ''}`}>{children}</div>
  </div>
);

export const DriverProfile = () => {
  const {
    activeDriver,
    driverVehicles = [],
    driverTripLogs = [],
    branches = [],
    updateOwnDriverContact
  } = useFleet();

  const [editing, setEditing] = useState(false);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  const thisMonth = monthKey();
  const monthTrips = useMemo(() => driverTripLogs.filter(t => String(t.date).slice(0, 7) === thisMonth), [driverTripLogs, thisMonth]);

  if (!activeDriver) return <div className="page"><div className="card"><div className="empty-state">No driver profile found.</div></div></div>;

  const d = activeDriver;
  const branch = branches.find(b => b.id === d.branchId);
  const lic = expiryState(d.licenseExpiry);
  const initials = (d.name || '?').split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();

  const startEdit = () => {
    setPhone(d.phone || '');
    setEmail(d.email || '');
    setEditing(true);
  };
  const save = () => {
    if (updateOwnDriverContact({ phone, email })) setEditing(false);
  };

  return (
    <div className="page" style={{ overflowY: 'auto' }}>
      {/* Profile Identity + Contact + Trip Summary */}
      <div className="card drv-prof-card">
        <div className="drv-prof-head">
          <div className="drv-prof-avatar" aria-hidden="true">{initials}</div>
          <div className="drv-prof-identity">
            <div className="drv-prof-name">{d.name}</div>
            <div className="drv-prof-role-row">
              <span className="drv-prof-role">{d.title || d.role}</span>
              <span className="drv-prof-id-pill mono">{d.employeeId}</span>
            </div>
          </div>

          {!editing && (
            <button type="button" className="btn btn-sm btn-outline drv-prof-edit-btn" onClick={startEdit}>
              <Pencil size={13} />
              <span className="drv-prof-desktop-only">Edit contact</span>
              <span className="drv-prof-mobile-only">Edit</span>
            </button>
          )}
        </div>

        {/* Department & Station Metadata Row */}
        <div className="drv-prof-meta">
          <span className="drv-prof-meta-item">
            <Building2 size={13} style={{ flexShrink: 0 }} />
            <span>{d.department || '—'}</span>
          </span>
          <span className="drv-prof-meta-item">
            <MapPin size={13} style={{ flexShrink: 0 }} />
            <span>{branch?.name || branch?.municipality || '—'}</span>
          </span>
        </div>

        {/* Grouped Contact Surface (Mobile + Email) */}
        <div className={`drv-prof-contact-group${editing ? ' is-editing' : ''}`}>
          <div className="drv-prof-contact-row">
            <div className="drv-prof-contact-label">
              <Phone size={13} style={{ flexShrink: 0 }} />
              <span>Mobile</span>
            </div>
            {editing ? (
              <input
                className="form-input drv-prof-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                aria-label="Mobile number"
              />
            ) : (
              <div className="drv-prof-contact-val mono">{d.phone || '—'}</div>
            )}
          </div>

          <div className="drv-prof-contact-row">
            <div className="drv-prof-contact-label">
              <Mail size={13} style={{ flexShrink: 0 }} />
              <span>Email</span>
            </div>
            {editing ? (
              <input
                className="form-input drv-prof-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-label="Email"
              />
            ) : (
              <div className="drv-prof-contact-val">{d.email || '—'}</div>
            )}
          </div>
        </div>

        {editing && (
          <div className="drv-prof-save-bar">
            <button type="button" className="btn btn-sm btn-outline" onClick={() => setEditing(false)}>
              <X size={14} /> Cancel
            </button>
            <button type="button" className="btn btn-sm btn-primary" onClick={save}>
              <Save size={14} /> Save changes
            </button>
          </div>
        )}

        {/* 2-Column Compact Trip Stat Tiles */}
        <div className="drv-prof-stats-grid">
          <StatTile label="Trips this month" mono>
            {monthTrips.length} &middot; {sumKm(monthTrips).toLocaleString()} km
          </StatTile>
          <StatTile label="Trips logged (all time)" mono>
            {driverTripLogs.length} &middot; {sumKm(driverTripLogs).toLocaleString()} km
          </StatTile>
        </div>
      </div>

      {/* Driver's License Card */}
      <div className="card drv-prof-card">
        <div className="drv-prof-lic-head">
          <div style={{ minWidth: 0 }}>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <IdCard size={16} /> Driver&apos;s License
            </div>
            <div className="drv-prof-lic-sub">Renewals are recorded by the Operations Director (Employees).</div>
          </div>
          <span className={`badge badge-${lic.tone}`} style={{ flexShrink: 0 }}>{lic.label}</span>
        </div>

        <div className="drv-prof-lic-grid">
          <StatTile label="License no." mono>{d.licenseNo || '—'}</StatTile>
          <StatTile label="Type / restrictions">{d.licenseType || '—'}</StatTile>
          <StatTile label="Date acquired" mono>{formatDate(d.licenseAcquiredDate)}</StatTile>
          <StatTile label="Expiry date" mono>{formatDate(d.licenseExpiry)}</StatTile>
        </div>

        {lic.tone !== 'success' && (
          <div className="inline-alert" style={{ marginTop: '0.75rem' }}>
            {lic.tone === 'danger'
              ? 'Your license has expired. You should not drive company vehicles until it is renewed — inform the Operations Director.'
              : 'Your license expires soon. Please schedule your LTO renewal and inform the Operations Director.'}
          </div>
        )}
      </div>

      {/* Authorized Vehicles Card */}
      <div className="card drv-prof-card">
        <div className="card-head" style={{ marginBottom: '0.65rem' }}>
          <div>
            <div className="card-title">Vehicles I can drive</div>
            <div className="card-sub">{driverVehicles.length} authorized</div>
          </div>
        </div>
        {driverVehicles.length === 0 ? (
          <div className="empty-state">No vehicle access granted yet.</div>
        ) : (
          <div className="drv-prof-veh-grid">
            {driverVehicles.map(v => (
              <div key={v.id} className="drv-prof-veh-chip">
                <img src={getVehicleImage(v)} alt="" style={{ width: 42, height: 32, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div className="mono" style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-main)' }}>{v.plateNo || v.code}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{v.code}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
