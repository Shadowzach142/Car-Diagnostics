import React, { useState } from 'react';
import { useFleet } from '../context/FleetContext';
import { getVehicleImage, WORK_ORDER_STAGES } from '../data/fleetData';
import { parseVehicleAlert } from '../utils/formatters';
import {
  Truck,
  CheckCircle2,
  Wrench,
  ClipboardList,
  Search,
  AlertTriangle,
  Clock,
  ArrowRight,
  Activity,
  Users,
  FileText,
  ShieldCheck,
  CalendarDays,
  Plus,
  Play,
  ChevronDown
} from 'lucide-react';

const COMPLETED = 'Completed / Released';

const STATUS_META = {
  ACTIVE: { label: 'Active', color: '#10B981' },
  'IN-SHOP': { label: 'In-Shop', color: '#F59E0B' },
  OFFLINE: { label: 'Offline', color: '#EF4444' }
};

const shortPerson = (str) => {
  if (!str) return 'Motorpool Specialist';
  return str.split(' (')[0].trim();
};

const getValidityState = (expiryStr) => {
  if (!expiryStr) return 'valid';
  const exp = new Date(expiryStr);
  if (isNaN(exp)) return 'valid';
  const diffDays = Math.ceil((exp - new Date()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'expired';
  if (diffDays <= 90) return 'expiring';
  return 'valid';
};

const evaluateVehicleDiagnostics = (vehicle) => {
  const diags = Array.isArray(vehicle?.diagnostics) ? vehicle.diagnostics : [];
  const currentOdo = Number(vehicle?.odometerKm) || 0;
  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let worstStatus = 'HEALTHY';
  let primaryAlertDiag = null;

  diags.forEach((diag) => {
    const mode = diag.trackMode || 'BOTH';
    const targetKm = Number(diag.targetKm) || 0;
    const remainingKm = targetKm > 0 ? targetKm - currentOdo : null;

    let remainingDays = null;
    if (diag.targetDate) {
      const parts = String(diag.targetDate).split('-').map(Number);
      const targetLocal = parts.length === 3 ? new Date(parts[0], parts[1] - 1, parts[2]) : new Date(diag.targetDate);
      if (!isNaN(targetLocal)) {
        remainingDays = Math.ceil((targetLocal - todayLocal) / (1000 * 60 * 60 * 24));
      }
    }

    let kmStatus = 'HEALTHY';
    if (mode === 'KM' || mode === 'BOTH') {
      if (remainingKm !== null && remainingKm <= 0) kmStatus = 'OVERDUE';
      else if (remainingKm !== null && remainingKm <= 1200) kmStatus = 'DUE_SOON';
    }

    let dateStatus = 'HEALTHY';
    if (mode === 'DATE' || mode === 'BOTH') {
      if (remainingDays !== null && remainingDays < 0) dateStatus = 'OVERDUE';
      else if (remainingDays !== null && remainingDays <= 21) dateStatus = 'DUE_SOON';
    }

    let status = 'HEALTHY';
    if (kmStatus === 'OVERDUE' || dateStatus === 'OVERDUE') status = 'OVERDUE';
    else if (kmStatus === 'DUE_SOON' || dateStatus === 'DUE_SOON') status = 'DUE_SOON';

    if (status === 'OVERDUE') {
      if (worstStatus !== 'OVERDUE') {
        worstStatus = 'OVERDUE';
        primaryAlertDiag = { ...diag, remainingKm, remainingDays, status };
      }
    } else if (status === 'DUE_SOON' && worstStatus === 'HEALTHY') {
      worstStatus = 'DUE_SOON';
      primaryAlertDiag = { ...diag, remainingKm, remainingDays, status };
    }
  });

  return { worstStatus, primaryAlertDiag };
};

const Kpi = ({ icon: Icon, tone, label, value, note, onClick, alertRed }) => (
  <div
    className={`card kpi-card ${alertRed ? 'kpi-alert-accent' : ''}`}
    onClick={onClick}
    role={onClick ? 'button' : undefined}
    tabIndex={onClick ? 0 : undefined}
    onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
    style={onClick ? { cursor: 'pointer' } : undefined}
  >
    <div className={`kpi-icon ${alertRed ? '' : `tone-${tone}`}`}>
      <Icon size={19} />
    </div>
    <div className="kpi-body" style={{ minWidth: 0, flex: 1 }}>
      <div className="kpi-label">
        {label}
      </div>
      <div className="kpi-value">
        {value}
      </div>
      <div className="kpi-note">
        {note}
      </div>
    </div>
  </div>
);

export const Dashboard = () => {
  const {
    vehicles = [],
    branches = [],
    workOrders = [],
    drivers = [],
    bookings = [],
    repairArchive = [],
    editables = {},
    setSelectedVehicle,
    setSelectedDriver,
    setSelectedBooking,
    setModalType,
    settings,
    updateWorkOrderStage,
    setActiveTab,
    setFocusedHealthVehicleId,
    setFocusedProfileVehicleId,
    setFocusedMaintenanceIds,
    setFocusedTabPulse
  } = useFleet();

  const [leftTab, setLeftTab] = useState('attention'); // Operator: 'attention' | 'maintenance' | 'expiry'
  const [expandedMobileAlerts, setExpandedMobileAlerts] = useState({});

  const toggleMobileAlert = (keyId) => {
    setExpandedMobileAlerts(prev => ({ ...prev, [keyId]: !prev[keyId] }));
  };

  const isMechanic = settings?.currentRole === 'MECHANIC';
  const mechFull = settings?.currentMechanic || '';
  const mechShort = mechFull.split(' (')[0].trim();
  const mechNorm = mechShort.toLowerCase();

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  if (isMechanic) {
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const myOrders = workOrders.filter(
      wo => (wo.assignedMechanic || '').split(' (')[0].trim().toLowerCase() === mechNorm
    );
    const myBoardOrders = myOrders.filter(wo => !wo.archivedFromBoard);
    const forMaintOrders = myBoardOrders.filter(
      wo => wo.status !== COMPLETED && (wo.currentStage || 'Active Repair / Servicing') === 'Queued / Inspection'
    );
    const underMaintOrders = myBoardOrders.filter(
      wo => wo.status !== COMPLETED && (wo.currentStage || 'Active Repair / Servicing') !== 'Queued / Inspection'
    );
    const myDoneOrders = myBoardOrders.filter(wo => wo.status === COMPLETED || wo.currentStage === COMPLETED);

    const myUpcomingBookings = (bookings || [])
      .filter(b => {
        if (b.status === 'Completed') return false;
        const endStr = b.deadline || b.date || '';
        if (endStr < todayStr) return false;
        const createdByMe = b.createdByRole === 'MECHANIC' && (b.createdBy || '').split(' (')[0].trim().toLowerCase() === mechNorm;
        const assignedToMe = (b.driver || '').split(' (')[0].trim().toLowerCase() === mechNorm;
        return createdByMe || (b.type === 'MAINTENANCE' && assignedToMe);
      })
      .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));

    const myReportsThisMonth = (repairArchive || []).filter(
      r => (r.mechanic || '').split(' (')[0].trim().toLowerCase() === mechNorm && String(r.date || '').slice(0, 7) === currentMonthKey
    );

    const myDriverRecord = drivers.find(d => (d.name || '').trim().toLowerCase() === mechNorm);
    const myLicenseState = getValidityState(myDriverRecord?.licenseExpiry);
    const hasMyLicenseAlert = myLicenseState === 'expired' || myLicenseState === 'expiring';

    // Active maintenance queue (For Maintenance + Under Maintenance together, visible at once)
    const myActiveQueue = [...forMaintOrders, ...underMaintOrders];
    const mechNameParts = (mechShort || 'Mechanic').trim().split(/\s+/);
    const mechFirstName = /^(engr|dr|atty|mr|ms|mrs)\.?$/i.test(mechNameParts[0]) && mechNameParts[1]
      ? `${mechNameParts[0]} ${mechNameParts[1]}`
      : mechNameParts[0];

    // Ongoing health summary across vehicles (prioritize overdue/due-soon diagnostics)
    const healthOverviewVehicles = vehicles
      .map(v => ({ vehicle: v, health: evaluateVehicleDiagnostics(v) }))
      .sort((a, b) => {
        const rank = (s) => (s === 'OVERDUE' ? 0 : s === 'DUE_SOON' ? 1 : 2);
        return rank(a.health.worstStatus) - rank(b.health.worstStatus);
      });

    return (
      <div className="dashboard-single-screen">
        <div className="dash-actions">
          <div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)' }}>Hello, {mechFirstName}</div>
            <div className="card-sub">{today}</div>
          </div>
          <div className="dash-actions-right" style={{ flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm btn-dash-action"
              onClick={() => {
                if (setSelectedBooking) {
                  setSelectedBooking({ date: todayStr, mode: 'schedule' });
                }
                setModalType('new-booking');
              }}
            >
              <Plus size={14} /> Add Schedule
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm btn-dash-action"
              onClick={() => setActiveTab('bookings')}
            >
              <CalendarDays size={14} /> Calendar
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm btn-dash-action"
              onClick={() => setActiveTab('auditing')}
            >
              <FileText size={14} /> Reports
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setActiveTab('maintenance')}
            >
              <Wrench size={14} /> Maintenance
            </button>
          </div>
        </div>

        <div className="kpi-grid">
          <Kpi
            icon={Clock}
            tone="warn"
            label="For Maintenance"
            value={forMaintOrders.length}
            note="Waiting for your confirmation"
            onClick={() => {
              if (forMaintOrders.length > 0 && setFocusedMaintenanceIds) {
                setFocusedMaintenanceIds(forMaintOrders.map(w => w.id));
              }
              setActiveTab('maintenance');
            }}
          />
          <Kpi
            icon={Wrench}
            tone="lime"
            label="Under Maintenance"
            value={underMaintOrders.length}
            note="Active repairs in progress"
            onClick={() => {
              if (underMaintOrders.length > 0 && setFocusedMaintenanceIds) {
                setFocusedMaintenanceIds(underMaintOrders.map(w => w.id));
              }
              setActiveTab('maintenance');
            }}
          />
          <Kpi
            icon={CalendarDays}
            tone="neutral"
            label="Upcoming Schedules"
            value={myUpcomingBookings.length}
            note="Scheduled on your calendar"
            onClick={() => setActiveTab('bookings')}
          />
          <Kpi
            icon={hasMyLicenseAlert ? AlertTriangle : CheckCircle2}
            tone="ok"
            alertRed={hasMyLicenseAlert}
            label={hasMyLicenseAlert ? 'My License Expiry' : 'Done & Reports'}
            value={hasMyLicenseAlert ? (myLicenseState === 'expired' ? 'EXPIRED' : 'DUE SOON') : myDoneOrders.length}
            note={
              hasMyLicenseAlert
                ? `License expires ${myDriverRecord?.licenseExpiry} · Update in My Profile`
                : `${myReportsThisMonth.length} reports filed this month`
            }
            onClick={() => setActiveTab(hasMyLicenseAlert ? 'profile' : 'auditing')}
          />
        </div>

        {/* Generalized 2x2 At-a-Glance Overview (Everything visible immediately, no tab clicks needed) */}
        <div className="dash-grid dash-grid-2x2">
          {/* Panel 1: Active Maintenance Queue (For Maintenance + Under Maintenance) */}
          <section className="card dash-panel" aria-labelledby="mech-queue-title">
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div>
                <h2 className="card-title" id="mech-queue-title">Maintenance Queue</h2>
                <div className="card-sub">
                  {forMaintOrders.length} for maintenance &bull; {underMaintOrders.length} under maintenance
                </div>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setActiveTab('maintenance')}
              >
                Open Board
              </button>
            </div>

            <div className="alert-list">
              {myActiveQueue.length === 0 ? (
                <div className="empty-state">
                  <CheckCircle2 size={26} color="var(--ok-dot)" />
                  <strong>No pending or active maintenance jobs</strong>
                </div>
              ) : (
                myActiveQueue.map(wo => {
                  const v = vehicles.find(veh => veh.code === wo.vehicleCode);
                  const isForMaint = (wo.currentStage || 'Active Repair / Servicing') === 'Queued / Inspection';
                  const items = Array.isArray(wo.checklistItems) ? wo.checklistItems : [];
                  const doneCnt = items.filter(i => i.done).length;
                  const schedLabel = wo.scheduledDate
                    ? (wo.targetCompletion && wo.targetCompletion > wo.scheduledDate
                        ? `${wo.scheduledDate} → ${wo.targetCompletion}`
                        : wo.scheduledDate)
                    : null;
                  const mKey = `mech-q-${wo.id}`;
                  const isExp = Boolean(expandedMobileAlerts[mKey]);

                  return (
                    <React.Fragment key={wo.id}>
                      {/* Desktop row (>= 769px) */}
                      <div className="alert-row dash-list-row" style={{ gap: '12px' }}>
                        <div style={{
                          width: '42px',
                          height: '30px',
                          borderRadius: '6px',
                          overflow: 'hidden',
                          flexShrink: 0,
                          background: 'var(--bg-hover)',
                          border: '1px solid var(--border-subtle)'
                        }}>
                          {v && (
                            <img
                              src={getVehicleImage(v)}
                              alt={wo.vehicleCode}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          )}
                        </div>

                        <div className="alert-main" style={{ flex: 1, minWidth: 0 }}>
                          <div className="alert-top">
                            <strong>{wo.plateNo || v?.plateNo || wo.vehicleCode}</strong>
                            <span className="muted">· {wo.vehicleCode}</span>
                            <span className={`badge ${isForMaint ? 'badge-warning' : 'badge-muted'}`}>
                              {isForMaint ? 'For Maintenance' : 'Under Maintenance'}
                            </span>
                            {!isForMaint && items.length > 0 && (
                              <span className="badge badge-muted mono">{doneCnt}/{items.length}</span>
                            )}
                          </div>
                          <div className="alert-sub">
                            {wo.type}{schedLabel ? ` · ${schedLabel}` : ''}
                          </div>
                        </div>

                        {isForMaint ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => updateWorkOrderStage(wo.id, 'Active Repair / Servicing')}
                          >
                            <Play size={12} /> Confirm &amp; Start
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              if (setFocusedMaintenanceIds) setFocusedMaintenanceIds([wo.id]);
                              setActiveTab('maintenance');
                            }}
                          >
                            Checklist
                          </button>
                        )}
                      </div>

                      {/* Mobile collapsible card (< 768px) */}
                      <div
                        className="dash-mobile-alert-card"
                        role="button"
                        tabIndex={0}
                        aria-expanded={isExp}
                        onClick={() => toggleMobileAlert(mKey)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleMobileAlert(mKey);
                          }
                        }}
                      >
                        <div className="dash-mobile-alert-head">
                          {v ? (
                            <img src={getVehicleImage(v)} alt={wo.vehicleCode} className="dash-mobile-alert-thumb" />
                          ) : (
                            <div className="dash-mobile-alert-initials"><Wrench size={16} /></div>
                          )}
                          <div className="dash-mobile-alert-main">
                            <div className="dash-mobile-alert-plate">
                              {wo.plateNo || v?.plateNo || wo.vehicleCode} &middot; {wo.vehicleCode}
                            </div>
                            <div className="driver-veh-mobile-sub">
                              <span className={`badge ${isForMaint ? 'badge-warning' : 'badge-muted'} dash-mobile-alert-badge`}>
                                {isForMaint ? 'Queued' : 'In Progress'}
                              </span>
                              <span className="dash-mobile-alert-issue">{wo.type}</span>
                            </div>
                          </div>
                          <ChevronDown size={16} className={`dash-mobile-alert-chevron${isExp ? ' rotated' : ''}`} />
                        </div>

                        {isExp && (
                          <div className="dash-mobile-alert-body">
                            <div className="dash-mobile-alert-meta">
                              <strong>{wo.type}</strong>
                              {wo.category ? <span className="muted"> &middot; {wo.category}</span> : null}
                            </div>
                            <div className="dash-mobile-alert-sub">
                              {schedLabel ? `Schedule: ${schedLabel}` : 'Unscheduled'}
                              {!isForMaint && items.length > 0 ? ` · Checklist ${doneCnt}/${items.length}` : ''}
                            </div>
                            <div className="dash-mobile-alert-actions">
                              {isForMaint ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateWorkOrderStage(wo.id, 'Active Repair / Servicing');
                                  }}
                                >
                                  <Play size={12} /> Confirm &amp; Start
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (setFocusedMaintenanceIds) setFocusedMaintenanceIds([wo.id]);
                                    setActiveTab('maintenance');
                                  }}
                                >
                                  Checklist
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </React.Fragment>
                  );
                })
              )}
            </div>
          </section>

          {/* Panel 2: Upcoming Calendar Schedules */}
          <section className="card dash-panel" aria-labelledby="mech-sched-title">
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div>
                <h2 className="card-title" id="mech-sched-title">Upcoming Schedules</h2>
                <div className="card-sub">
                  {myUpcomingBookings.length} scheduled {myUpcomingBookings.length === 1 ? 'entry' : 'entries'} on calendar
                </div>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setActiveTab('bookings')}
              >
                Open Calendar
              </button>
            </div>

            <div className="alert-list">
              {myUpcomingBookings.length === 0 ? (
                <div className="empty-state">
                  <CalendarDays size={24} color="var(--text-tertiary)" />
                  <strong>No upcoming schedules</strong>
                </div>
              ) : (
                myUpcomingBookings.slice(0, 5).map(b => {
                  const endStr = b.deadline && b.deadline > b.date ? b.deadline : null;
                  const v = vehicles.find(veh => veh.code === b.vehicleCode);
                  const mainId = v?.plateNo || b.plateNo || b.vehicleCode;
                  const subId = b.vehicleCode && b.vehicleCode !== mainId ? ` · ${b.vehicleCode}` : '';
                  const mKey = `mech-s-${b.id}`;
                  const isExp = Boolean(expandedMobileAlerts[mKey]);

                  return (
                    <React.Fragment key={b.id}>
                      {/* Desktop row (>= 769px) */}
                      <div className="alert-row dash-list-row" style={{ gap: '10px' }}>
                        <div className="alert-main" style={{ flex: 1, minWidth: 0 }}>
                          <div className="alert-top">
                            <strong>{mainId}</strong>
                            {subId && <span className="muted">{subId}</span>}
                            <span className="badge badge-muted mono">
                              {endStr ? `${b.date} → ${endStr}` : b.date}
                            </span>
                          </div>
                          <div className="alert-sub">
                            {b.title} · {b.startTime || '08:00'}–{b.endTime || '11:00'}
                          </div>
                        </div>
                      </div>

                      {/* Mobile collapsible card (< 768px) */}
                      <div
                        className="dash-mobile-alert-card"
                        role="button"
                        tabIndex={0}
                        aria-expanded={isExp}
                        onClick={() => toggleMobileAlert(mKey)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleMobileAlert(mKey);
                          }
                        }}
                      >
                        <div className="dash-mobile-alert-head">
                          {v ? (
                            <img src={getVehicleImage(v)} alt={b.vehicleCode} className="dash-mobile-alert-thumb" />
                          ) : (
                            <div className="dash-mobile-alert-initials"><CalendarDays size={16} /></div>
                          )}
                          <div className="dash-mobile-alert-main">
                            <div className="dash-mobile-alert-plate">
                              {mainId}{subId}
                            </div>
                            <div className="driver-veh-mobile-sub">
                              <span className="badge badge-muted dash-mobile-alert-badge">Scheduled</span>
                              <span className="dash-mobile-alert-issue">{b.title}</span>
                            </div>
                          </div>
                          <ChevronDown size={16} className={`dash-mobile-alert-chevron${isExp ? ' rotated' : ''}`} />
                        </div>

                        {isExp && (
                          <div className="dash-mobile-alert-body">
                            <div className="dash-mobile-alert-meta">
                              <strong>{b.title}</strong>
                            </div>
                            <div className="dash-mobile-alert-sub mono">
                              {endStr ? `${b.date} → ${endStr}` : b.date} &middot; {b.startTime || '08:00'}–{b.endTime || '11:00'}
                            </div>
                            {b.destination && (
                              <div className="dash-mobile-alert-detail">{b.destination}</div>
                            )}
                            <div className="dash-mobile-alert-actions">
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveTab('bookings');
                                }}
                              >
                                <CalendarDays size={13} /> Open Calendar
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </React.Fragment>
                  );
                })
              )}
            </div>
          </section>

          {/* Panel 3: Vehicle Health Overview */}
          <section className="card dash-panel" aria-labelledby="mech-health-title">
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div>
                <h2 className="card-title" id="mech-health-title">Vehicle Health</h2>
                <div className="card-sub">Oil, brakes, tires &amp; safety diagnostic countdowns</div>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setActiveTab('health')}
              >
                View Health
              </button>
            </div>

            <div className="alert-list">
              {healthOverviewVehicles.slice(0, 5).map(({ vehicle: v, health }) => {
                const diag = health.primaryAlertDiag || (v.diagnostics || [])[0];
                const statusBadge =
                  health.worstStatus === 'OVERDUE'
                    ? { label: 'Overdue', cls: 'badge-danger' }
                    : health.worstStatus === 'DUE_SOON'
                    ? { label: 'Due Soon', cls: 'badge-warning' }
                    : { label: 'Healthy', cls: 'badge-ok' };
                const mKey = `mech-h-${v.id}`;
                const isExp = Boolean(expandedMobileAlerts[mKey]);

                return (
                  <React.Fragment key={v.id}>
                    {/* Desktop row (>= 769px) */}
                    <div className="alert-row dash-list-row" style={{ gap: '10px' }}>
                      <div style={{
                        width: '40px',
                        height: '28px',
                        borderRadius: '6px',
                        overflow: 'hidden',
                        flexShrink: 0,
                        background: 'var(--bg-hover)',
                        border: '1px solid var(--border-subtle)'
                      }}>
                        <img
                          src={getVehicleImage(v)}
                          alt={v.code}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </div>
                      <div className="alert-main" style={{ flex: 1, minWidth: 0 }}>
                        <div className="alert-top">
                          <strong>{v.plateNo || v.code}</strong>
                          <span className="muted">· {v.code} · {(v.odometerKm || 0).toLocaleString()} km</span>
                        </div>
                        <div className="alert-sub">
                          {diag ? `${diag.type}${diag.targetDate ? ` · Due ${diag.targetDate}` : ''}` : v.makeModel}
                        </div>
                      </div>
                      <span className={`badge ${statusBadge.cls}`} style={{ flexShrink: 0 }}>
                        {statusBadge.label}
                      </span>
                    </div>

                    {/* Mobile collapsible card (< 768px) */}
                    <div
                      className="dash-mobile-alert-card"
                      role="button"
                      tabIndex={0}
                      aria-expanded={isExp}
                      onClick={() => toggleMobileAlert(mKey)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleMobileAlert(mKey);
                        }
                      }}
                    >
                      <div className="dash-mobile-alert-head">
                        <img src={getVehicleImage(v)} alt={v.code} className="dash-mobile-alert-thumb" />
                        <div className="dash-mobile-alert-main">
                          <div className="dash-mobile-alert-plate">
                            {v.plateNo || v.code} &middot; {v.code}
                          </div>
                          <div className="driver-veh-mobile-sub">
                            <span className={`badge ${statusBadge.cls} dash-mobile-alert-badge`}>
                              {statusBadge.label}
                            </span>
                            <span className="dash-mobile-alert-issue">
                              {diag ? diag.type : v.makeModel}
                            </span>
                          </div>
                        </div>
                        <ChevronDown size={16} className={`dash-mobile-alert-chevron${isExp ? ' rotated' : ''}`} />
                      </div>

                      {isExp && (
                        <div className="dash-mobile-alert-body">
                          <div className="dash-mobile-alert-meta">
                            <strong>{v.makeModel}</strong>
                          </div>
                          <div className="dash-mobile-alert-sub mono">
                            {(v.odometerKm || 0).toLocaleString()} km
                            {diag?.targetDate ? ` · Due ${diag.targetDate}` : ''}
                          </div>
                          <div className="dash-mobile-alert-actions">
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (setFocusedHealthVehicleId) setFocusedHealthVehicleId(v.id);
                                setActiveTab('health');
                              }}
                            >
                              <Activity size={13} /> View Health
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </section>

          {/* Panel 4: Done & Recent Reports (This Month) */}
          <section className="card dash-panel" aria-labelledby="mech-done-title">
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div>
                <h2 className="card-title" id="mech-done-title">Done &amp; Recent Reports</h2>
                <div className="card-sub">
                  {myDoneOrders.length} awaiting report &bull; {myReportsThisMonth.length} filed this month
                </div>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setActiveTab('auditing')}
              >
                Reports
              </button>
            </div>

            <div className="alert-list">
              {myDoneOrders.length === 0 && myReportsThisMonth.length === 0 ? (
                <div className="empty-state">
                  <CheckCircle2 size={24} color="var(--ok-dot)" />
                  <strong>No completed jobs or reports this month</strong>
                </div>
              ) : (
                <>
                  {myDoneOrders.map(wo => {
                    const v = vehicles.find(veh => veh.code === wo.vehicleCode);
                    const mKey = `mech-d-${wo.id}`;
                    const isExp = Boolean(expandedMobileAlerts[mKey]);

                    return (
                      <React.Fragment key={wo.id}>
                        {/* Desktop row (>= 769px) */}
                        <div className="alert-row dash-list-row" style={{ gap: '10px' }}>
                          <div className="alert-main" style={{ flex: 1, minWidth: 0 }}>
                            <div className="alert-top">
                              <strong>{wo.plateNo || v?.plateNo || wo.vehicleCode}</strong>
                              <span className="muted">· {wo.vehicleCode}</span>
                              <span className="badge badge-ok">Done</span>
                            </div>
                            <div className="alert-sub">
                              {wo.type} · {wo.dateCompleted || wo.dateReported}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              if (setFocusedMaintenanceIds) setFocusedMaintenanceIds([wo.id]);
                              setActiveTab('maintenance');
                            }}
                          >
                            Send Report
                          </button>
                        </div>

                        {/* Mobile collapsible card (< 768px) */}
                        <div
                          className="dash-mobile-alert-card"
                          role="button"
                          tabIndex={0}
                          aria-expanded={isExp}
                          onClick={() => toggleMobileAlert(mKey)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              toggleMobileAlert(mKey);
                            }
                          }}
                        >
                          <div className="dash-mobile-alert-head">
                            {v ? (
                              <img src={getVehicleImage(v)} alt={wo.vehicleCode} className="dash-mobile-alert-thumb" />
                            ) : (
                              <div className="dash-mobile-alert-initials"><CheckCircle2 size={16} /></div>
                            )}
                            <div className="dash-mobile-alert-main">
                              <div className="dash-mobile-alert-plate">
                                {wo.plateNo || v?.plateNo || wo.vehicleCode} &middot; {wo.vehicleCode}
                              </div>
                              <div className="driver-veh-mobile-sub">
                                <span className="badge badge-ok dash-mobile-alert-badge">Done</span>
                                <span className="dash-mobile-alert-issue">{wo.type}</span>
                              </div>
                            </div>
                            <ChevronDown size={16} className={`dash-mobile-alert-chevron${isExp ? ' rotated' : ''}`} />
                          </div>

                          {isExp && (
                            <div className="dash-mobile-alert-body">
                              <div className="dash-mobile-alert-meta"><strong>{wo.type}</strong></div>
                              <div className="dash-mobile-alert-sub mono">
                                Completed {wo.dateCompleted || wo.dateReported}
                              </div>
                              <div className="dash-mobile-alert-actions">
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (setFocusedMaintenanceIds) setFocusedMaintenanceIds([wo.id]);
                                    setActiveTab('maintenance');
                                  }}
                                >
                                  Send Report
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </React.Fragment>
                    );
                  })}
                  {myReportsThisMonth.slice(0, 3).map((r, idx) => {
                    const v = vehicles.find(veh => veh.code === r.vehicleCode);
                    const mKey = `mech-r-${r.voucherNo || idx}`;
                    const isExp = Boolean(expandedMobileAlerts[mKey]);

                    return (
                      <React.Fragment key={r.voucherNo || idx}>
                        {/* Desktop row (>= 769px) */}
                        <div className="alert-row dash-list-row" style={{ gap: '10px' }}>
                          <div className="alert-main" style={{ flex: 1, minWidth: 0 }}>
                            <div className="alert-top">
                              <strong>{r.plateNo || r.vehicleCode}</strong>
                              <span className="muted">· {r.vehicleCode}</span>
                              <span className="badge badge-muted mono">{r.voucherNo}</span>
                            </div>
                            <div className="alert-sub">
                              {r.serviceType} · {r.date}
                            </div>
                          </div>
                          <span className="badge badge-ok" style={{ flexShrink: 0 }}>Filed</span>
                        </div>

                        {/* Mobile collapsible card (< 768px) */}
                        <div
                          className="dash-mobile-alert-card"
                          role="button"
                          tabIndex={0}
                          aria-expanded={isExp}
                          onClick={() => toggleMobileAlert(mKey)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              toggleMobileAlert(mKey);
                            }
                          }}
                        >
                          <div className="dash-mobile-alert-head">
                            {v ? (
                              <img src={getVehicleImage(v)} alt={r.vehicleCode} className="dash-mobile-alert-thumb" />
                            ) : (
                              <div className="dash-mobile-alert-initials"><FileText size={16} /></div>
                            )}
                            <div className="dash-mobile-alert-main">
                              <div className="dash-mobile-alert-plate">
                                {r.plateNo || r.vehicleCode} &middot; {r.vehicleCode}
                              </div>
                              <div className="driver-veh-mobile-sub">
                                <span className="badge badge-ok dash-mobile-alert-badge">Filed</span>
                                <span className="dash-mobile-alert-issue">{r.serviceType}</span>
                              </div>
                            </div>
                            <ChevronDown size={16} className={`dash-mobile-alert-chevron${isExp ? ' rotated' : ''}`} />
                          </div>

                          {isExp && (
                            <div className="dash-mobile-alert-body">
                              <div className="dash-mobile-alert-meta">
                                <strong>{r.serviceType}</strong>
                              </div>
                              <div className="dash-mobile-alert-sub mono">
                                {r.voucherNo} &middot; {r.date}
                              </div>
                              {r.serviceSummary && (
                                <div className="dash-mobile-alert-detail">{r.serviceSummary}</div>
                              )}
                              <div className="dash-mobile-alert-actions">
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveTab('auditing');
                                  }}
                                >
                                  <FileText size={13} /> Open Reports
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </React.Fragment>
                    );
                  })}
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    );
  }

  const total = vehicles.length;
  const count = (s) => vehicles.filter(v => v.status === s).length;
  const active = count('ACTIVE');
  const inShop = count('IN-SHOP');
  const offline = count('OFFLINE');
  const pct = (n) => (total ? Math.round((n / total) * 100) : 0);

  const activeWorkOrders = workOrders.filter(w => w.status !== COMPLETED);
  const completedWorkOrders = workOrders.filter(w => w.status === COMPLETED);
  const departments = editables.departments || [];

  // Evaluate Ongoing Health diagnostics across all vehicles
  const vehicleHealthMap = {};
  vehicles.forEach(v => {
    vehicleHealthMap[v.id] = evaluateVehicleDiagnostics(v);
  });

  const overdueHealthCount = vehicles.filter(v => vehicleHealthMap[v.id]?.worstStatus === 'OVERDUE').length;
  const dueSoonHealthCount = vehicles.filter(v => vehicleHealthMap[v.id]?.worstStatus === 'DUE_SOON').length;
  const healthyCount = Math.max(0, total - overdueHealthCount - dueSoonHealthCount);
  const alertHealthVehicleIds = [
    ...vehicles.filter(v => vehicleHealthMap[v.id]?.worstStatus === 'OVERDUE').map(v => v.id),
    ...vehicles.filter(v => vehicleHealthMap[v.id]?.worstStatus === 'DUE_SOON').map(v => v.id)
  ];
  const activeWorkOrderIds = activeWorkOrders.map(w => w.id);

  // Most urgent first: offline, then in-shop, then overdue diagnostics, then due-soon / active-with-alert
  const rankVehicle = (v) => {
    if (v.status === 'OFFLINE') return 0;
    if (v.status === 'IN-SHOP') return 1;
    const h = vehicleHealthMap[v.id]?.worstStatus;
    if (h === 'OVERDUE') return 2;
    if (h === 'DUE_SOON' || v.urgentAlert) return 3;
    return 4;
  };

  const flagged = vehicles
    .filter(v => {
      const h = vehicleHealthMap[v.id]?.worstStatus;
      return v.status !== 'ACTIVE' || v.urgentAlert || h === 'OVERDUE' || h === 'DUE_SOON';
    })
    .sort((a, b) => rankVehicle(a) - rankVehicle(b));

  // Availability donut
  const R = 52;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const segments = ['ACTIVE', 'IN-SHOP', 'OFFLINE'].map(s => {
    const n = count(s);
    const len = total ? (n / total) * C : 0;
    const seg = { s, n, len, offset };
    offset += len;
    return seg;
  });

  // Document & Driver's License expiry / renewal status (Insurance, LTO Registration & Employee Driver's Licenses)
  let expiredDocsCount = 0;
  let expiringSoonDocsCount = 0;
  let expiredLicensesCount = 0;
  let expiringSoonLicensesCount = 0;
  const expiredVehicleIds = [];
  const expiringVehicleIds = [];
  const expiryAlertItems = [];

  vehicles.forEach(v => {
    const ins = getValidityState(v.insuranceExpiryDate);
    const reg = getValidityState(v.registrationExpiryDate);
    if (ins === 'expired') {
      expiredDocsCount += 1;
      expiryAlertItems.push({
        id: `EXP-VEH-INS-${v.id}`,
        kind: 'VEHICLE_DOC',
        tone: 'expired',
        badgeText: 'Insurance Expired',
        title: `${v.plateNo || v.code} · ${v.code}`,
        sub: v.makeModel,
        detail: `GSIS Fleet Insurance expired on ${v.insuranceExpiryDate}`,
        vehicle: v
      });
    } else if (ins === 'expiring') {
      expiringSoonDocsCount += 1;
      expiryAlertItems.push({
        id: `EXP-VEH-INS-${v.id}`,
        kind: 'VEHICLE_DOC',
        tone: 'expiring',
        badgeText: 'Insurance Due Soon',
        title: `${v.plateNo || v.code} · ${v.code}`,
        sub: v.makeModel,
        detail: `GSIS Fleet Insurance expires on ${v.insuranceExpiryDate}`,
        vehicle: v
      });
    }

    if (reg === 'expired') {
      expiredDocsCount += 1;
      expiryAlertItems.push({
        id: `EXP-VEH-REG-${v.id}`,
        kind: 'VEHICLE_DOC',
        tone: 'expired',
        badgeText: 'LTO Expired',
        title: `${v.plateNo || v.code} · ${v.code}`,
        sub: v.makeModel,
        detail: `LTO Registration (OR/CR) expired on ${v.registrationExpiryDate}`,
        vehicle: v
      });
    } else if (reg === 'expiring') {
      expiringSoonDocsCount += 1;
      expiryAlertItems.push({
        id: `EXP-VEH-REG-${v.id}`,
        kind: 'VEHICLE_DOC',
        tone: 'expiring',
        badgeText: 'LTO Due Soon',
        title: `${v.plateNo || v.code} · ${v.code}`,
        sub: v.makeModel,
        detail: `LTO Registration (OR/CR) expires on ${v.registrationExpiryDate}`,
        vehicle: v
      });
    }

    if (ins === 'expired' || reg === 'expired') {
      expiredVehicleIds.push(v.id);
    } else if (ins === 'expiring' || reg === 'expiring') {
      expiringVehicleIds.push(v.id);
    }
  });

  drivers.forEach(d => {
    const lic = getValidityState(d.licenseExpiry);
    if (lic === 'expired') {
      expiredLicensesCount += 1;
      expiryAlertItems.push({
        id: `EXP-DRV-LIC-${d.id}`,
        kind: 'DRIVER_LICENSE',
        tone: 'expired',
        badgeText: 'License Expired',
        title: d.name,
        sub: `${d.employeeId} · ${d.department || 'Technical / Engineering'}`,
        detail: `Driver's License (${d.licenseNo || 'LTO'}) expired on ${d.licenseExpiry}`,
        driver: d
      });
    } else if (lic === 'expiring') {
      expiringSoonLicensesCount += 1;
      expiryAlertItems.push({
        id: `EXP-DRV-LIC-${d.id}`,
        kind: 'DRIVER_LICENSE',
        tone: 'expiring',
        badgeText: 'License Due Soon',
        title: d.name,
        sub: `${d.employeeId} · ${d.department || 'Technical / Engineering'}`,
        detail: `Driver's License (${d.licenseNo || 'LTO'}) expires on ${d.licenseExpiry}`,
        driver: d
      });
    }
  });

  expiryAlertItems.sort((a, b) => (a.tone === 'expired' ? 0 : 1) - (b.tone === 'expired' ? 0 : 1));

  const unresolvedDocsCount = expiredDocsCount + expiringSoonDocsCount;
  const unresolvedLicensesCount = expiredLicensesCount + expiringSoonLicensesCount;
  const totalExpiredCount = expiredDocsCount + expiredLicensesCount;
  const totalExpiringCount = expiringSoonDocsCount + expiringSoonLicensesCount;
  const totalUnresolvedExpiryCount = unresolvedDocsCount + unresolvedLicensesCount;
  const unresolvedDocVehicleIds = [...expiredVehicleIds, ...expiringVehicleIds];

  return (
    <div className="dashboard-single-screen">
      <div className="kpi-grid">
        <Kpi
          icon={Activity}
          tone={overdueHealthCount > 0 ? 'bad' : dueSoonHealthCount > 0 ? 'warn' : 'ok'}
          label="Vehicle health alerts"
          value={overdueHealthCount + dueSoonHealthCount}
          note={`${overdueHealthCount} overdue · ${dueSoonHealthCount} due soon`}
          onClick={() => {
            if (alertHealthVehicleIds.length > 0 && setFocusedHealthVehicleId) {
              setFocusedHealthVehicleId(alertHealthVehicleIds);
            }
            setActiveTab('health');
          }}
        />
        <Kpi
          icon={Wrench}
          tone="warn"
          label="Maintenance pipeline"
          value={activeWorkOrders.length}
          note={`${inShop} in-shop · ${completedWorkOrders.length} completed`}
          onClick={() => {
            if (activeWorkOrderIds.length > 0 && setFocusedMaintenanceIds) {
              setFocusedMaintenanceIds(activeWorkOrderIds);
            }
            setActiveTab('maintenance');
          }}
        />
        <Kpi
          icon={Users}
          tone="lime"
          label="Workforce & reports"
          value={drivers.length}
          note={`${departments.length} depts · ${repairArchive.length} service reports`}
          onClick={() => {
            if (setFocusedTabPulse) {
              setFocusedTabPulse('drivers');
            }
            setActiveTab('drivers');
          }}
        />
        <Kpi
          icon={totalUnresolvedExpiryCount > 0 ? AlertTriangle : ShieldCheck}
          tone="ok"
          alertRed={totalUnresolvedExpiryCount > 0}
          label="Document & License Expiry"
          value={totalUnresolvedExpiryCount}
          note={
            totalUnresolvedExpiryCount > 0
              ? `${unresolvedDocsCount} vehicle docs · ${unresolvedLicensesCount} driver licenses (${totalExpiredCount} expired · ${totalExpiringCount} due)`
              : 'All vehicle documents & driver licenses resolved'
          }
          onClick={() => {
            setLeftTab('expiry');
          }}
        />
      </div>

      <div className="dash-grid">
        <section className="card dash-panel span-2" aria-labelledby="alerts-title">
          <div className="dash-card-head-stacked">
            <div>
              <h2 className="card-title" id="alerts-title">
                {leftTab === 'attention'
                  ? 'Needs attention & vehicle health'
                  : leftTab === 'maintenance'
                  ? 'Active maintenance pipeline'
                  : 'Document & Driver License Expiry Alerts'}
              </h2>
              <div className="card-sub">
                {leftTab === 'attention'
                  ? `${flagged.length} vehicles with health countdown alerts or shop status`
                  : leftTab === 'maintenance'
                  ? `${activeWorkOrders.length} active maintenance orders across specialists`
                  : `${unresolvedDocsCount} vehicle registration/insurance alerts · ${unresolvedLicensesCount} employee driver license alerts`}
              </div>
            </div>

            <div className="segmented" style={{ maxWidth: '100%' }}>
              <button
                type="button"
                className={leftTab === 'attention' ? 'active' : ''}
                onClick={() => setLeftTab('attention')}
                style={{ minHeight: '28px', padding: '0 0.75rem', fontSize: '0.76rem', gap: '0.25rem' }}
              >
                <span>Alerts &amp; Health</span>
                <span>({flagged.length})</span>
              </button>
              <button
                type="button"
                className={leftTab === 'maintenance' ? 'active' : ''}
                onClick={() => setLeftTab('maintenance')}
                style={{ minHeight: '28px', padding: '0 0.75rem', fontSize: '0.76rem', gap: '0.25rem' }}
              >
                <span>In Maintenance</span>
                <span>({activeWorkOrders.length})</span>
              </button>
              <button
                type="button"
                className={leftTab === 'expiry' ? 'active' : ''}
                onClick={() => setLeftTab('expiry')}
                style={{
                  minHeight: '28px',
                  padding: '0 0.75rem',
                  fontSize: '0.76rem',
                  gap: '0.3rem',
                  ...(totalUnresolvedExpiryCount > 0 ? { color: 'var(--bad-text)' } : {})
                }}
              >
                {totalUnresolvedExpiryCount > 0 && (
                  <span className="status-dot offline" aria-hidden="true" />
                )}
                <span>Doc &amp; License Expiry</span>
                <span>({totalUnresolvedExpiryCount})</span>
              </button>
            </div>
          </div>

          {leftTab === 'attention' ? (
            <div className="alert-list">
              {flagged.length === 0 && (
                <div className="empty-state">
                  <CheckCircle2 size={28} color="#16A34A" />
                  <strong>All vehicles &amp; health intervals are clear</strong>
                </div>
              )}
              {flagged.map(v => {
                const parsed = parseVehicleAlert(v);
                const branch = branches.find(b => b.id === v.branchId);
                const healthInfo = vehicleHealthMap[v.id];
                const diag = healthInfo?.primaryAlertDiag;
                const activeWo = activeWorkOrders.find(w => w.vehicleCode === v.code);

                let headline = parsed.issueText;
                let subline = `${branch?.municipality || 'Assigned Branch'} · ${(v.odometerKm || 0).toLocaleString()} km`;
                let badgeText = parsed.badgeText;
                let badgeClass = parsed.badgeType;

                if (activeWo) {
                  headline = `${activeWo.type} (${activeWo.currentStage || 'In Progress'})`;
                  subline = `${shortPerson(activeWo.assignedMechanic)} · ${branch?.municipality || 'Station'}`;
                  badgeText = activeWo.currentStage || 'In-Shop';
                  badgeClass = 'badge-warning';
                } else if (diag) {
                  const kmPart = diag.remainingKm !== null
                    ? (diag.remainingKm <= 0
                        ? `Overdue by ${Math.abs(diag.remainingKm).toLocaleString()} km`
                        : `${diag.remainingKm.toLocaleString()} km left`)
                    : null;
                  const dayPart = diag.remainingDays !== null
                    ? (diag.remainingDays < 0
                        ? `${Math.abs(diag.remainingDays)}d overdue`
                        : `${diag.remainingDays}d left`)
                    : null;
                  headline = `${diag.type || diag.label || 'Diagnostic'} — ${[kmPart, dayPart].filter(Boolean).join(' · ') || 'Check interval'}`;
                  subline = `${shortPerson(diag.assignedMechanic)} · ${(v.odometerKm || 0).toLocaleString()} km`;
                  if (diag.status === 'OVERDUE' && v.status === 'ACTIVE') {
                    badgeText = 'Health Overdue';
                    badgeClass = 'badge-danger';
                  } else if (diag.status === 'DUE_SOON' && v.status === 'ACTIVE') {
                    badgeText = 'Due Soon';
                    badgeClass = 'badge-warning';
                  }
                }

                const mobileKey = `att-${v.id}`;
                const isMobileExpanded = !!expandedMobileAlerts[mobileKey];

                return (
                  <React.Fragment key={v.id}>
                    <div
                      className="dash-list-row is-clickable"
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
                      title={`Click to inspect profile for ${v.code}`}
                    >
                      <div className="dash-row-col-vehicle">
                        <div style={{
                          width: '40px',
                          height: '28px',
                          borderRadius: '8px',
                          overflow: 'hidden',
                          flexShrink: 0,
                          background: 'var(--bg-hover)'
                        }}>
                          <img
                            src={getVehicleImage(v)}
                            alt={v.code}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        </div>

                        <span className={`alert-marker ${v.status.toLowerCase().replace('-', '')}`} />

                        <div className="vehicle-cell">
                          <div className="vehicle-cell-title" title={`${v.plateNo || v.code} · ${v.code}`}>
                            {v.plateNo || v.code} · <span className="mono" style={{ color: 'var(--text-muted)' }}>{v.code}</span>
                          </div>
                          <div className="vehicle-cell-sub" title={v.makeModel}>{v.makeModel}</div>
                        </div>
                      </div>

                      <div className="dash-row-col-issue">
                        <div className="dash-row-primary" title={headline}>
                          {headline}
                        </div>
                        <div className="dash-row-sub" title={subline}>
                          {subline}
                        </div>
                      </div>

                      <div className="dash-row-col-actions">
                        <span className={`badge ${badgeClass}`} style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                          <span className="status-dot" aria-hidden="true" />
                          {badgeText}
                        </span>

                        {activeWo ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-primary btn-go-maintenance"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveTab('maintenance');
                            }}
                            title="Open in Maintenance pipeline"
                          >
                            Maintenance
                            <ArrowRight size={13} className="btn-go-arrow" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (setFocusedHealthVehicleId) setFocusedHealthVehicleId(v.id);
                              setActiveTab('health');
                            }}
                            title={`Open Vehicle Health for ${v.code}`}
                          >
                            <Activity size={13} /> Health
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Mobile Collapsible Alert Card (< 768px only) */}
                    <div
                      className={`dash-mobile-alert-card${isMobileExpanded ? ' is-expanded' : ''}`}
                      role="button"
                      tabIndex={0}
                      aria-expanded={isMobileExpanded}
                      onClick={() => toggleMobileAlert(mobileKey)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleMobileAlert(mobileKey);
                        }
                      }}
                    >
                      <div className="dash-mobile-alert-head">
                        <img
                          src={getVehicleImage(v)}
                          alt={v.code}
                          className="dash-mobile-alert-thumb"
                        />
                        <div className="dash-mobile-alert-main">
                          <div className="dash-mobile-alert-top">
                            <span className="dash-mobile-alert-plate">{v.plateNo || v.code}</span>
                            <span className={`badge dash-mobile-alert-badge ${badgeClass}`}>
                              <span className="status-dot" aria-hidden="true" />
                              {badgeText}
                            </span>
                          </div>
                          <div className="dash-mobile-alert-issue">{headline}</div>
                        </div>
                        <ChevronDown
                          size={16}
                          className={`dash-mobile-alert-chevron${isMobileExpanded ? ' rotated' : ''}`}
                        />
                      </div>

                      {isMobileExpanded && (
                        <div className="dash-mobile-alert-body">
                          <div className="dash-mobile-alert-meta">
                            <strong>{v.makeModel}</strong> &middot; <span className="mono">{v.code}</span>
                          </div>
                          <div className="dash-mobile-alert-sub">{subline}</div>
                          <div className="dash-mobile-alert-detail">{headline}</div>
                          <div className="dash-mobile-alert-actions">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedVehicle(v);
                                setModalType('vehicle-detail');
                              }}
                            >
                              View Profile
                            </button>
                            {activeWo ? (
                              <button
                                type="button"
                                className="btn btn-sm btn-primary btn-go-maintenance"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveTab('maintenance');
                                }}
                              >
                                Maintenance <ArrowRight size={13} />
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (setFocusedHealthVehicleId) setFocusedHealthVehicleId(v.id);
                                  setActiveTab('health');
                                }}
                              >
                                <Activity size={13} /> Health
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          ) : leftTab === 'maintenance' ? (
            <div className="alert-list">
              {activeWorkOrders.length === 0 && (
                <div className="empty-state">
                  <CheckCircle2 size={28} color="#16A34A" />
                  <strong>No active maintenance jobs</strong>
                </div>
              )}
              {activeWorkOrders.map(wo => {
                const v = vehicles.find(veh => veh.code === wo.vehicleCode);
                const stage = wo.currentStage || 'Queued / Inspection';

                const mobileKey = `wo-${wo.id}`;
                const isMobileExpanded = !!expandedMobileAlerts[mobileKey];

                return (
                  <React.Fragment key={wo.id}>
                    <div className="dash-list-row">
                      <div className="dash-row-col-vehicle">
                        <div style={{
                          width: '40px',
                          height: '28px',
                          borderRadius: '8px',
                          overflow: 'hidden',
                          flexShrink: 0,
                          background: 'var(--bg-hover)'
                        }}>
                          {v && (
                            <img
                              src={getVehicleImage(v)}
                              alt={wo.vehicleCode}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          )}
                        </div>

                        <div className="vehicle-cell">
                          <div className="vehicle-cell-title" title={`${wo.plateNo || v?.plateNo || wo.vehicleCode} · ${wo.vehicleCode}`}>
                            {wo.plateNo || v?.plateNo || wo.vehicleCode} · <span className="mono" style={{ color: 'var(--text-muted)' }}>{wo.vehicleCode}</span>
                          </div>
                          <div className="vehicle-cell-sub" title={shortPerson(wo.assignedMechanic)}>{shortPerson(wo.assignedMechanic)}</div>
                        </div>
                      </div>

                      <div className="dash-row-col-issue">
                        <div className="dash-row-primary" title={wo.type}>
                          {wo.type}
                        </div>
                        <div className="dash-row-sub">
                          Reported {wo.dateReported}
                        </div>
                      </div>

                      <div className="dash-row-col-actions">
                        <span className="badge badge-warning" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                          <span className="status-dot" aria-hidden="true" />
                          {stage}
                        </span>

                        <button
                          type="button"
                          className="btn btn-sm btn-primary btn-go-maintenance"
                          onClick={() => {
                            if (setFocusedMaintenanceIds) setFocusedMaintenanceIds([wo.id]);
                            setActiveTab('maintenance');
                          }}
                        >
                          Open
                          <ArrowRight size={13} className="btn-go-arrow" />
                        </button>
                      </div>
                    </div>

                    {/* Mobile Collapsible Maintenance Card (< 768px only) */}
                    <div
                      className={`dash-mobile-alert-card${isMobileExpanded ? ' is-expanded' : ''}`}
                      role="button"
                      tabIndex={0}
                      aria-expanded={isMobileExpanded}
                      onClick={() => toggleMobileAlert(mobileKey)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleMobileAlert(mobileKey);
                        }
                      }}
                    >
                      <div className="dash-mobile-alert-head">
                        {v ? (
                          <img
                            src={getVehicleImage(v)}
                            alt={wo.vehicleCode}
                            className="dash-mobile-alert-thumb"
                          />
                        ) : (
                          <div className="dash-mobile-alert-initials">WO</div>
                        )}
                        <div className="dash-mobile-alert-main">
                          <div className="dash-mobile-alert-top">
                            <span className="dash-mobile-alert-plate">{wo.plateNo || v?.plateNo || wo.vehicleCode}</span>
                            <span className="badge dash-mobile-alert-badge badge-warning">
                              <span className="status-dot" aria-hidden="true" />
                              {stage}
                            </span>
                          </div>
                          <div className="dash-mobile-alert-issue">{wo.type}</div>
                        </div>
                        <ChevronDown
                          size={16}
                          className={`dash-mobile-alert-chevron${isMobileExpanded ? ' rotated' : ''}`}
                        />
                      </div>

                      {isMobileExpanded && (
                        <div className="dash-mobile-alert-body">
                          <div className="dash-mobile-alert-meta">
                            <strong>{v?.makeModel || wo.vehicleCode}</strong> &middot; <span className="mono">{wo.vehicleCode}</span>
                          </div>
                          <div className="dash-mobile-alert-sub">
                            {shortPerson(wo.assignedMechanic)} &middot; Reported {wo.dateReported}
                          </div>
                          <div className="dash-mobile-alert-actions">
                            {v && (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedVehicle(v);
                                  setModalType('vehicle-detail');
                                }}
                              >
                                View Profile
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-sm btn-primary btn-go-maintenance"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (setFocusedMaintenanceIds) setFocusedMaintenanceIds([wo.id]);
                                setActiveTab('maintenance');
                              }}
                            >
                              Open <ArrowRight size={13} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          ) : (
            <div className="alert-list">
              {expiryAlertItems.length === 0 ? (
                <div className="empty-state">
                  <CheckCircle2 size={28} color="#16A34A" />
                  <strong>All vehicle documents &amp; employee driver licenses are valid</strong>
                </div>
              ) : (
                expiryAlertItems.map(item => {
                  const mobileKey = `exp-${item.id}`;
                  const isMobileExpanded = !!expandedMobileAlerts[mobileKey];
                  const itemInitials = item.kind === 'DRIVER_LICENSE'
                    ? item.driver.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
                    : '';

                  return (
                  <React.Fragment key={item.id}>
                    <div className="dash-list-row">
                      <div className="dash-row-col-vehicle">
                        {item.kind === 'VEHICLE_DOC' ? (
                          <div style={{
                            width: '40px',
                            height: '28px',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            flexShrink: 0,
                            background: 'var(--bg-hover)'
                          }}>
                            <img
                              src={getVehicleImage(item.vehicle)}
                              alt={item.vehicle.code}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>
                        ) : (
                          <div style={{
                            width: '40px',
                            height: '28px',
                            borderRadius: '8px',
                            background: 'var(--bg-hover)',
                            color: 'var(--text-main)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 600,
                            fontSize: '0.72rem',
                            flexShrink: 0
                          }}>
                            {itemInitials}
                          </div>
                        )}

                        <div className="vehicle-cell">
                          <div className="vehicle-cell-title" title={item.title}>{item.title}</div>
                          <div className="vehicle-cell-sub" title={item.sub}>{item.sub}</div>
                        </div>
                      </div>

                      <div className="dash-row-col-issue">
                        <div
                          className="dash-row-primary"
                          style={{ color: item.tone === 'expired' ? 'var(--bad-text)' : 'var(--warn-text)' }}
                          title={item.detail}
                        >
                          {item.detail}
                        </div>
                        <div className="dash-row-sub">
                          {item.kind === 'VEHICLE_DOC'
                            ? 'Vehicle Registration / Insurance Document'
                            : 'Employee Driver\u2019s License Tracking'}
                        </div>
                      </div>

                      <div className="dash-row-col-actions">
                        <span
                          className={`badge ${item.tone === 'expired' ? 'badge-danger' : 'badge-warning'}`}
                          style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                        >
                          <span className="status-dot" aria-hidden="true" />
                          {item.badgeText}
                        </span>

                        {item.kind === 'VEHICLE_DOC' ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            onClick={() => {
                              setSelectedVehicle({
                                ...item.vehicle,
                                _initialTab: 'paperwork',
                                _autoEdit: true
                              });
                              setModalType('vehicle-detail');
                            }}
                          >
                            Renew Document
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            onClick={() => {
                              if (setSelectedDriver) setSelectedDriver(item.driver);
                              setModalType('driver-detail');
                            }}
                          >
                            Renew License
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Mobile Collapsible Expiry Alert Card (< 768px only) */}
                    <div
                      className={`dash-mobile-alert-card${isMobileExpanded ? ' is-expanded' : ''}`}
                      role="button"
                      tabIndex={0}
                      aria-expanded={isMobileExpanded}
                      onClick={() => toggleMobileAlert(mobileKey)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleMobileAlert(mobileKey);
                        }
                      }}
                    >
                      <div className="dash-mobile-alert-head">
                        {item.kind === 'VEHICLE_DOC' ? (
                          <img
                            src={getVehicleImage(item.vehicle)}
                            alt={item.vehicle.code}
                            className="dash-mobile-alert-thumb"
                          />
                        ) : (
                          <div className="dash-mobile-alert-initials">{itemInitials}</div>
                        )}
                        <div className="dash-mobile-alert-main">
                          <div className="dash-mobile-alert-top">
                            <span className="dash-mobile-alert-plate">
                              {item.kind === 'VEHICLE_DOC' ? (item.vehicle.plateNo || item.vehicle.code) : item.title}
                            </span>
                            <span className={`badge dash-mobile-alert-badge ${item.tone === 'expired' ? 'badge-danger' : 'badge-warning'}`}>
                              <span className="status-dot" aria-hidden="true" />
                              {item.badgeText}
                            </span>
                          </div>
                          <div className="dash-mobile-alert-issue">{item.detail}</div>
                        </div>
                        <ChevronDown
                          size={16}
                          className={`dash-mobile-alert-chevron${isMobileExpanded ? ' rotated' : ''}`}
                        />
                      </div>

                      {isMobileExpanded && (
                        <div className="dash-mobile-alert-body">
                          <div className="dash-mobile-alert-meta">
                            <strong>{item.sub}</strong>
                          </div>
                          <div
                            className="dash-mobile-alert-detail"
                            style={{ color: item.tone === 'expired' ? 'var(--bad-text)' : 'var(--warn-text)' }}
                          >
                            {item.detail}
                          </div>
                          <div className="dash-mobile-alert-actions">
                            {item.kind === 'VEHICLE_DOC' ? (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedVehicle(item.vehicle);
                                    setModalType('vehicle-detail');
                                  }}
                                >
                                  View Profile
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-primary"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedVehicle({
                                      ...item.vehicle,
                                      _initialTab: 'paperwork',
                                      _autoEdit: true
                                    });
                                    setModalType('vehicle-detail');
                                  }}
                                >
                                  Renew Document
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (setSelectedDriver) setSelectedDriver(item.driver);
                                  setModalType('driver-detail');
                                }}
                              >
                                Renew License
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </React.Fragment>
                  );
                })
              )}
            </div>
          )}
        </section>

        <section className="card dash-panel span-2" aria-labelledby="avail-title">
          <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 className="card-title" id="avail-title">Availability &amp; health</h2>
              <div className="card-sub">{vehicles.length} fleet units tracked</div>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline"
              onClick={() => setActiveTab('health')}
            >
              Health tracker
            </button>
          </div>
          <div className="availability-body">
            <div className="avail-hero-tile">
              <div className="donut-wrap">
                <svg viewBox="0 0 140 140" role="img" aria-label={`${active} active, ${inShop} in-shop, ${offline} offline`}>
                  <circle cx="70" cy="70" r={R} fill="none" stroke="var(--track-bg)" strokeWidth="16" />
                  {segments.map(seg => seg.n > 0 && (
                    <circle
                      key={seg.s}
                      cx="70" cy="70" r={R}
                      fill="none"
                      stroke={STATUS_META[seg.s].color}
                      strokeWidth="16"
                      strokeLinecap="round"
                      strokeDasharray={`${Math.max(seg.len - 4, 2)} ${C}`}
                      strokeDashoffset={-seg.offset}
                    />
                  ))}
                </svg>
                <div className="donut-center">
                  <strong>{pct(active)}%</strong>
                  <span>available</span>
                </div>
              </div>

              <div className="avail-breakdown">
                <div className="avail-seg-bar" aria-hidden="true">
                  {segments.map(seg => seg.n > 0 && (
                    <span
                      key={seg.s}
                      style={{
                        width: `${pct(seg.n)}%`,
                        background: STATUS_META[seg.s].color
                      }}
                    />
                  ))}
                </div>

                <div className="legend-list">
                  {segments.map(seg => (
                    <div key={seg.s} className="legend-row">
                      <span className="legend-swatch" style={{ background: STATUS_META[seg.s].color }} />
                      <span>{STATUS_META[seg.s].label}</span>
                      <span className="legend-count">
                        {seg.n} <span className="legend-pct">({pct(seg.n)}%)</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="avail-health-section">
              <div className="avail-health-heading">
                <span>Diagnostic health</span>
                <span className="mono">{healthyCount + dueSoonHealthCount + overdueHealthCount} units</span>
              </div>
              <div className="avail-mini-grid">
                <div className="avail-mini-tile">
                  <span className="avail-mini-label">
                    <span className="status-dot active" aria-hidden="true" />
                    Healthy
                  </span>
                  <span className="avail-mini-val">{healthyCount}</span>
                </div>
                <div className="avail-mini-tile">
                  <span className="avail-mini-label">
                    <span className="status-dot inshop" aria-hidden="true" />
                    Due soon
                  </span>
                  <span className="avail-mini-val">{dueSoonHealthCount}</span>
                </div>
                <div className="avail-mini-tile">
                  <span className="avail-mini-label">
                    <span className="status-dot offline" aria-hidden="true" />
                    Overdue
                  </span>
                  <span className="avail-mini-val" style={overdueHealthCount > 0 ? { color: 'var(--bad-text)' } : undefined}>
                    {overdueHealthCount}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
