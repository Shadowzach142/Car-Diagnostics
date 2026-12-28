import React, { useState, useMemo, useEffect } from 'react';
import { useFleet } from '../context/FleetContext';
import { getVehicleImage, getVehicleAuthorizedDrivers } from '../data/fleetData';
import {
  Car,
  Plus,
  RotateCcw,
  LayoutGrid,
  List,
  MapPin,
  Settings,
  ShieldCheck,
  AlertTriangle,
  Activity
} from 'lucide-react';

const getValidityState = (expiryStr) => {
  if (!expiryStr) return { label: 'VALID', tone: 'valid' };
  const exp = new Date(expiryStr);
  if (isNaN(exp)) return { label: 'VALID', tone: 'valid' };
  const now = new Date();
  const diffDays = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { label: 'EXPIRED', tone: 'expired' };
  if (diffDays <= 90) return { label: 'EXPIRING SOON', tone: 'expiring' };
  return { label: 'VALID', tone: 'valid' };
};

const getInitials = (name) =>
  (name || '')
    .replace(/^Engr\.\s+/i, '')
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'OP';

const ValidityPill = ({ state }) => {
  const styles =
    state.tone === 'expired'
      ? { bg: 'var(--bad-bg)', dot: 'var(--bad-dot)', color: 'var(--bad-text)' }
      : state.tone === 'expiring'
      ? { bg: 'var(--warn-bg)', dot: 'var(--warn-dot)', color: 'var(--warn-text)' }
      : { bg: 'var(--ok-bg)', dot: 'var(--ok-dot)', color: 'var(--ok-text)' };

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.35rem',
        padding: '3px 9px',
        borderRadius: '999px',
        fontSize: '0.74rem',
        fontWeight: 500,
        background: styles.bg,
        color: styles.color,
        fontVariantNumeric: 'tabular-nums'
      }}
    >
      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: styles.dot, flexShrink: 0 }} aria-hidden="true" />
      {state.label}
    </span>
  );
};

export const VehicleProfiling = () => {
  const {
    settings,
    editables = {},
    vehicles = [],
    drivers = [],
    branches = [],
    workOrders = [],
    driverVehicles = [],
    setTripDraft,
    globalSearch,
    setFocusedHealthVehicleId,
    focusedProfileVehicleId,
    setFocusedProfileVehicleId,
    setActiveTab,
    setModalType,
    setSelectedVehicle
  } = useFleet();

  const isMechanic = settings?.currentRole === 'MECHANIC';
  const isDriver = settings?.currentRole === 'DRIVER';
  const isDirector = settings?.currentRole === 'DIRECTOR';
  const mechNameNorm = (settings?.currentMechanic || '').split(' (')[0].trim().toLowerCase();
  const matchedDriver = useMemo(
    () => drivers.find(d => (d.name || '').trim().toLowerCase() === mechNameNorm),
    [drivers, mechNameNorm]
  );

  const vehicleClassifications = editables.vehicleClassifications || [
    'Bucket Truck',
    'Truck',
    'Pickup',
    'Van',
    'Motorcycle',
    'Car / Sedan'
  ];

  const [branchFilter, setBranchFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'

  const focusedProfileIds = Array.isArray(focusedProfileVehicleId)
    ? focusedProfileVehicleId
    : focusedProfileVehicleId
    ? [focusedProfileVehicleId]
    : [];

  useEffect(() => {
    if (focusedProfileIds.length === 0) return;
    setBranchFilter('ALL');
    setCategoryFilter('ALL');
    setViewMode('cards');
    const firstId = focusedProfileIds[0];
    const scrollTimer = setTimeout(() => {
      const el = document.getElementById(`profiling-card-${firstId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
    const clearTimer = setTimeout(() => {
      setFocusedProfileVehicleId(null);
    }, 2400);
    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [focusedProfileVehicleId, setFocusedProfileVehicleId]);

  const filteredVehicles = useMemo(() => {
    let list = isDriver ? driverVehicles : vehicles;

    if (branchFilter !== 'ALL') {
      list = list.filter(v => v.branchId === branchFilter);
    }

    if (categoryFilter !== 'ALL') {
      list = list.filter(v => v.classification === categoryFilter);
    }

    const q = (globalSearch || '').toLowerCase().trim();
    if (!q) return list;

    return list.filter(v => {
      const authorized = getVehicleAuthorizedDrivers(v, drivers);
      const searchFields = [
        v.code,
        v.plateNo,
        v.makeModel,
        v.classification,
        v.vin,
        v.assetTag,
        ...authorized.map(d => d.name),
        ...authorized.map(d => d.employeeId)
      ];
      return searchFields.some(f => String(f || '').toLowerCase().includes(q));
    });
  }, [vehicles, driverVehicles, isDriver, drivers, branchFilter, categoryFilter, globalSearch]);

  const resetFilters = () => {
    setBranchFilter('ALL');
    setCategoryFilter('ALL');
  };

  const hasActiveFilters = branchFilter !== 'ALL' || categoryFilter !== 'ALL';

  return (
    <div className="page">
      {/* Page Toolbar */}
      <div className="page-toolbar">
        <div className="toolbar-filters-strip no-scrollbar">
          <select
            className="form-select toolbar-select"
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            aria-label="Filter branch station"
          >
            <option value="ALL">All branches</option>
            {branches.map(b => (
              <option key={b.id} value={b.id}>{b.municipality}</option>
            ))}
          </select>

          <select
            className="form-select toolbar-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter vehicle classification"
          >
            <option value="ALL">All classifications</option>
            {vehicleClassifications.map(cls => (
              <option key={cls} value={cls}>{cls}</option>
            ))}
          </select>

          {hasActiveFilters && (
            <button type="button" className="btn btn-sm btn-outline" onClick={resetFilters}>
              <RotateCcw size={14} /> Reset
            </button>
          )}

          {globalSearch && (
            <span className="stat-chip" style={{ color: 'var(--text-secondary)' }}>
              Search: &ldquo;{globalSearch}&rdquo;
            </span>
          )}
        </div>

        <span className="spacer" />

        <div className="toolbar-primary-row">
          <div className="toolbar-meta-group">
            <span className="stat-chip">ASSETS <strong>{filteredVehicles.length}</strong></span>

            <div className="segmented toolbar-view-toggle no-print" role="group" aria-label="View toggle">
              <button
                type="button"
                className={viewMode === 'cards' ? 'active' : ''}
                onClick={() => setViewMode('cards')}
                title="Card grid view"
                aria-label="Card grid view"
              >
                <LayoutGrid size={15} />
              </button>
              <button
                type="button"
                className={viewMode === 'table' ? 'active' : ''}
                onClick={() => setViewMode('table')}
                title="Table list view"
                aria-label="Table list view"
              >
                <List size={15} />
              </button>
            </div>
          </div>

          {isDirector && (
            <button
              type="button"
              className="btn btn-primary no-print"
              onClick={() => setModalType('add-vehicle')}
              title="Register new utility vehicle asset"
            >
              <Plus size={16} /> Add Vehicle
            </button>
          )}
        </div>
      </div>

      {/* Page Body */}
      <div className="page-body">
        {filteredVehicles.length === 0 ? (
          <div className="empty-state" style={{ padding: '3rem 1rem' }}>
            <Car size={36} color="var(--text-tertiary)" style={{ marginBottom: '0.75rem' }} />
            <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.25rem' }}>No vehicles match filter</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Try adjusting your branch or classification filters, or clear your search term.
            </div>
          </div>
        ) : viewMode === 'cards' ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))',
              gap: '1.15rem'
            }}
          >
            {filteredVehicles.map(v => {
              const authorizedDrivers = getVehicleAuthorizedDrivers(v, drivers);
              const branch = branches.find(b => b.id === v.branchId);
              const img = getVehicleImage(v);
              const insState = getValidityState(v.insuranceExpiryDate);
              const regState = getValidityState(v.registrationExpiryDate);
              const specText =
                v.specs?.reach && !v.specs.reach.startsWith('N/A')
                  ? v.specs.reach
                  : v.classification;

              return (
                <div
                  key={v.id}
                  id={`profiling-card-${v.id}`}
                  className={`data-card vp-card ${focusedProfileIds.includes(v.id) ? 'health-focus-pulse' : ''}`}
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                    borderRadius: '20px',
                    padding: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxShadow: 'var(--shadow-card)'
                  }}
                >
                  <div>
                    {/* Top Row: Thumbnail + Plate/Year + Model + Code Pill */}
                    <div className="vp-card-head" style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', marginBottom: '0.6rem' }}>
                      <img
                        className="vp-card-thumb"
                        src={img}
                        alt={v.plateNo || v.code}
                        style={{
                          width: '50px',
                          height: '50px',
                          borderRadius: '12px',
                          objectFit: 'cover',
                          background: 'var(--bg-surface-subtle)',
                          flexShrink: 0
                        }}
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.96rem', fontWeight: 600, color: 'var(--text-main)', fontVariantNumeric: 'tabular-nums' }}>
                            {v.plateNo || v.code}
                          </strong>
                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 500,
                              color: 'var(--text-secondary)',
                              background: 'var(--bg-hover)',
                              borderRadius: '999px',
                              padding: '1px 7px',
                              fontVariantNumeric: 'tabular-nums'
                            }}
                          >
                            {v.year}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: '0.82rem',
                            color: 'var(--text-secondary)',
                            marginTop: '2px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                          title={v.makeModel}
                        >
                          {v.makeModel}
                        </div>
                        <span
                          className="mono"
                          style={{
                            display: 'inline-block',
                            marginTop: '4px',
                            fontSize: '0.72rem',
                            fontWeight: 500,
                            color: 'var(--text-muted)',
                            background: 'var(--bg-hover)',
                            borderRadius: '6px',
                            padding: '1px 6px'
                          }}
                        >
                          {v.code}
                        </span>
                      </div>
                    </div>

                    {/* Authorized Personnel Avatar Chips Row */}
                    <button
                      type="button"
                      className="vp-card-auth"
                      onClick={() => {
                        setSelectedVehicle(v);
                        setModalType(isDirector ? 'vehicle-access' : 'vehicle-detail');
                      }}
                      title={isDirector ? `Manage authorized personnel for ${v.code}` : `View authorized personnel for ${v.code}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        background: 'transparent',
                        border: 'none',
                        padding: '0.1rem 0',
                        marginBottom: '0.65rem',
                        cursor: 'pointer'
                      }}
                    >
                      {authorizedDrivers.length > 0 ? (
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          {authorizedDrivers.slice(0, 3).map((d, idx) => (
                            <span
                              key={d.id}
                              title={d.name}
                              style={{
                                width: '24px',
                                height: '24px',
                                borderRadius: '50%',
                                background: 'var(--bg-surface-subtle)',
                                border: '1.5px solid var(--bg-surface)',
                                boxShadow: '0 0 0 1px var(--border-light)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.62rem',
                                fontWeight: 800,
                                color: 'var(--text-main)',
                                marginLeft: idx === 0 ? 0 : '-6px'
                              }}
                            >
                              {getInitials(d.name)}
                            </span>
                          ))}
                          {authorizedDrivers.length > 3 && (
                            <span
                              style={{
                                width: '24px',
                                height: '24px',
                                borderRadius: '50%',
                                background: 'var(--bg-surface-subtle)',
                                border: '1.5px solid var(--bg-surface)',
                                boxShadow: '0 0 0 1px var(--border-light)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.62rem',
                                fontWeight: 800,
                                color: 'var(--text-secondary)',
                                marginLeft: '-6px'
                              }}
                            >
                              +{authorizedDrivers.length - 3}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: 'var(--bg-surface-subtle)',
                            border: '1px dashed var(--border-medium)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            color: 'var(--text-tertiary)'
                          }}
                        >
                          +
                        </span>
                      )}
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          letterSpacing: '0.05em',
                          textTransform: 'uppercase',
                          color: 'var(--text-tertiary)'
                        }}
                      >
                        {authorizedDrivers.length > 0 ? 'AUTHORIZED' : 'NO AUTHORIZED'}
                      </span>
                    </button>

                    {/* Station & Spec Rows */}
                    <div className="vp-station-spec-grid" style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginBottom: '0.7rem' }}>
                      <div className="vp-station-spec-item" style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <MapPin size={14} color="var(--text-muted)" style={{ marginTop: '2px', flexShrink: 0 }} />
                        <div style={{ minWidth: 0 }}>
                          <div className="vp-station-spec-label" style={{ fontSize: '0.68rem', fontWeight: 500, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            STATION
                          </div>
                          <div className="vp-station-spec-val" style={{ fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-main)' }}>
                            {branch?.municipality ? `${branch.municipality} District` : 'Central HQ'}
                          </div>
                        </div>
                      </div>

                      <div className="vp-station-spec-item" style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <Settings size={14} color="var(--text-muted)" style={{ marginTop: '2px', flexShrink: 0 }} />
                        <div style={{ minWidth: 0 }}>
                          <div className="vp-station-spec-label" style={{ fontSize: '0.68rem', fontWeight: 500, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            SPEC / TYPE
                          </div>
                          <div className="vp-station-spec-val" style={{ fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {specText}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Validity Badges Tonal Sub-Card — Side-by-Side 2-Column Grid */}
                    <div
                      className="vp-compliance-box"
                      style={{
                        background: 'var(--bg-surface-subtle)',
                        borderRadius: '14px',
                        padding: '0.6rem 0.75rem',
                        marginBottom: '0.75rem',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                        gap: '0.75rem'
                      }}
                    >
                      <div style={{ borderRight: '1px solid var(--divider-inner)', paddingRight: '0.65rem', minWidth: 0 }}>
                        <div style={{ fontSize: '0.66rem', fontWeight: 500, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
                          INSURANCE
                        </div>
                        <ValidityPill state={insState} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.66rem', fontWeight: 500, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
                          LTO REG
                        </div>
                        <ValidityPill state={regState} />
                      </div>
                    </div>
                  </div>

                  {/* Card Footer: Pill Actions */}
                  <div className="vp-card-actions" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 120px), 1fr))', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      onClick={() => {
                        setSelectedVehicle(v);
                        setModalType('vehicle-detail');
                      }}
                      style={{ width: '100%', justifyContent: 'center' }}
                    >
                      View Profile
                    </button>
                    {isDriver ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        disabled={v.status !== 'ACTIVE'}
                        onClick={() => {
                          if (setTripDraft) setTripDraft({ vehicleId: v.id });
                          setModalType('log-trip');
                        }}
                        style={{
                          width: '100%',
                          justifyContent: 'center',
                          cursor: v.status === 'ACTIVE' ? 'pointer' : 'not-allowed',
                          opacity: v.status === 'ACTIVE' ? 1 : 0.45
                        }}
                        title={`Log a trip for ${v.code}`}
                      >
                        Log trip
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        onClick={() => {
                          setFocusedHealthVehicleId(v.id);
                          setActiveTab('health');
                        }}
                        style={{ width: '100%', justifyContent: 'center' }}
                        title={`View ${v.code} in Vehicle Health`}
                      >
                        <Activity size={13} /> Car Health
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Table View (Desktop Table + Mobile Stacked List Cards) */
          <>
            <div className="mobile-list-stack">
              {filteredVehicles.map(v => {
                const branch = branches.find(b => b.id === v.branchId);
                const img = getVehicleImage(v);
                const insState = getValidityState(v.insuranceExpiryDate);
                const regState = getValidityState(v.registrationExpiryDate);

                return (
                  <div
                    key={v.id}
                    className="mobile-list-row"
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedVehicle(v);
                      setModalType('vehicle-detail');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedVehicle(v);
                        setModalType('vehicle-detail');
                      }
                    }}
                    style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}
                  >
                    {/* Left: Compact Vehicle Thumbnail */}
                    <img
                      src={img}
                      alt={v.code}
                      style={{
                        width: '56px',
                        height: '44px',
                        borderRadius: '10px',
                        objectFit: 'cover',
                        background: 'var(--bg-surface-subtle)',
                        flexShrink: 0,
                        marginTop: '2px'
                      }}
                    />

                    {/* Right: Plate + Fleet Code + Model + Classification/Station & Compliance */}
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.28rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.45rem' }}>
                        <div style={{ minWidth: 0, flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          <strong style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)', fontVariantNumeric: 'tabular-nums' }}>
                            {v.plateNo || v.code}
                          </strong>
                          <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginLeft: '0.35rem' }}>
                            &bull; {v.code}
                          </span>
                        </div>

                        {isDriver ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-primary no-print"
                            disabled={v.status !== 'ACTIVE'}
                            style={{ minHeight: '26px', padding: '0 0.65rem', fontSize: '0.72rem', opacity: v.status === 'ACTIVE' ? 1 : 0.45 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (setTripDraft) setTripDraft({ vehicleId: v.id });
                              setModalType('log-trip');
                            }}
                          >
                            Log trip
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline no-print"
                            style={{ minHeight: '26px', padding: '0 0.6rem', fontSize: '0.72rem', flexShrink: 0 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setGlobalSearch(v.code);
                              setActiveTab('health');
                            }}
                          >
                            <Activity size={12} /> Health
                          </button>
                        )}
                      </div>

                      <div style={{
                        fontSize: '0.8rem',
                        color: 'var(--text-secondary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        {v.makeModel} ({v.year})
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginTop: '2px' }}>
                        <span className="badge badge-muted" style={{ fontSize: '0.7rem', padding: '2px 7px' }}>
                          {v.classification}
                        </span>
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {branch?.municipality || 'Central HQ'}
                        </span>
                        {(insState.tone !== 'valid' || regState.tone !== 'valid') && (
                          <ValidityPill state={insState.tone === 'expired' || regState.tone === 'expired' ? (insState.tone === 'expired' ? insState : regState) : (insState.tone === 'expiring' ? insState : regState)} />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="card desktop-only-table">
              <div className="table-scroll">
                <table className="data-table" aria-label="Car profiling table">
                <thead>
                  <tr>
                    <th>Vehicle</th>
                    <th>Classification</th>
                    <th>Station</th>
                    <th>Authorized</th>
                    <th>Insurance</th>
                    <th>LTO Reg</th>
                    <th className="num">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVehicles.map(v => {
                    const authorizedDrivers = getVehicleAuthorizedDrivers(v, drivers);
                    const branch = branches.find(b => b.id === v.branchId);
                    const img = getVehicleImage(v);
                    const insState = getValidityState(v.insuranceExpiryDate);
                    const regState = getValidityState(v.registrationExpiryDate);

                    return (
                      <tr key={v.id}>
                        <td>
                          <div className="profiling-table-vehicle-cell">
                            <img
                              src={img}
                              alt={v.code}
                              style={{
                                width: '40px',
                                height: '30px',
                                borderRadius: '4px',
                                objectFit: 'cover',
                                border: '1px solid var(--border-subtle)',
                                flexShrink: 0
                              }}
                            />
                            <div>
                              <div className="cell-primary">
                                {v.plateNo} <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>&bull; {v.code}</span>
                              </div>
                              <div className="cell-sub">{v.makeModel} ({v.year})</div>
                            </div>
                          </div>
                        </td>
                        <td><span className="badge badge-muted">{v.classification}</span></td>
                        <td>{branch?.municipality || 'Central HQ'}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            onClick={() => {
                              setSelectedVehicle(v);
                              setModalType(isDirector ? 'vehicle-access' : 'vehicle-detail');
                            }}
                          >
                            {authorizedDrivers.length} Authorized
                          </button>
                        </td>
                        <td><ValidityPill state={insState} /></td>
                        <td><ValidityPill state={regState} /></td>
                        <td className="num">
                          <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                            {isDriver ? (
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                disabled={v.status !== 'ACTIVE'}
                                style={{ opacity: v.status === 'ACTIVE' ? 1 : 0.5 }}
                                onClick={() => {
                                  if (setTripDraft) setTripDraft({ vehicleId: v.id });
                                  setModalType('log-trip');
                                }}
                              >
                                Log trip
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline"
                                onClick={() => {
                                  setGlobalSearch(v.code);
                                  setActiveTab('health');
                                }}
                              >
                                <Activity size={13} /> Car Health
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-sm btn-outline"
                              onClick={() => {
                                setSelectedVehicle(v);
                                setModalType('vehicle-detail');
                              }}
                            >
                              View Profile
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
