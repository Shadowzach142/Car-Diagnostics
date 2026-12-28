import React, { useState, useMemo, useEffect } from 'react';
import { useFleet } from '../context/FleetContext';
import { useModalBackHandler } from '../hooks/useModalBackHandler';
import { getVehicleImage } from '../data/fleetData';
import { formatVehicleShort, VEHICLE_GROUPS } from '../utils/formatters';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock,
  MapPin,
  Wrench,
  Truck,
  RotateCcw,
  CheckCircle2,
  FileText,
  Printer,
  Pencil,
  Plus,
  AlertTriangle,
  GripVertical,
  ClipboardList,
  X
} from 'lucide-react';

const isExpiryEvent = (b) =>
  b?.complianceSubType === 'INSURANCE_EXPIRY' ||
  b?.complianceSubType === 'REGISTRATION_EXPIRY' ||
  b?.complianceSubType === 'LICENSE_EXPIRY';

const HOURS = [
  { val: 7, label: '07.00 am', shortLabel: '7 AM' },
  { val: 8, label: '08.00 am', shortLabel: '8 AM' },
  { val: 9, label: '09.00 am', shortLabel: '9 AM' },
  { val: 10, label: '10.00 am', shortLabel: '10 AM' },
  { val: 11, label: '11.00 am', shortLabel: '11 AM' },
  { val: 12, label: '12.00 pm', shortLabel: '12 PM' },
  { val: 13, label: '01.00 pm', shortLabel: '1 PM' },
  { val: 14, label: '02.00 pm', shortLabel: '2 PM' },
  { val: 15, label: '03.00 pm', shortLabel: '3 PM' },
  { val: 16, label: '04.00 pm', shortLabel: '4 PM' },
  { val: 17, label: '05.00 pm', shortLabel: '5 PM' }
];

// Helper to format ISO date YYYY-MM-DD
const formatDateStr = (d) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getTodayStr = () => formatDateStr(new Date());

// Default calendar to current date so today's dispatches & bookings appear immediately
const INITIAL_DATE = new Date();

export const BookingsCalendar = () => {
  const {
    vehicles,
    branches,
    drivers = [],
    bookings,
    workOrders = [],
    mechanicTickets = [],
    editables = {},
    settings,
    setSelectedVehicle,
    setSelectedDriver,
    setSelectedBooking,
    setModalType,
    updateBooking,
    updateVehicle,
    updateDriver,
    scheduleMechanicTicket,
    driverVehicles,
    activeDriver,
    setActiveTab
  } = useFleet();

  const isMechanic = settings?.currentRole === 'MECHANIC';
  const isDriver = settings?.currentRole === 'DRIVER';
  const canEditCalendar = !isDriver; // drivers get a read-only availability calendar
  const mechShort = (settings?.currentMechanic || '').split(' (')[0].trim().toLowerCase();
  const driverVehicleCodes = useMemo(
    () => new Set((driverVehicles || []).map(v => v.code)),
    [driverVehicles]
  );
  const activeDriverNameNorm = (activeDriver?.name || '').trim().toLowerCase();
  const activeDriverId = activeDriver?.id || null;
  const driverAssignedVehicleCodes = useMemo(() => {
    if (!isDriver) return new Set();
    const primary = (driverVehicles || []).filter(
      v => (v.assignedDriver || '').trim().toLowerCase() === activeDriverNameNorm
    );
    const scoped = primary.length > 0 ? primary : (driverVehicles || []);
    return new Set(scoped.map(v => v.code));
  }, [isDriver, driverVehicles, activeDriverNameNorm]);

  const [currentDate, setCurrentDate] = useState(INITIAL_DATE);
  const [selectedDateStr, setSelectedDateStr] = useState(getTodayStr);
  const [viewMode, setViewMode] = useState('month'); // 'day', '3day' (mobile only), 'week', 'month'
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(max-width: 768px)').matches
      : false
  );

  // Sync mobile viewport flag & fall back from mobile-only '3day' view when resizing to desktop (>= 769px)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 768px)');
    const handleViewportChange = (e) => {
      setIsMobileViewport(e.matches);
      if (!e.matches) {
        setViewMode(prev => (prev === '3day' ? 'week' : prev));
      }
    };
    setIsMobileViewport(mq.matches);
    if (!mq.matches && viewMode === '3day') {
      setViewMode('week');
    }
    if (mq.addEventListener) {
      mq.addEventListener('change', handleViewportChange);
      return () => mq.removeEventListener('change', handleViewportChange);
    }
    mq.addListener(handleViewportChange);
    return () => mq.removeListener(handleViewportChange);
  }, [viewMode]);
  const [expiryOnly, setExpiryOnly] = useState(false);
  const [vehicleFilter, setVehicleFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL'); // 'ALL', 'MAINTENANCE', 'DISPATCH'
  const [branchFilter, setBranchFilter] = useState('ALL');

  // Drag and Drop Rescheduling state
  const [draggedBookingId, setDraggedBookingId] = useState(null);
  const [draggedTicketId, setDraggedTicketId] = useState(null);
  const [dragOverSlot, setDragOverSlot] = useState(null);
  const [rescheduleNotice, setRescheduleNotice] = useState(null);
  const [expandedSlots, setExpandedSlots] = useState({});
  const [expandedDayEvents, setExpandedDayEvents] = useState({});
  const [ticketTab, setTicketTab] = useState('PENDING'); // 'PENDING' | 'SCHEDULED'
  const [mobileTicketsOpen, setMobileTicketsOpen] = useState(false);

  // Ticket Click-to-Schedule / Drop-to-Schedule modal state
  const [schedulingTicket, setSchedulingTicket] = useState(null);
  const [ticketScheduleDate, setTicketScheduleDate] = useState(getTodayStr);
  const [ticketStartTime, setTicketStartTime] = useState('08:00');
  const [ticketEndTime, setTicketEndTime] = useState('10:00');
  const [ticketAssignedMech, setTicketAssignedMech] = useState('');
  const [ticketScheduleNotes, setTicketScheduleNotes] = useState('');

  useModalBackHandler(mobileTicketsOpen, () => setMobileTicketsOpen(false));
  useModalBackHandler(Boolean(schedulingTicket), () => setSchedulingTicket(null));

  const openTicketScheduleModal = (ticket, presetDate = null, presetHour = null) => {
    if (!ticket || ticket.status === 'SCHEDULED' || !canEditCalendar) return;
    const defaultDate = presetDate || selectedDateStr || getTodayStr();
    const startH = presetHour !== null && presetHour !== undefined ? presetHour : 8;
    const endH = Math.min(18, startH + 2);
    const fullMechMatch = (editables.mechanics || []).find(
      m => m.toLowerCase().startsWith(String(ticket.mechanic || '').toLowerCase())
    );
    setSchedulingTicket(ticket);
    setTicketScheduleDate(defaultDate);
    setTicketStartTime(`${String(startH).padStart(2, '0')}:00`);
    setTicketEndTime(`${String(endH).padStart(2, '0')}:00`);
    setTicketAssignedMech(fullMechMatch || ticket.mechanic || (editables.mechanics || [])[0] || '');
    setTicketScheduleNotes(ticket.notes || '');
    setMobileTicketsOpen(false);
  };

  const handleConfirmScheduleTicket = (e) => {
    e.preventDefault();
    if (!schedulingTicket || !ticketScheduleDate || !scheduleMechanicTicket) return;

    const result = scheduleMechanicTicket(schedulingTicket.id, {
      date: ticketScheduleDate,
      startTime: ticketStartTime || '08:00',
      endTime: ticketEndTime || '10:00',
      assignedMechanic: ticketAssignedMech || schedulingTicket.mechanic,
      notes: ticketScheduleNotes
    });

    if (result) {
      if (expiryOnly) setExpiryOnly(false);
      const [sy, sm, sd] = String(ticketScheduleDate).split('-').map(Number);
      if (!Number.isNaN(sy) && !Number.isNaN(sm) && !Number.isNaN(sd)) {
        setCurrentDate(new Date(sy, sm - 1, sd));
      }
      setSelectedDateStr(ticketScheduleDate);
      setRescheduleNotice(
        `Scheduled ${schedulingTicket.plateNo || schedulingTicket.vehicleCode} · ${schedulingTicket.title} on ${formatShortMonthDay(ticketScheduleDate)} (${ticketStartTime}–${ticketEndTime}) — synced to Calendar & Maintenance`
      );
      setTimeout(() => {
        setRescheduleNotice(prev => (prev && prev.includes(schedulingTicket.title) ? null : prev));
      }, 5000);
    }

    setSchedulingTicket(null);
  };

  const showTicketsPanel = !isDriver;

  const mechAssignedVehicles = useMemo(() => {
    if (!isMechanic) return { ids: new Set(), codes: new Set(), plates: new Set() };
    const ids = new Set();
    const codes = new Set();
    const plates = new Set();
    const mechDriver = (drivers || []).find(
      d => (d.name || '').trim().toLowerCase() === mechShort
    );
    const addVeh = (v) => {
      if (!v) return;
      if (v.id) ids.add(v.id);
      if (v.code) codes.add(v.code);
      if (v.plateNo) plates.add(v.plateNo);
    };
    const addByRef = (vId, vCode, vPlate) => {
      const matched = (vehicles || []).find(
        v => (vId && v.id === vId) || (vCode && v.code === vCode) || (vPlate && v.plateNo === vPlate)
      );
      if (matched) {
        addVeh(matched);
      } else {
        if (vId) ids.add(vId);
        if (vCode) codes.add(vCode);
        if (vPlate) plates.add(vPlate);
      }
    };

    // 1. Vehicles explicitly assigned/authorized to this mechanic
    (vehicles || []).forEach(v => {
      const vm = (v.assignedMechanic || '').split(' (')[0].trim().toLowerCase();
      const hasAuth = mechDriver && Array.isArray(v.authorizedDriverIds) && v.authorizedDriverIds.includes(mechDriver.id);
      if (vm === mechShort || hasAuth) addVeh(v);
    });

    // 2. Work orders assigned to this mechanic
    (workOrders || []).forEach(wo => {
      if ((wo.assignedMechanic || '').split(' (')[0].trim().toLowerCase() === mechShort) {
        addByRef(wo.vehicleId, wo.vehicleCode, wo.plateNo);
      }
    });

    // 3. Bookings / schedules assigned to or created by this mechanic
    (bookings || []).forEach(b => {
      const bDriver = (b.driver || '').split(' (')[0].trim().toLowerCase();
      const bCreator = (b.createdBy || '').split(' (')[0].trim().toLowerCase();
      if (bDriver === mechShort || (b.createdByRole === 'MECHANIC' && bCreator === mechShort)) {
        if (b.vehicleId || b.vehicleCode || b.plateNo) {
          addByRef(b.vehicleId, b.vehicleCode, b.plateNo);
        }
      }
    });

    // 4. Mechanic tickets raised by or assigned to this mechanic
    (mechanicTickets || []).forEach(t => {
      const tMech = (t.mechanic || '').split(' (')[0].trim().toLowerCase();
      const tAssigned = (t.assignedMechanic || '').split(' (')[0].trim().toLowerCase();
      if (tMech === mechShort || tAssigned === mechShort) {
        addByRef(t.vehicleId, t.vehicleCode, t.plateNo);
      }
    });

    return { ids, codes, plates };
  }, [isMechanic, vehicles, drivers, workOrders, bookings, mechanicTickets, mechShort]);

  const { pendingTickets, scheduledTickets } = useMemo(() => {
    let list = Array.isArray(mechanicTickets) ? mechanicTickets : [];
    if (isMechanic) {
      list = list.filter(t => {
        const raisedBy = (t.mechanic || '').split(' (')[0].trim().toLowerCase();
        const assignedTo = (t.assignedMechanic || '').split(' (')[0].trim().toLowerCase();
        const inAssignedVeh =
          (t.vehicleId && mechAssignedVehicles.ids.has(t.vehicleId)) ||
          (t.vehicleCode && mechAssignedVehicles.codes.has(t.vehicleCode)) ||
          (t.plateNo && mechAssignedVehicles.plates.has(t.plateNo));
        return inAssignedVeh || raisedBy === mechShort || assignedTo === mechShort;
      });
    }
    const pending = list
      .filter(t => t.status !== 'SCHEDULED')
      .sort((a, b) => String(b.dateRaised || '').localeCompare(String(a.dateRaised || '')));
    const scheduled = list
      .filter(t => t.status === 'SCHEDULED')
      .sort((a, b) => String(a.scheduledDate || '').localeCompare(String(b.scheduledDate || '')));
    return { pendingTickets: pending, scheduledTickets: scheduled };
  }, [mechanicTickets, isMechanic, mechShort, mechAssignedVehicles]);

  const formatShortMonthDay = (dateStr) => {
    if (!dateStr) return '—';
    const parts = String(dateStr).split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
    return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  const toggleDayEventCard = (eventId) => {
    setExpandedDayEvents(prev => ({ ...prev, [eventId]: !prev[eventId] }));
  };

  // Compute 3-Day mobile range starting from currentDate
  const threeDays = useMemo(() => {
    const todayStr = getTodayStr();
    const shortNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const days = [];
    for (let i = 0; i < 3; i++) {
      const d = new Date(currentDate);
      d.setDate(currentDate.getDate() + i);
      const dateStr = formatDateStr(d);
      days.push({
        name: shortNames[d.getDay()],
        dayNum: d.getDate(),
        dateStr,
        dateObj: d,
        isToday: dateStr === todayStr
      });
    }
    return days;
  }, [currentDate]);

  // Compute week days (Monday - Friday or Monday - Sunday)
  const weekDays = useMemo(() => {
    const todayStr = getTodayStr();
    const curr = new Date(currentDate);
    // Find Monday of current week
    const day = curr.getDay(); // 0 is Sun, 1 is Mon
    const diff = curr.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(curr.setDate(diff));

    const days = [];
    const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      days.push({
        name: names[i],
        dayNum: d.getDate(),
        dateStr: formatDateStr(d),
        dateObj: d,
        isToday: formatDateStr(d) === todayStr
      });
    }
    return days;
  }, [currentDate]);

  // Compute Month days
  const monthGrid = useMemo(() => {
    const todayStr = getTodayStr();
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    // Start on Sunday
    const startDayIndex = firstDay.getDay(); // 0 for Sun
    const totalDays = lastDay.getDate();

    const cells = [];
    // Previous month padding
    for (let i = 0; i < startDayIndex; i++) {
      const prevDate = new Date(year, month, 1 - (startDayIndex - i));
      cells.push({
        dateStr: formatDateStr(prevDate),
        dayNum: prevDate.getDate(),
        isCurrentMonth: false,
        isToday: formatDateStr(prevDate) === todayStr
      });
    }

    // Current month days
    for (let d = 1; d <= totalDays; d++) {
      const thisDate = new Date(year, month, d);
      cells.push({
        dateStr: formatDateStr(thisDate),
        dayNum: d,
        isCurrentMonth: true,
        isToday: formatDateStr(thisDate) === todayStr
      });
    }

    // Trailing padding to fill complete weeks (multiples of 7)
    while (cells.length % 7 !== 0) {
      const nextDate = new Date(year, month + 1, cells.length - totalDays - startDayIndex + 1);
      cells.push({
        dateStr: formatDateStr(nextDate),
        dayNum: nextDate.getDate(),
        isCurrentMonth: false,
        isToday: formatDateStr(nextDate) === todayStr
      });
    }

    return cells;
  }, [currentDate]);

  // Navigation handlers
  const handlePrev = () => {
    const next = new Date(currentDate);
    if (viewMode === 'day') next.setDate(next.getDate() - 1);
    else if (viewMode === '3day') next.setDate(next.getDate() - 3);
    else if (viewMode === 'week') next.setDate(next.getDate() - 7);
    else if (viewMode === 'month') next.setMonth(next.getMonth() - 1);
    setCurrentDate(next);
  };

  const handleNext = () => {
    const next = new Date(currentDate);
    if (viewMode === 'day') next.setDate(next.getDate() + 1);
    else if (viewMode === '3day') next.setDate(next.getDate() + 3);
    else if (viewMode === 'week') next.setDate(next.getDate() + 7);
    else if (viewMode === 'month') next.setMonth(next.getMonth() + 1);
    setCurrentDate(next);
  };

  const handleToday = () => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDateStr(formatDateStr(now));
  };

  // Header Title
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const headerTitle = useMemo(() => {
    const m = monthNames[currentDate.getMonth()];
    const y = currentDate.getFullYear();
    const isToday = formatDateStr(currentDate) === getTodayStr();

    if (viewMode === 'day') {
      return `${m} ${currentDate.getDate()}, ${y}`;
    }
    return `${isToday ? 'Today, ' : ''}${m} ${y}`;
  }, [currentDate, viewMode]);

  const mobileHeaderTitle = useMemo(() => {
    const shortM = monthNames[currentDate.getMonth()].slice(0, 3);
    const y = currentDate.getFullYear();
    if (viewMode === 'day') {
      return `${shortM} ${currentDate.getDate()}, ${y}`;
    }
    return `${shortM} ${y}`;
  }, [currentDate, viewMode]);

  // Synthesize Insurance & LTO Registration milestones from each vehicle's dates
  const allCalendarEvents = useMemo(() => {
    const complianceEvents = [];

    (vehicles || []).forEach(v => {
      const branch = (branches || []).find(b => b.id === v.branchId);
      const photo = getVehicleImage(v);

      // 1. Insurance Expiration Event
      if (v.insuranceExpiryDate) {
        complianceEvents.push({
          id: `INS-EXP-${v.id}`,
          vehicleId: v.id,
          vehicleCode: v.code,
          plateNo: v.plateNo,
          driver: v.assignedDriver || 'Motorpool Custodian',
          avatar: photo,
          type: 'COMPLIANCE',
          complianceSubType: 'INSURANCE_EXPIRY',
          title: `Insurance Expiry (${v.insuranceAcquiredDate || 'Acq'} → ${v.insuranceExpiryDate})`,
          category: 'Insurance Expiration',
          date: v.insuranceExpiryDate,
          startHour: 9,
          endHour: 11,
          startTime: '09:00',
          endTime: '11:00',
          branchId: v.branchId,
          branch: branch?.municipality || 'Central HQ',
          destination: 'GSIS / Commercial Fleet Insurance Renewal',
          purpose: `Fleet Insurance Policy Term: Acquired ${v.insuranceAcquiredDate || 'N/A'} — Expires ${v.insuranceExpiryDate}.`,
          status: 'Scheduled',
          isComplianceRecord: true
        });
      }

      // 2. Insurance Acquired Event
      if (v.insuranceAcquiredDate) {
        complianceEvents.push({
          id: `INS-ACQ-${v.id}`,
          vehicleId: v.id,
          vehicleCode: v.code,
          plateNo: v.plateNo,
          driver: v.assignedDriver || 'Motorpool Custodian',
          avatar: photo,
          type: 'COMPLIANCE',
          complianceSubType: 'INSURANCE_ACQUIRED',
          title: `Insurance Acquired (${v.insuranceAcquiredDate} → ${v.insuranceExpiryDate || 'Exp'})`,
          category: 'Insurance Acquired',
          date: v.insuranceAcquiredDate,
          startHour: 9,
          endHour: 10,
          startTime: '09:00',
          endTime: '10:00',
          branchId: v.branchId,
          branch: branch?.municipality || 'Central HQ',
          destination: 'GSIS / Commercial Fleet Insurance Policy',
          purpose: `Fleet Insurance Policy Effective Date: ${v.insuranceAcquiredDate} — Valid until ${v.insuranceExpiryDate || 'N/A'}.`,
          status: 'Completed',
          isComplianceRecord: true
        });
      }

      // 3. LTO Registration Expiration Event
      if (v.registrationExpiryDate) {
        complianceEvents.push({
          id: `REG-EXP-${v.id}`,
          vehicleId: v.id,
          vehicleCode: v.code,
          plateNo: v.plateNo,
          driver: v.assignedDriver || 'Motorpool Custodian',
          avatar: photo,
          type: 'COMPLIANCE',
          complianceSubType: 'REGISTRATION_EXPIRY',
          title: `LTO Registration Expiry (${v.registrationAcquiredDate || 'Reg'} → ${v.registrationExpiryDate})`,
          category: 'LTO Registration Expiration',
          date: v.registrationExpiryDate,
          startHour: 14,
          endHour: 16,
          startTime: '14:00',
          endTime: '16:00',
          branchId: v.branchId,
          branch: branch?.municipality || 'Central HQ',
          destination: 'LTO District Office (OR/CR Renewal)',
          purpose: `LTO OR/CR (${v.orCrNo || 'OR/CR'}) Term: Registered ${v.registrationAcquiredDate || 'N/A'} — Expires ${v.registrationExpiryDate}.`,
          status: 'Scheduled',
          isComplianceRecord: true
        });
      }

      // 4. LTO Registration Acquired Event
      if (v.registrationAcquiredDate) {
        complianceEvents.push({
          id: `REG-ACQ-${v.id}`,
          vehicleId: v.id,
          vehicleCode: v.code,
          plateNo: v.plateNo,
          driver: v.assignedDriver || 'Motorpool Custodian',
          avatar: photo,
          type: 'COMPLIANCE',
          complianceSubType: 'REGISTRATION_ACQUIRED',
          title: `LTO Registered (${v.registrationAcquiredDate} → ${v.registrationExpiryDate || 'Exp'})`,
          category: 'LTO Registration Acquired',
          date: v.registrationAcquiredDate,
          startHour: 14,
          endHour: 15,
          startTime: '14:00',
          endTime: '15:00',
          branchId: v.branchId,
          branch: branch?.municipality || 'Central HQ',
          destination: 'LTO District Office',
          purpose: `LTO OR/CR (${v.orCrNo || 'OR/CR'}) Date Registered: ${v.registrationAcquiredDate} — Valid until ${v.registrationExpiryDate || 'N/A'}.`,
          status: 'Completed',
          isComplianceRecord: true
        });
      }
    });

    // 5. Employee Driver's License Expiration Events
    (drivers || []).forEach(d => {
      if (!d.licenseExpiry) return;
      const branch = (branches || []).find(b => b.id === d.branchId);
      complianceEvents.push({
        id: `LIC-EXP-${d.id}`,
        driverId: d.id,
        vehicleId: '',
        vehicleCode: d.name,
        driver: d.name,
        avatar: '',
        type: 'COMPLIANCE',
        complianceSubType: 'LICENSE_EXPIRY',
        title: `Driver's License Expiry (${d.licenseNo || 'LTO'})`,
        category: "Driver's License Expiry",
        date: d.licenseExpiry,
        startHour: 10,
        endHour: 11,
        startTime: '10:00',
        endTime: '11:00',
        branchId: d.branchId,
        branch: branch?.municipality || 'Central HQ',
        destination: 'LTO Licensing Center',
        purpose: `${d.name} (${d.employeeId}) Driver's License ${d.licenseNo || ''} expires on ${d.licenseExpiry}.`,
        status: 'Scheduled',
        isComplianceRecord: true
      });
    });

    // 6. Synthesize any Scheduled Mechanic Tickets not already mirrored in bookings[]
    const existingBookingIds = new Set((bookings || []).map(b => b.id));
    const existingTicketIds = new Set((bookings || []).map(b => b.sourceTicketId).filter(Boolean));
    const parseHour = (timeStr, fallback) => {
      const [h, m] = String(timeStr || '').split(':').map(Number);
      if (Number.isNaN(h)) return fallback;
      return Number((h + (Number.isNaN(m) ? 0 : m / 60)).toFixed(2));
    };

    const scheduledTicketEvents = (mechanicTickets || [])
      .filter(
        t =>
          t.status === 'SCHEDULED' &&
          t.scheduledDate &&
          !existingBookingIds.has(t.bookingId) &&
          !existingTicketIds.has(t.id)
      )
      .map(t => {
        const v = (vehicles || []).find(item => item.id === t.vehicleId || item.code === t.vehicleCode);
        const branch = (branches || []).find(b => b.id === (t.branchId || v?.branchId));
        const sTime = t.scheduledStartTime || '08:00';
        const eTime = t.scheduledEndTime || '10:00';
        const sHour = parseHour(sTime, 8);
        const parsedEnd = parseHour(eTime, sHour + 2);
        const eHour = parsedEnd > sHour ? parsedEnd : Math.min(23, sHour + 2);

        return {
          id: t.bookingId || `BK-TKT-${t.id}`,
          vehicleId: v?.id || t.vehicleId || 'VEH-001',
          vehicleCode: v?.code || t.vehicleCode,
          plateNo: v?.plateNo || t.plateNo || t.vehicleCode,
          driver: t.assignedMechanic || t.mechanic || 'Motorpool Mechanic',
          avatar: v ? getVehicleImage(v) : '',
          type: 'MAINTENANCE',
          title: t.title,
          category: 'Mechanic Ticket',
          date: t.scheduledDate,
          deadline: t.scheduledDate,
          startHour: sHour,
          endHour: eHour,
          startTime: sTime,
          endTime: eTime,
          branchId: branch?.id || v?.branchId || t.branchId || 'BR-KID',
          branch: branch?.municipality || t.branch || 'Station Motorpool',
          destination: 'COTELCO Motorpool & Diagnostic Bay',
          purpose: `${t.notes ? `${t.notes} · ` : ''}From Mechanic Ticket ${t.id}`,
          status: 'Scheduled',
          sourceTicketId: t.id,
          workOrderId: t.workOrderId || null
        };
      });

    return [...(bookings || []), ...scheduledTicketEvents, ...complianceEvents];
  }, [bookings, mechanicTickets, vehicles, drivers, branches]);

  // Filtered Bookings & Compliance Events
  const filteredBookings = useMemo(() => {
    return allCalendarEvents.filter(b => {
      if (b.id && b.id.endsWith('-DUE')) {
        const parentId = b.id.replace(/-DUE$/, '');
        if (allCalendarEvents.some(p => p.id === parentId)) return false;
      }
      if (expiryOnly && !isExpiryEvent(b)) {
        return false;
      }
      if (isDriver) {
        const normEventDriver = (b.driver || '').split(' (')[0].trim().toLowerCase();
        const matchesMeByDriver =
          (activeDriverId && b.driverId === activeDriverId) ||
          (Boolean(activeDriverNameNorm) && normEventDriver === activeDriverNameNorm);

        // 1. Driver's License Expiry — ONLY the logged-in driver's own license
        if (b.complianceSubType === 'LICENSE_EXPIRY') {
          if (!matchesMeByDriver) return false;
        }
        // 2. Internal calendar notes — hide for drivers
        else if (b.type === 'NOTE' || !b.vehicleCode) {
          return false;
        }
        // 3. Vehicle compliance / expiry (Insurance & LTO) — ONLY vehicles assigned to this driver
        else if (b.isComplianceRecord) {
          if (!driverAssignedVehicleCodes.has(b.vehicleCode)) return false;
        }
        // 4. Maintenance — ONLY on this driver's assigned vehicle (or explicitly assigned to this driver)
        else if (b.type === 'MAINTENANCE') {
          const isMyAssignedVehicle = driverAssignedVehicleCodes.has(b.vehicleCode);
          if (!matchesMeByDriver && !isMyAssignedVehicle) return false;
          const assignedToOtherDriver = (drivers || []).some(
            d => d.id !== activeDriverId && (d.name || '').trim().toLowerCase() === normEventDriver
          );
          if (assignedToOtherDriver) return false;
        }
        // 5. Dispatches / patrols / other schedules — ONLY events assigned to the logged-in driver
        else {
          if (!matchesMeByDriver) return false;
        }
      }
      if (isMechanic) {
        const normEventDriver = (b.driver || '').split(' (')[0].trim().toLowerCase();
        const createdByMech =
          b.createdByRole === 'MECHANIC' &&
          (b.createdBy || '').split(' (')[0].trim().toLowerCase() === mechShort;
        const inAssignedVeh =
          (b.vehicleId && mechAssignedVehicles.ids.has(b.vehicleId)) ||
          (b.vehicleCode && mechAssignedVehicles.codes.has(b.vehicleCode)) ||
          (b.plateNo && mechAssignedVehicles.plates.has(b.plateNo));

        // 1. Personal Driver's License Expiry — ONLY the logged-in mechanic's own license
        if (b.complianceSubType === 'LICENSE_EXPIRY') {
          if (normEventDriver !== mechShort) return false;
        }
        // 2. Vehicle Compliance / Expiry (Insurance & LTO) — ONLY vehicles in assignedVehicleSet
        else if (b.isComplianceRecord) {
          if (!inAssignedVeh) return false;
        }
        // 3. Calendar notes without a vehicle — ONLY notes created by this mechanic
        else if (b.type === 'NOTE' || !b.vehicleCode) {
          if (!createdByMech) return false;
        }
        // 4. Maintenance schedules — ONLY vehicles in assignedVehicleSet (or created by / assigned to this mechanic)
        else if (b.type === 'MAINTENANCE') {
          if (!inAssignedVeh && !createdByMech && normEventDriver !== mechShort) return false;
        }
        // 5. Dispatches / patrols — hide unrelated vehicles; on assigned vehicles keep only mechanic-created/assigned items
        else {
          if (!inAssignedVeh || (!createdByMech && normEventDriver !== mechShort)) return false;
        }
      }
      if (vehicleFilter !== 'ALL' && b.vehicleCode !== vehicleFilter && b.vehicleId !== vehicleFilter) {
        return false;
      }
      if (typeFilter !== 'ALL' && b.type !== typeFilter) {
        return false;
      }
      if (branchFilter !== 'ALL' && b.branchId !== branchFilter) {
        return false;
      }
      return true;
    });
  }, [allCalendarEvents, expiryOnly, vehicleFilter, typeFilter, branchFilter, isMechanic, mechShort, mechAssignedVehicles, isDriver, driverAssignedVehicleCodes, activeDriverId, activeDriverNameNorm, drivers]);

  // Click on a booking or compliance record
  const handleBookingClick = (booking) => {
    if (isDriver) {
      if (booking.isComplianceRecord) {
        if (booking.complianceSubType === 'LICENSE_EXPIRY') {
          setActiveTab('profile');
          return;
        }
        const targetVeh = (driverVehicles || []).find(v => v.id === booking.vehicleId || v.code === booking.vehicleCode);
        if (targetVeh) {
          setSelectedVehicle(targetVeh);
          setModalType('vehicle-detail');
          return;
        }
        setActiveTab('profiling');
        return;
      }
      setSelectedBooking(booking);
      setModalType('booking-detail');
      return;
    }
    if (isMechanic && booking.isComplianceRecord && booking.complianceSubType === 'LICENSE_EXPIRY') {
      setActiveTab('profile');
      return;
    }
    if (booking.isComplianceRecord) {
      if (booking.complianceSubType === 'LICENSE_EXPIRY' && booking.driverId) {
        const targetDriver = (drivers || []).find(d => d.id === booking.driverId);
        if (targetDriver && setSelectedDriver) {
          setSelectedDriver(targetDriver);
          setModalType('driver-detail');
          return;
        }
      }
      const targetVeh = vehicles.find(v => v.id === booking.vehicleId || v.code === booking.vehicleCode);
      if (targetVeh) {
        setSelectedVehicle(targetVeh);
        setModalType('vehicle-detail');
        return;
      }
    }
    setSelectedBooking(booking);
    setModalType('booking-detail');
  };

  const shiftDateStr = (dateStr, deltaDays) => {
    if (!dateStr || !deltaDays) return dateStr;
    const parts = String(dateStr).split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
    const d = new Date(parts[0], parts[1] - 1, parts[2] + deltaDays);
    return formatDateStr(d);
  };

  const getBookingDisplayId = (b) => {
    if (!b) return '';
    const v = (vehicles || []).find(item => item.code === b.vehicleCode || item.id === b.vehicleId);
    return v?.plateNo || b.plateNo || b.vehicleCode;
  };

  // Drag and Drop drop handler to reschedule bookings OR schedule dropped Mechanic Tickets
  const handleDropSlot = (targetDateStr, targetHourVal = null, fallbackId = null, options = {}) => {
    const { preserveDateRange = false } = options;
    setDragOverSlot(null);
    if (!canEditCalendar) {
      setDraggedBookingId(null);
      setDraggedTicketId(null);
      return;
    }

    // 1. Check if a Pending Mechanic Ticket was dropped onto this calendar date/slot
    const droppedTicketId =
      draggedTicketId ||
      (typeof fallbackId === 'string' && fallbackId.startsWith('TICKET:') ? fallbackId.slice(7) : null);

    if (droppedTicketId) {
      const droppedTicket = (mechanicTickets || []).find(t => t.id === droppedTicketId && t.status !== 'SCHEDULED');
      setDraggedTicketId(null);
      setDraggedBookingId(null);
      if (droppedTicket) {
        openTicketScheduleModal(droppedTicket, targetDateStr, targetHourVal);
      }
      return;
    }

    const activeId = draggedBookingId || fallbackId;
    if (!activeId) return;

    const b = allCalendarEvents.find(item => item.id === activeId);
    if (!b) {
      setDraggedBookingId(null);
      return;
    }

    if (b.isComplianceRecord) {
      if (isMechanic || b.date === targetDateStr) {
        setDraggedBookingId(null);
        return;
      }
      if (b.complianceSubType === 'INSURANCE_EXPIRY') {
        updateVehicle(b.vehicleId, { insuranceExpiryDate: targetDateStr });
      } else if (b.complianceSubType === 'INSURANCE_ACQUIRED') {
        updateVehicle(b.vehicleId, { insuranceAcquiredDate: targetDateStr });
      } else if (b.complianceSubType === 'REGISTRATION_EXPIRY') {
        updateVehicle(b.vehicleId, { registrationExpiryDate: targetDateStr });
      } else if (b.complianceSubType === 'REGISTRATION_ACQUIRED') {
        updateVehicle(b.vehicleId, { registrationAcquiredDate: targetDateStr });
      } else if (b.complianceSubType === 'LICENSE_EXPIRY' && b.driverId) {
        updateDriver(b.driverId, { licenseExpiry: targetDateStr });
      }
      setSelectedDateStr(targetDateStr);
      setRescheduleNotice(`Updated ${getBookingDisplayId(b)} (${b.category}) date to ${targetDateStr}`);
      setTimeout(() => setRescheduleNotice(null), 4500);
      setDraggedBookingId(null);
      return;
    }

    const effectiveDate = preserveDateRange ? b.date : targetDateStr;

    // Preserve multi-day duration when shifting dates
    let nextDeadline = b.deadline || b.date;
    if (!preserveDateRange && b.date && targetDateStr && b.date !== targetDateStr) {
      const [oy, om, od] = String(b.date).split('-').map(Number);
      const [ny, nm, nd] = String(targetDateStr).split('-').map(Number);
      if (!isNaN(oy) && !isNaN(ny)) {
        const oldLocal = new Date(oy, (om || 1) - 1, od || 1);
        const newLocal = new Date(ny, (nm || 1) - 1, nd || 1);
        const deltaDays = Math.round((newLocal - oldLocal) / 86400000);
        if (b.deadline && b.deadline > b.date) {
          nextDeadline = shiftDateStr(b.deadline, deltaDays);
        } else {
          nextDeadline = targetDateStr;
        }
      }
    }

    const updates = {
      date: effectiveDate,
      deadline: nextDeadline
    };

    if (targetHourVal !== null && targetHourVal !== undefined) {
      const duration = (b.endHour && b.startHour && b.endHour > b.startHour)
        ? (b.endHour - b.startHour)
        : 1.5;
      const newStartHour = targetHourVal;
      const newEndHour = Number((targetHourVal + duration).toFixed(2));
      updates.startHour = newStartHour;
      updates.endHour = newEndHour;
      updates.startTime = `${String(targetHourVal).padStart(2, '0')}:00`;
      updates.endTime = `${String(Math.min(23, Math.ceil(newEndHour))).padStart(2, '0')}:00`;
    } else if (b.date === targetDateStr) {
      setDraggedBookingId(null);
      return;
    }

    updateBooking(b.id, updates);
    setSelectedDateStr(targetDateStr);

    const rangeLabel = nextDeadline && nextDeadline > effectiveDate
      ? `${effectiveDate} → ${nextDeadline}`
      : effectiveDate;
    const hourLabel = targetHourVal !== null && targetHourVal !== undefined
      ? ` at ${HOURS.find(h => h.val === targetHourVal)?.label || `${targetHourVal}:00`}`
      : '';
    setRescheduleNotice(`Rescheduled ${getBookingDisplayId(b)} (${b.title}) to ${rangeLabel}${hourLabel}`);
    setTimeout(() => {
      setRescheduleNotice(null);
    }, 4500);

    setDraggedBookingId(null);
  };

  const monthAgendaData = useMemo(() => {
    if (viewMode !== 'month') return null;
    const monthPrefix = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
    const [selY, selM, selD] = selectedDateStr.split('-').map(Number);
    const selectedDateObj = new Date(selY, (selM || 1) - 1, selD || 1);
    const selectedDateFullLabel = selectedDateObj.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
    const selectedDateShortLabel = selectedDateObj.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });

    const selectedDayEvents = filteredBookings.filter(b => {
      const endStr = b.deadline || b.date;
      return selectedDateStr >= b.date && selectedDateStr <= endStr;
    });

    const monthScheduledEvents = filteredBookings
      .filter(b => {
        const endStr = b.deadline || b.date;
        return b.date.startsWith(monthPrefix) || endStr.startsWith(monthPrefix) || (b.date <= `${monthPrefix}-01` && endStr >= `${monthPrefix}-28`);
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    const currentMonthShortUpper = currentDate.toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric'
    }).toUpperCase();

    return {
      selectedDateFullLabel,
      selectedDateShortLabel,
      selectedDayEvents,
      monthScheduledEvents,
      currentMonthShortUpper
    };
  }, [viewMode, currentDate, selectedDateStr, filteredBookings]);

  const renderMechanicTicketsBody = () => {
    const activeList = ticketTab === 'PENDING' ? pendingTickets : scheduledTickets;

    return (
      <>
        <div className="tickets-segmented" role="tablist" aria-label="Mechanic tickets status">
          <button
            type="button"
            role="tab"
            aria-selected={ticketTab === 'PENDING'}
            className={ticketTab === 'PENDING' ? 'active' : ''}
            onClick={() => setTicketTab('PENDING')}
          >
            <span>Pending</span>
            <span className="tickets-tab-count">{pendingTickets.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={ticketTab === 'SCHEDULED'}
            className={ticketTab === 'SCHEDULED' ? 'active' : ''}
            onClick={() => setTicketTab('SCHEDULED')}
          >
            <span>Scheduled</span>
            <span className="tickets-tab-count">{scheduledTickets.length}</span>
          </button>
        </div>

        <div className="tickets-list-scroll">
          {activeList.length === 0 ? (
            <div className="tickets-empty">
              <CheckCircle2 size={20} color="var(--ok-dot)" />
              <strong>
                {ticketTab === 'PENDING' ? 'No pending mechanic tickets' : 'No scheduled tickets yet'}
              </strong>
              <span>
                {ticketTab === 'PENDING'
                  ? 'All reported maintenance concerns have been scheduled.'
                  : 'Scheduled mechanic concerns will appear here.'}
              </span>
            </div>
          ) : (
            activeList.map(ticket => {
              const isPending = ticket.status !== 'SCHEDULED';
              const priorityTone =
                ticket.priority === 'HIGH'
                  ? 'var(--bad-dot)'
                  : ticket.priority === 'MEDIUM'
                  ? 'var(--warn-dot)'
                  : 'var(--ok-dot)';

              return (
                <div
                  key={ticket.id}
                  role="button"
                  tabIndex={0}
                  draggable={isPending && canEditCalendar}
                  onDragStart={isPending && canEditCalendar ? (e) => {
                    e.stopPropagation();
                    setDraggedTicketId(ticket.id);
                    e.dataTransfer.setData('application/x-mechanic-ticket', ticket.id);
                    e.dataTransfer.setData('text/plain', `TICKET:${ticket.id}`);
                    e.dataTransfer.effectAllowed = 'move';
                  } : undefined}
                  onDragEnd={() => {
                    setDraggedTicketId(null);
                    setDragOverSlot(null);
                  }}
                  onClick={() => {
                    if (isPending) {
                      openTicketScheduleModal(ticket);
                    } else if (ticket.scheduledDate) {
                      const [sy, sm, sd] = String(ticket.scheduledDate).split('-').map(Number);
                      if (!Number.isNaN(sy) && !Number.isNaN(sm) && !Number.isNaN(sd)) {
                        setCurrentDate(new Date(sy, sm - 1, sd));
                        setSelectedDateStr(ticket.scheduledDate);
                      }
                      setMobileTicketsOpen(false);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (isPending) {
                        openTicketScheduleModal(ticket);
                      } else if (ticket.scheduledDate) {
                        const [sy, sm, sd] = String(ticket.scheduledDate).split('-').map(Number);
                        if (!Number.isNaN(sy) && !Number.isNaN(sm) && !Number.isNaN(sd)) {
                          setCurrentDate(new Date(sy, sm - 1, sd));
                          setSelectedDateStr(ticket.scheduledDate);
                        }
                        setMobileTicketsOpen(false);
                      }
                    }
                  }}
                  className={`ticket-item-card${isPending ? ' is-pending' : ' is-scheduled'}${draggedTicketId === ticket.id ? ' is-dragging' : ''}`}
                  title={
                    isPending
                      ? `Click or drag to calendar to schedule · ${ticket.plateNo || ticket.vehicleCode}: ${ticket.title}`
                      : `Scheduled on ${ticket.scheduledDate} · Click to jump to date`
                  }
                >
                  <div className="ticket-item-top">
                    <div className="ticket-item-veh">
                      <span
                        className="ticket-priority-dot"
                        style={{ background: priorityTone }}
                        aria-hidden="true"
                      />
                      <span className="ticket-item-plate">{ticket.plateNo || ticket.vehicleCode}</span>
                      {ticket.vehicleCode && ticket.vehicleCode !== ticket.plateNo && (
                        <span className="ticket-item-code mono">&middot; {ticket.vehicleCode}</span>
                      )}
                    </div>

                    {isPending ? (
                      <span className="ticket-drag-handle" aria-hidden="true" title="Drag to schedule">
                        <GripVertical size={14} />
                      </span>
                    ) : (
                      <span className="ticket-sched-badge">
                        <span className="status-dot" aria-hidden="true" />
                        Scheduled
                      </span>
                    )}
                  </div>

                  <div className="ticket-item-title">{ticket.title}</div>

                  {!isPending && ticket.scheduledDate && (
                    <div className="ticket-sched-slot">
                      <CalendarDays size={12} />
                      <span>
                        {formatShortMonthDay(ticket.scheduledDate)}
                        {ticket.scheduledStartTime ? ` · ${ticket.scheduledStartTime}` : ''}
                        {ticket.scheduledEndTime ? `–${ticket.scheduledEndTime}` : ''}
                      </span>
                    </div>
                  )}

                  <div className="ticket-item-meta">
                    <span className="ticket-item-mech">{ticket.mechanic}</span>
                    <span className="ticket-item-date">{formatShortMonthDay(ticket.dateRaised)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </>
    );
  };

  return (
    <div className="page">
      {/* Page Body */}
      <div className="page-body">
        <div className={`calendar-month-agenda-layout ${viewMode === 'month' ? 'is-month-view' : ''} ${showTicketsPanel ? 'has-right-sidebar' : ''}`}>
        {/* Primary Calendar Column (Calendar Grid + Bottom Agenda in Month View) */}
        <div className="calendar-primary-col">
        {/* Main Calendar Card */}
        <div
          className="card calendar-container-card"
          style={{
            borderRadius: '14px',
            border: '1px solid var(--border-light)',
            boxShadow: 'var(--shadow-sm)',
            overflow: 'hidden'
          }}
        >
        {/* Calendar Card Header */}
        <div className="calendar-card-header">
          <div className="calendar-header-left">
            <div className="calendar-icon-circle">
              <CalendarDays size={18} strokeWidth={2.4} color="var(--text-main)" />
            </div>
            <h2 className="calendar-title-text">
              {isMobileViewport ? mobileHeaderTitle : headerTitle}
            </h2>

            <div className="calendar-nav-buttons">
              <button
                type="button"
                className="cal-nav-btn"
                onClick={handlePrev}
                title="Previous"
                aria-label="Previous date"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                className="cal-today-btn"
                onClick={handleToday}
              >
                Today
              </button>
              <button
                type="button"
                className="cal-nav-btn"
                onClick={handleNext}
                title="Next"
                aria-label="Next date"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>

          <div className="calendar-header-right" style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <div className="cal-row2-strip">
              {!isMobileViewport && (
                <div className="cal-legend-filter-strip">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'nowrap', fontSize: '0.72rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 500 }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#3B82F6' }} />
                      Trips
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 500 }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#F59E0B' }} />
                      Maintenance
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 500 }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#EF4444' }} />
                      Expiry Dates
                    </span>
                  </div>

                  {!isMechanic && (
                    <button
                      type="button"
                      className="btn btn-sm no-print"
                      onClick={() => setExpiryOnly(prev => !prev)}
                      aria-pressed={expiryOnly}
                      title="Show only vehicle registration, insurance, and driver license expiry dates"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        fontSize: '0.78rem',
                        fontWeight: 500,
                        borderRadius: '999px',
                        padding: '0 0.85rem',
                        cursor: 'pointer',
                        background: expiryOnly ? '#B91C1C' : 'var(--bad-bg)',
                        color: expiryOnly ? '#FFFFFF' : 'var(--bad-text)',
                        border: 'none'
                      }}
                    >
                      <AlertTriangle size={13} />
                      <span>{expiryOnly ? 'Expiry Dates Only (On)' : 'Expiry Dates Only'}</span>
                    </button>
                  )}
                </div>
              )}

              <div className="segmented cal-view-segmented" role="group" aria-label="Calendar view switcher">
                <button
                  type="button"
                  className={viewMode === 'day' ? 'active' : ''}
                  onClick={() => setViewMode('day')}
                >
                  Day
                </button>
                {isMobileViewport && (
                  <button
                    type="button"
                    className={`cal-mobile-only-btn${viewMode === '3day' ? ' active' : ''}`}
                    onClick={() => setViewMode('3day')}
                  >
                    3-Day
                  </button>
                )}
                <button
                  type="button"
                  className={viewMode === 'week' ? 'active' : ''}
                  onClick={() => setViewMode('week')}
                >
                  Week
                </button>
                <button
                  type="button"
                  className={viewMode === 'month' ? 'active' : ''}
                  onClick={() => setViewMode('month')}
                >
                  Month
                </button>
              </div>

              {isMobileViewport && showTicketsPanel && (
                <button
                  type="button"
                  className="cal-tickets-mobile-btn no-print"
                  onClick={() => setMobileTicketsOpen(true)}
                  aria-label={`Open Mechanic Tickets (${pendingTickets.length} pending)`}
                >
                  <ClipboardList size={12} />
                  <span>Tickets</span>
                  <span className="tickets-btn-count">{pendingTickets.length}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              className="btn btn-primary btn-sm cal-add-btn no-print"
              style={canEditCalendar ? undefined : { display: 'none' }}
              onClick={() => {
                setSelectedBooking({
                  date: selectedDateStr,
                  mode: 'schedule'
                });
                if (canEditCalendar) setModalType('new-booking');
              }}
            >
              <Plus size={14} />
              <span>{isMobileViewport ? 'Schedule' : 'Add Schedule'}</span>
            </button>
          </div>
        </div>

        {/* Reschedule Notification Banner */}
        {rescheduleNotice && (
          <div className="calendar-banner-notice">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 size={16} color="#16A34A" />
              {rescheduleNotice}
            </span>
            <button
              type="button"
              onClick={() => setRescheduleNotice(null)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ok-text)', fontWeight: 700 }}
              aria-label="Dismiss notice"
            >
              ✕
            </button>
          </div>
        )}

        {/* 3-DAY VIEW (Mobile Google Calendar 3-Day Layout) */}
        {viewMode === '3day' && (
          <div className="calendar-scroll-wrap">
            <div className="timetable-grid timetable-grid-3day">
              <div className="timetable-corner" />
              {threeDays.map(day => (
                <div
                  key={day.dateStr}
                  className={`timetable-col-header ${day.isToday ? 'is-today' : ''}`}
                >
                  <span className="col-day-name">{day.name}</span>
                  <span className="col-day-num">{day.dayNum}</span>
                </div>
              ))}

              {HOURS.map(hour => (
                <React.Fragment key={`3d-${hour.val}`}>
                  <div className="timetable-time-cell">
                    <span className="timetable-time-label">
                      <span className="time-label-full">{hour.label}</span>
                      <span className="time-label-short">{hour.shortLabel}</span>
                    </span>
                  </div>

                  {threeDays.map(day => {
                    const slotBookings = filteredBookings.filter(b => {
                      const endStr = b.deadline || b.date;
                      if (day.dateStr < b.date || day.dateStr > endStr) return false;
                      const sHour = b.startHour !== undefined ? b.startHour : (parseInt(b.startTime) || 8);
                      return sHour >= hour.val && sHour < hour.val + 1;
                    });

                    return (
                      <div
                        key={`3d-${day.dateStr}-${hour.val}`}
                        className="timetable-grid-slot timetable-slot-3day"
                        onClick={() => {
                          setSelectedBooking({
                            date: day.dateStr,
                            startTime: `${String(hour.val).padStart(2, '0')}:00`,
                            endTime: `${String(Math.min(18, hour.val + 2)).padStart(2, '0')}:00`
                          });
                          if (canEditCalendar) setModalType('new-booking');
                        }}
                      >
                        {slotBookings.map(b => {
                          const v = vehicles.find(item => item.code === b.vehicleCode || item.id === b.vehicleId);
                          const photo = b.avatar || getVehicleImage(v);
                          const isMaint = b.type === 'MAINTENANCE';
                          const isExpiry = isExpiryEvent(b) || b.type === 'COMPLIANCE';
                          const toneClass = isExpiry
                            ? 'gcal-tone-expiry'
                            : isMaint
                            ? 'gcal-tone-maint'
                            : 'gcal-tone-trip';

                          return (
                            <div
                              key={b.id}
                              role="button"
                              tabIndex={0}
                              className={`gcal-3day-block ${toneClass}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleBookingClick(b);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleBookingClick(b);
                                }
                              }}
                            >
                              <div className="gcal-3day-head">
                                {photo && (
                                  <img
                                    src={photo}
                                    alt={b.vehicleCode || b.title}
                                    className="gcal-3day-thumb"
                                  />
                                )}
                                <span className="gcal-3day-plate">
                                  {v?.plateNo || b.plateNo || b.vehicleCode || 'Note'}
                                </span>
                              </div>
                              <div className="gcal-3day-title">{b.title}</div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}

        {/* WEEK VIEW (Timetable grid with Drag and Drop) */}
        {viewMode === 'week' && (
          <div className="calendar-scroll-wrap">
            <div className="timetable-grid">
              {/* Header row: time spacer + week days */}
              <div className="timetable-corner" />
              {weekDays.map(day => (
                <div
                  key={day.dateStr}
                  className={`timetable-col-header ${day.isToday ? 'is-today' : ''} ${dragOverSlot === `week-head-${day.dateStr}` ? (draggedTicketId ? 'ticket-drop-target' : 'slot-drag-target') : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverSlot !== `week-head-${day.dateStr}`) {
                      setDragOverSlot(`week-head-${day.dateStr}`);
                    }
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget) && dragOverSlot === `week-head-${day.dateStr}`) {
                      setDragOverSlot(null);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const fallbackId = e.dataTransfer.getData('text/plain');
                    handleDropSlot(day.dateStr, null, fallbackId);
                  }}
                >
                  <span className="col-day-name">{day.name}</span>
                  <span className="col-day-num">{day.dayNum}</span>
                </div>
              ))}

              {/* Multi-day spanning bars (Start Date -> Deadline) */}
              {(() => {
                const weekStart = weekDays[0]?.dateStr;
                const weekEnd = weekDays[6]?.dateStr;
                if (!weekStart || !weekEnd) return null;

                const spanning = filteredBookings.filter(b => {
                  const endStr = b.deadline || b.date;
                  return endStr > b.date && b.date <= weekEnd && endStr >= weekStart;
                });

                if (spanning.length === 0) return null;

                return spanning.map((b, sIdx) => {
                  const endStr = b.deadline || b.date;
                  const clampedStart = b.date < weekStart ? weekStart : b.date;
                  const clampedEnd = endStr > weekEnd ? weekEnd : endStr;
                  const startIdx = Math.max(0, weekDays.findIndex(d => d.dateStr === clampedStart));
                  const endIdx = Math.max(startIdx, weekDays.findIndex(d => d.dateStr === clampedEnd));
                  const spanCols = endIdx - startIdx + 1;
                  const continuesLeft = b.date < weekStart;
                  const continuesRight = endStr > weekEnd;

                  const v = vehicles.find(item => item.code === b.vehicleCode || item.id === b.vehicleId);
                  const photo = b.avatar || getVehicleImage(v);
                  const isMaint = b.type === 'MAINTENANCE';

                  const totalDays = Math.max(
                    1,
                    Math.round((new Date(endStr) - new Date(b.date)) / 86400000) + 1
                  );

                  return (
                    <React.Fragment key={`span-${b.id}`}>
                      <div
                        className="week-span-gutter"
                        style={{
                          gridColumn: '1',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '0.25rem 0.35rem',
                          fontSize: '0.64rem',
                          fontWeight: 700,
                          color: 'var(--text-tertiary)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                          borderBottom: sIdx === spanning.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                          borderRight: '1px solid var(--border-subtle)',
                          background: 'var(--bg-surface-subtle)'
                        }}
                      >
                        {sIdx === 0 ? 'Span' : ''}
                      </div>

                      <div
                        className="week-span-track"
                        style={{
                          gridColumn: '2 / span 7',
                          display: 'grid',
                          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                          padding: '0.24rem 0.25rem',
                          borderBottom: sIdx === spanning.length - 1 ? '1px solid var(--border-subtle)' : '1px dashed var(--border-light)',
                          background: 'var(--bg-surface-subtle)'
                        }}
                      >
                        <div
                          className="week-span-pill"
                          role="button"
                          tabIndex={0}
                          draggable={canEditCalendar && !(isMechanic && b.isComplianceRecord)}
                          onDragStart={(e) => {
                            e.stopPropagation();
                            e.dataTransfer.setData('text/plain', b.id);
                            e.dataTransfer.effectAllowed = 'move';
                            setDraggedBookingId(b.id);
                          }}
                          onDragEnd={() => {
                            setDraggedBookingId(null);
                            setDragOverSlot(null);
                          }}
                          onClick={() => handleBookingClick(b)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleBookingClick(b);
                            }
                          }}
                          title={`Drag to reschedule · ${getBookingDisplayId(b)} · ${b.title} (${b.date} → Due ${endStr})`}
                          style={{
                            gridColumn: `${startIdx + 1} / span ${spanCols}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.5rem',
                            padding: '0.35rem 0.65rem',
                            borderRadius: `${continuesLeft ? '0' : '8px'} ${continuesRight ? '0' : '8px'} ${continuesRight ? '0' : '8px'} ${continuesLeft ? '0' : '8px'}`,
                            border: `1px solid ${isMaint ? 'var(--warn-dot)' : 'var(--info-text)'}`,
                            borderLeftWidth: continuesLeft ? '0' : '4px',
                            background: isMaint ? 'var(--warn-bg)' : 'var(--info-bg)',
                            color: isMaint ? 'var(--warn-text)' : 'var(--info-text)',
                            cursor: canEditCalendar && !(isMechanic && b.isComplianceRecord) ? 'grab' : 'pointer',
                            opacity: draggedBookingId === b.id ? 0.55 : 1,
                            textAlign: 'left',
                            minWidth: 0
                          }}
                        >
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', minWidth: 0, flex: 1 }}>
                            {photo && (
                              <img
                                className="week-span-thumb"
                                src={photo}
                                alt={b.vehicleCode}
                                style={{ width: '20px', height: '20px', borderRadius: '4px', objectFit: 'cover', flexShrink: 0 }}
                              />
                            )}
                            <span style={{ fontWeight: 800, fontSize: '0.76rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {continuesLeft ? '← ' : ''}{v?.plateNo || b.plateNo || b.vehicleCode} · {b.title}
                            </span>
                            <span className="week-span-meta-desktop" style={{ fontSize: '0.72rem', fontWeight: 600, opacity: 0.85, whiteSpace: 'nowrap' }}>
                              ({(b.driver || '').split(' (')[0]})
                            </span>
                          </span>
                          <span
                            className="mono week-span-meta-desktop"
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              padding: '1px 6px',
                              borderRadius: '999px',
                              background: 'rgba(255,255,255,0.7)',
                              flexShrink: 0,
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {b.date} &rarr; {endStr} ({totalDays}d){continuesRight ? ' →' : ''}
                          </span>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                });
              })()}

              {/* Time rows */}
              {HOURS.map(hour => (
                <React.Fragment key={hour.val}>
                  <div className="timetable-time-cell">
                    <span className="timetable-time-label">
                      <span className="time-label-full">{hour.label}</span>
                      <span className="time-label-short">{hour.shortLabel}</span>
                    </span>
                  </div>

                  {weekDays.map(day => {
                    // Find bookings for this day that start in or encompass this hour
                    const slotBookings = filteredBookings.filter(b => {
                      if (b.date !== day.dateStr) return false;
                      const sHour = b.startHour !== undefined ? b.startHour : (parseInt(b.startTime) || 8);
                      return sHour >= hour.val && sHour < hour.val + 1;
                    });

                    const isSlotTarget = dragOverSlot === `${day.dateStr}-${hour.val}`;

                    return (
                      <div
                        key={`${day.dateStr}-${hour.val}`}
                        className={`timetable-grid-slot ${isSlotTarget ? (draggedTicketId ? 'ticket-drop-target' : 'slot-drag-target') : ''}`}
                        onClick={() => {
                          setSelectedBooking({
                            date: day.dateStr,
                            startTime: `${String(hour.val).padStart(2, '0')}:00`,
                            endTime: `${String(Math.min(18, hour.val + 2)).padStart(2, '0')}:00`
                          });
                          if (canEditCalendar) setModalType('new-booking');
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverSlot !== `${day.dateStr}-${hour.val}`) {
                            setDragOverSlot(`${day.dateStr}-${hour.val}`);
                          }
                        }}
                        onDragLeave={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget) && dragOverSlot === `${day.dateStr}-${hour.val}`) {
                            setDragOverSlot(null);
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const fallbackId = e.dataTransfer.getData('text/plain');
                          handleDropSlot(day.dateStr, hour.val, fallbackId);
                        }}
                        title={`Click to add schedule on ${day.dateStr} at ${hour.label}`}
                      >
                        {(() => {
                          const slotKey = `${day.dateStr}-${hour.val}`;
                          const isExpanded = !!expandedSlots[slotKey];
                          const visibleBookings = isExpanded ? slotBookings : slotBookings.slice(0, 2);
                          const hiddenCount = slotBookings.length - visibleBookings.length;

                          return (
                            <>
                              {visibleBookings.map(b => {
                                const v = vehicles.find(item => item.code === b.vehicleCode || item.id === b.vehicleId);
                                const photo = b.avatar || getVehicleImage(v);
                                const isMaint = b.type === 'MAINTENANCE';
                                const isCompliance = b.type === 'COMPLIANCE';
                                const isReg = b.complianceSubType?.includes('REGISTRATION');

                                const complianceStyle = isCompliance
                                  ? {
                                      background: 'var(--bg-surface-subtle)',
                                      borderColor: 'var(--border-medium)'
                                    }
                                  : undefined;

                                return (
                                  <div
                                    key={b.id}
                                    draggable={canEditCalendar && !(isMechanic && b.isComplianceRecord)}
                                    onDragStart={(e) => {
                                      e.stopPropagation();
                                      e.dataTransfer.setData('text/plain', b.id);
                                      e.dataTransfer.effectAllowed = 'move';
                                      setDraggedBookingId(b.id);
                                    }}
                                    onDragEnd={() => {
                                      setDraggedBookingId(null);
                                      setDragOverSlot(null);
                                    }}
                                    className={`booking-pill-card ${isCompliance || isExpiryEvent(b) ? 'booking-pill-expiry' : isMaint ? 'booking-pill-maint' : 'booking-pill-dispatch'} ${draggedBookingId === b.id ? 'is-dragging' : ''}`}
                                    style={complianceStyle}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleBookingClick(b);
                                    }}
                                    title={`Drag to update date · Click to inspect: ${b.title} (${b.startTime} - ${b.endTime})`}
                                  >
                                    <img
                                      src={photo}
                                      alt={b.driver || b.vehicleCode}
                                      className="booking-card-avatar"
                                    />
                                    <div className="booking-card-info">
                                      <div className="booking-card-title">
                                        <span>{v?.plateNo || b.plateNo || b.vehicleCode}</span>
                                        <span className="booking-title-desktop-extra">
                                          {' '}{isCompliance ? `• ${isReg ? 'LTO Reg' : 'Insurance'}` : `• ${b.driver}`}{b.vehicleCode && b.vehicleCode !== (v?.plateNo || b.plateNo) ? ` · ${b.vehicleCode}` : ''}
                                        </span>
                                      </div>
                                      <div className="booking-card-subtitle">{b.title}</div>
                                    </div>
                                    {canEditCalendar && (
                                      <button
                                        type="button"
                                        className="booking-card-quick-edit"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (b.isComplianceRecord && v) {
                                            setSelectedVehicle(v);
                                            setModalType('vehicle-detail');
                                          } else {
                                            setSelectedBooking(b);
                                            setModalType('edit-booking');
                                          }
                                        }}
                                        title={b.isComplianceRecord ? 'Edit insurance/registration dates in Vehicle Profile' : 'Edit schedule details'}
                                      >
                                        <Pencil size={11} />
                                      </button>
                                    )}
                                  </div>
                                );
                              })}

                              {slotBookings.length > 2 && (
                                <button
                                  type="button"
                                  className="timetable-more-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedSlots(prev => ({ ...prev, [slotKey]: !prev[slotKey] }));
                                  }}
                                >
                                  {isExpanded ? 'Show fewer' : `+${hiddenCount} more in this hour`}
                                </button>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}

        {/* MONTH VIEW (Grid inside Calendar Card) */}
        {viewMode === 'month' && (
          <div className="calendar-scroll-wrap">
            <div className="month-grid">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(h => (
                    <div key={h} className="month-grid-header">{h}</div>
                  ))}

                  {Array.from({ length: Math.ceil(monthGrid.length / 7) }, (_, wIdx) => {
                    const weekCells = monthGrid.slice(wIdx * 7, wIdx * 7 + 7);

                    return (
                      <div
                        key={`week-${wIdx}`}
                        style={{
                          gridColumn: '1 / -1',
                          position: 'relative',
                          display: 'grid',
                          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))'
                        }}
                      >
                        {weekCells.map((cell, idx) => {
                          const cellBookings = filteredBookings.filter(b => {
                            const endStr = b.deadline || b.date;
                            return cell.dateStr >= b.date && cell.dateStr <= endStr;
                          });
                          const isSelected = cell.dateStr === selectedDateStr;

                          const isDropTarget = dragOverSlot === `month-${cell.dateStr}`;
                          const hasExpiryOnDay = cellBookings.some(isExpiryEvent);

                          return (
                            <div
                              key={`${cell.dateStr}-${idx}`}
                              className={`month-cell ${!cell.isCurrentMonth ? 'outside' : ''} ${cell.isToday ? 'today' : ''} ${isDropTarget ? (draggedTicketId ? 'ticket-drop-target' : 'slot-drag-target') : ''}`}
                              style={{
                                minWidth: 0,
                                overflow: 'hidden',
                                ...(isDropTarget
                                  ? (draggedTicketId
                                      ? undefined
                                      : {
                                          boxShadow: 'inset 0 0 0 1.5px var(--ok-dot)',
                                          background: 'var(--ok-bg)'
                                        })
                                  : isSelected
                                  ? {
                                      boxShadow: hasExpiryOnDay ? 'inset 0 0 0 1.5px var(--bad-dot)' : 'inset 0 0 0 1.5px var(--cta-bg)',
                                      background: hasExpiryOnDay ? 'var(--bad-bg)' : 'var(--bg-hover)'
                                    }
                                  : hasExpiryOnDay
                                  ? {
                                      background: 'var(--bad-bg)'
                                    }
                                  : {})
                              }}
                              onClick={() => setSelectedDateStr(cell.dateStr)}
                              onDragOver={(e) => {
                                e.preventDefault();
                                e.dataTransfer.dropEffect = 'move';
                                if (dragOverSlot !== `month-${cell.dateStr}`) {
                                  setDragOverSlot(`month-${cell.dateStr}`);
                                }
                              }}
                              onDragLeave={(e) => {
                                if (!e.currentTarget.contains(e.relatedTarget) && dragOverSlot === `month-${cell.dateStr}`) {
                                  setDragOverSlot(null);
                                }
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                const fallbackId = e.dataTransfer.getData('text/plain');
                                handleDropSlot(cell.dateStr, null, fallbackId);
                              }}
                            >
                              <div className="month-cell-head" style={{ gap: '4px' }}>
                                <span
                                  className={`month-day-num ${cell.isToday ? 'today-badge' : ''}`}
                                  style={{
                                    flexShrink: 0,
                                    fontVariantNumeric: 'tabular-nums',
                                    ...(cell.isToday
                                      ? { background: '#10B981', color: '#FFFFFF' }
                                      : hasExpiryOnDay
                                      ? { background: 'var(--bad-bg)', color: 'var(--bad-text)', borderRadius: '50%', width: '24px', height: '24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 }
                                      : isSelected
                                      ? { background: 'var(--cta-bg)', color: 'var(--cta-text)', borderRadius: '50%', width: '24px', height: '24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }
                                      : {})
                                  }}
                                >
                                  {cell.dayNum}
                                </span>
                                {cell.isToday ? (
                                  <span className="month-day-tag" style={{ fontSize: '0.6rem', fontWeight: 600, color: 'var(--ok-text)', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                                    TODAY
                                  </span>
                                ) : hasExpiryOnDay ? (
                                  <span className="month-day-tag" style={{ fontSize: '0.58rem', fontWeight: 600, color: 'var(--bad-text)', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                                    EXPIRY
                                  </span>
                                ) : null}
                              </div>

                              <div
                                className="month-events-list"
                                style={{ minWidth: 0, overflow: 'hidden' }}
                              >
                                {cellBookings.slice(0, 3).map(b => {
                                  const endStr = b.deadline || b.date;
                                  const isMultiDay = endStr > b.date;
                                  const isDueDay = isMultiDay && cell.dateStr === endStr;
                                  const isCompliance = b.type === 'COMPLIANCE';
                                  const isExpiry = isExpiryEvent(b);
                                  const isReg = b.complianceSubType?.includes('REGISTRATION');
                                  const isCompleted = b.status === 'Completed' || b.status === 'Completed / Released';

                                  return (
                                    <div
                                      key={`${b.id}-${cell.dateStr}`}
                                      draggable={canEditCalendar && !(isMechanic && b.isComplianceRecord)}
                                      onDragStart={(e) => {
                                        e.stopPropagation();
                                        e.dataTransfer.setData('text/plain', b.id);
                                        e.dataTransfer.effectAllowed = 'move';
                                        setDraggedBookingId(b.id);
                                      }}
                                      onDragEnd={() => {
                                        setDraggedBookingId(null);
                                        setDragOverSlot(null);
                                      }}
                                      className={`month-event-chip ${b.type === 'MAINTENANCE' ? 'chip-maint' : 'chip-dispatch'} ${draggedBookingId === b.id ? 'is-dragging' : ''}`}
                                      style={{
                                        cursor: canEditCalendar ? 'grab' : 'pointer',
                                        maxWidth: '100%',
                                        minWidth: 0,
                                        ...(isExpiry
                                          ? {
                                              background: 'var(--bad-bg)',
                                              color: 'var(--bad-text)',
                                              border: 'none',
                                              fontWeight: 500
                                            }
                                          : isCompleted
                                          ? {
                                              background: 'var(--ok-bg)',
                                              color: 'var(--ok-text)',
                                              border: 'none',
                                              textDecoration: 'line-through'
                                            }
                                          : isCompliance
                                          ? {
                                              background: 'var(--bg-hover)',
                                              color: 'var(--text-main)',
                                              border: 'none'
                                            }
                                          : {})
                                      }}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedDateStr(cell.dateStr);
                                        handleBookingClick(b);
                                      }}
                                      title={
                                        isMultiDay
                                          ? `${getBookingDisplayId(b)} · ${b.title} (${b.date} → Due ${endStr})`
                                          : `${getBookingDisplayId(b)} · ${b.title}`
                                      }
                                    >
                                      <span
                                        className="chip-dot"
                                        style={
                                          isExpiry
                                            ? { background: '#EF4444' }
                                            : isCompleted
                                            ? { background: '#10B981' }
                                            : isCompliance
                                            ? { background: isReg ? '#7C3AED' : '#2563EB' }
                                            : undefined
                                        }
                                      />
                                      <span className="chip-text" style={{ flex: 1, minWidth: 0 }}>
                                        {(() => {
                                          const displayId = getBookingDisplayId(b);
                                          return displayId && displayId !== 'NOTE' ? `${displayId}: ` : '';
                                        })()}{b.title}
                                      </span>
                                      {isMultiDay && (
                                        <span className="chip-due-tag" style={{ fontSize: '0.62rem', fontWeight: 700, opacity: 0.85, flexShrink: 0, marginLeft: '2px' }}>
                                          {isDueDay ? `Due ${endStr.slice(5)}` : `→${endStr.slice(5)}`}
                                        </span>
                                      )}
                                    </div>
                                  );
                                })}
                                {cellBookings.length > 3 && (
                                  <div className="month-more-chip">+{cellBookings.length - 3} more</div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
        )}

        {/* DAY VIEW */}
        {viewMode === 'day' && (
          <div className="calendar-scroll-wrap is-day-view">
            <div className="day-timeline-view">
              <div className="day-view-summary">
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                    {currentDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                  </h3>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {filteredBookings.filter(b => b.date === formatDateStr(currentDate)).length} events automatically synced for this day
                  </p>
                </div>
                <span className="stat-chip" style={{ background: 'var(--ok-bg)', color: 'var(--ok-text)', border: '1px solid #86EFAC' }}>
                  <CheckCircle2 size={13} color="#16A34A" /> Automated Day Feed
                </span>
              </div>

              <div className="day-slots-list">
                {HOURS.map(hour => {
                  const dateStr = formatDateStr(currentDate);
                  const hourBookings = filteredBookings.filter(b => {
                    const endStr = b.deadline || b.date;
                    if (dateStr < b.date || dateStr > endStr) return false;
                    const sHour = b.startHour !== undefined ? b.startHour : (parseInt(b.startTime) || 8);
                    return sHour >= hour.val && sHour < hour.val + 1;
                  });

                  const isSlotTarget = dragOverSlot === `day-${hour.val}`;

                  return (
                    <div
                      key={hour.val}
                      className={`day-hour-row ${isSlotTarget ? (draggedTicketId ? 'ticket-drop-target' : 'slot-drag-target') : ''}`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOverSlot !== `day-${hour.val}`) {
                          setDragOverSlot(`day-${hour.val}`);
                        }
                      }}
                      onDragLeave={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget) && dragOverSlot === `day-${hour.val}`) {
                          setDragOverSlot(null);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const fallbackId = e.dataTransfer.getData('text/plain');
                        handleDropSlot(dateStr, hour.val, fallbackId, { preserveDateRange: true });
                      }}
                    >
                      <div className="day-hour-label">
                        <span className="time-label-full">{hour.label}</span>
                        <span className="time-label-short">{hour.shortLabel}</span>
                      </div>
                      <div className="day-hour-content">
                        {hourBookings.length === 0 ? (
                          <div
                            className="day-empty-slot"
                            onClick={() => {
                              setSelectedBooking({
                                date: dateStr,
                                startTime: `${String(hour.val).padStart(2, '0')}:00`,
                                endTime: `${String(Math.min(18, hour.val + 2)).padStart(2, '0')}:00`
                              });
                              if (canEditCalendar) setModalType('new-booking');
                            }}
                            title={`Click to add schedule at ${hour.label}`}
                          >
                            <span style={{ color: 'var(--text-light)', fontSize: '0.78rem' }}>— No dispatches or maintenance (click to schedule)</span>
                          </div>
                        ) : (
                          hourBookings.map(b => {
                            const v = vehicles.find(item => item.code === b.vehicleCode || item.id === b.vehicleId);
                            const photo = b.avatar || getVehicleImage(v);
                            const isMaint = b.type === 'MAINTENANCE';
                            const isCompliance = b.type === 'COMPLIANCE';
                            const isReg = b.complianceSubType?.includes('REGISTRATION');
                            const isExpanded = !!expandedDayEvents[b.id];
                            const typePillLabel = isMaint
                              ? 'Maintenance'
                              : isCompliance
                              ? (isReg ? 'LTO Reg' : 'Insurance')
                              : 'Dispatch';
                            const typePillCls = isMaint
                              ? 'badge-warning'
                              : isCompliance
                              ? 'badge-danger'
                              : 'badge-success';

                            return (
                              <React.Fragment key={b.id}>
                                {/* Desktop Day Event Card (untouched on >= 769px) */}
                                <div
                                  draggable={canEditCalendar && !(isMechanic && b.isComplianceRecord)}
                                  onDragStart={(e) => {
                                    e.stopPropagation();
                                    e.dataTransfer.setData('text/plain', b.id);
                                    e.dataTransfer.effectAllowed = 'move';
                                    setDraggedBookingId(b.id);
                                  }}
                                  onDragEnd={() => {
                                    setDraggedBookingId(null);
                                    setDragOverSlot(null);
                                  }}
                                  className={`day-event-card day-event-card-desktop ${isMaint ? 'day-card-maint' : 'day-card-dispatch'} ${draggedBookingId === b.id ? 'is-dragging' : ''}`}
                                  onClick={() => handleBookingClick(b)}
                                  title="Drag to reschedule hour · Click to inspect details"
                                  style={{
                                    cursor: 'grab',
                                    ...(isCompliance ? {
                                      background: 'var(--bg-surface-subtle)',
                                      border: '1px solid var(--border-medium)'
                                    } : {})
                                  }}
                                >
                                  <img src={photo} alt={b.vehicleCode} className="day-card-photo" />
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem', flexWrap: 'wrap' }}>
                                      <span style={{ fontWeight: 800, fontSize: '0.92rem' }}>{v?.plateNo || b.plateNo || b.vehicleCode}</span>
                                      {b.vehicleCode && b.vehicleCode !== (v?.plateNo || b.plateNo) && (
                                        <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>· {b.vehicleCode}</span>
                                      )}
                                      <span
                                        className={`badge ${isMaint ? 'badge-warning' : isCompliance ? 'badge-neutral' : 'badge-success'}`}
                                      >
                                        {isMaint ? 'Maintenance' : isCompliance ? (isReg ? 'LTO Registration' : 'Insurance Validity') : 'Dispatch'}
                                      </span>
                                      <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                          <Clock size={12} /> {b.startTime} - {b.endTime}
                                        </span>
                                        {canEditCalendar && (
                                          <button
                                            type="button"
                                            className="btn btn-sm btn-outline"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              if (b.isComplianceRecord && v) {
                                                setSelectedVehicle(v);
                                                setModalType('vehicle-detail');
                                              } else {
                                                setSelectedBooking(b);
                                                setModalType('edit-booking');
                                              }
                                            }}
                                            style={{ padding: '0.15rem 0.5rem', fontSize: '0.74rem' }}
                                            title={b.isComplianceRecord ? 'Edit dates in Vehicle Profile' : 'Edit schedule details'}
                                          >
                                            <Pencil size={11} /> Edit
                                          </button>
                                        )}
                                      </span>
                                    </div>
                                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-main)' }}>{b.title}</div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                                      Driver: <strong>{b.driver}</strong> · Facility/Branch: <strong>{b.branch}</strong>
                                    </div>
                                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                                      {b.purpose}
                                    </p>
                                  </div>
                                </div>

                                {/* Mobile Collapsible Day Event Card (< 768px only, collapsed by default) */}
                                <div
                                  role="button"
                                  tabIndex={0}
                                  aria-expanded={isExpanded}
                                  className={`day-event-card-mobile ${isMaint ? 'gcal-tone-maint' : isCompliance ? 'gcal-tone-expiry' : 'gcal-tone-trip'}${isExpanded ? ' is-expanded' : ''}`}
                                  onClick={() => toggleDayEventCard(b.id)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      toggleDayEventCard(b.id);
                                    }
                                  }}
                                >
                                  <div className="day-mobile-row">
                                    <img
                                      src={photo}
                                      alt={b.vehicleCode || b.title}
                                      className="day-mobile-thumb"
                                    />
                                    <div className="day-mobile-main">
                                      <div className="day-mobile-line1">
                                        <span className="day-mobile-plate">
                                          {v?.plateNo || b.plateNo || b.vehicleCode}
                                        </span>
                                        <span className={`badge day-mobile-pill ${typePillCls}`}>
                                          {typePillLabel}
                                        </span>
                                      </div>
                                      <div className="day-mobile-line2">
                                        <span className="day-mobile-title">{b.title}</span>
                                        <span className="day-mobile-time">
                                          {b.startTime || '08:00'}–{b.endTime || '11:00'}
                                        </span>
                                      </div>
                                    </div>
                                    <ChevronDown
                                      size={16}
                                      className={`day-mobile-chevron${isExpanded ? ' rotated' : ''}`}
                                    />
                                  </div>

                                  {isExpanded && (
                                    <div className="day-mobile-expanded">
                                      <div className="day-mobile-meta">
                                        <span>Driver: <strong>{b.driver}</strong></span>
                                        <span>Facility/Branch: <strong>{b.branch}</strong></span>
                                      </div>
                                      {b.purpose && (
                                        <p className="day-mobile-notes">{b.purpose}</p>
                                      )}
                                      <div className="day-mobile-actions">
                                        <button
                                          type="button"
                                          className="btn btn-sm btn-outline"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleBookingClick(b);
                                          }}
                                        >
                                          Details
                                        </button>
                                        {canEditCalendar && (
                                          <button
                                            type="button"
                                            className="btn btn-sm btn-primary"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              if (b.isComplianceRecord && v) {
                                                setSelectedVehicle(v);
                                                setModalType('vehicle-detail');
                                              } else {
                                                setSelectedBooking(b);
                                                setModalType('edit-booking');
                                              }
                                            }}
                                          >
                                            <Pencil size={11} /> Edit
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
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Mobile-only low-profile Legend & Expiry Filter Strip below the Calendar Grid (< 768px) */}
        {isMobileViewport && (
          <div
            className="cal-mobile-footer-legend no-print"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              padding: '0.625rem 0.75rem',
              marginTop: '0.25rem',
              borderTop: '1px solid var(--divider-inner)',
              background: 'var(--bg-surface)'
            }}
          >
            <div
              className="cal-mobile-legend-dots"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                fontSize: '11px',
                color: 'var(--text-muted)',
                minWidth: 0
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 500, whiteSpace: 'nowrap' }}>
                <span className="cal-legend-dot" style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#3B82F6', display: 'inline-block', flexShrink: 0 }} />
                Trips
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 500, whiteSpace: 'nowrap' }}>
                <span className="cal-legend-dot" style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#F59E0B', display: 'inline-block', flexShrink: 0 }} />
                Maint.
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 500, whiteSpace: 'nowrap' }}>
                <span className="cal-legend-dot" style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#EF4444', display: 'inline-block', flexShrink: 0 }} />
                Expiry
              </span>
            </div>

            {!isMechanic && (
              <button
                type="button"
                className={`cal-mobile-expiry-pill${expiryOnly ? ' is-on' : ''}`}
                onClick={() => setExpiryOnly(prev => !prev)}
                aria-pressed={expiryOnly}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  padding: '0.25rem 0.625rem',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: expiryOnly ? 600 : 500,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  background: expiryOnly ? 'var(--bad-bg)' : 'var(--bg-surface-subtle)',
                  color: expiryOnly ? 'var(--bad-text)' : 'var(--text-secondary)',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <AlertTriangle size={11} />
                <span>Expiry Only</span>
              </button>
            )}
          </div>
        )}
        </div>

        {/* Bottom Selected Date Agenda Card (Month View — 2-col on desktop, stacked on mobile) */}
        {viewMode === 'month' && monthAgendaData && (
          <section
            className="card calendar-agenda-bottom"
            aria-label="Selected date agenda"
            style={{
              borderRadius: '14px',
              border: '1px solid var(--border-light)',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            {/* Left Column: Selected Date Agenda */}
            <div className="calendar-agenda-col">
              <div>
                <div style={{ fontSize: '0.66rem', fontWeight: 800, letterSpacing: '0.06em', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>
                  SELECTED DATE AGENDA
                </div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '2px' }}>
                  {monthAgendaData.selectedDateFullLabel}
                </h3>
              </div>

              {monthAgendaData.selectedDayEvents.length === 0 ? (
                <div style={{
                  background: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-light)',
                  borderRadius: '10px',
                  padding: '1rem 0.9rem',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                    No scheduled maintenance or renewals on {monthAgendaData.selectedDateShortLabel}.
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                    Select a highlighted date above or click a day cell to inspect details.
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {monthAgendaData.selectedDayEvents.map(b => {
                    const endStr = b.deadline || b.date;
                    const isMultiDay = endStr > b.date;
                    const isExpiry = isExpiryEvent(b);
                    return (
                      <button
                        key={`agenda-${b.id}`}
                        type="button"
                        onClick={() => handleBookingClick(b)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '0.65rem 0.8rem',
                          borderRadius: '10px',
                          background: isExpiry ? 'var(--bad-bg)' : 'var(--bg-surface-subtle)',
                          border: isExpiry ? '1px solid var(--bad-dot)' : '1px solid var(--border-light)',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '3px'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                          <strong style={{ fontSize: '0.84rem', color: isExpiry ? 'var(--bad-text)' : 'var(--text-main)' }}>
                            {getBookingDisplayId(b)} · {b.title}
                          </strong>
                          <ChevronRight size={14} color={isExpiry ? 'var(--bad-text)' : 'var(--text-tertiary)'} style={{ flexShrink: 0 }} />
                        </div>
                        <div style={{ fontSize: '0.74rem', color: isExpiry ? 'var(--bad-text)' : 'var(--text-secondary)' }}>
                          {(b.driver || '').split(' (')[0]}
                          {isMultiDay ? ` · ${b.date} → Due ${endStr}` : ` · ${b.startTime || '08:00'}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Column: All Scheduled / Expiry Dates in Month */}
            <div className="calendar-agenda-col calendar-agenda-col-month">
              <div style={{ fontSize: '0.66rem', fontWeight: 800, letterSpacing: '0.06em', color: expiryOnly ? 'var(--bad-text)' : 'var(--text-tertiary)', textTransform: 'uppercase' }}>
                {expiryOnly ? `ALL EXPIRY DATES IN ${monthAgendaData.currentMonthShortUpper}` : `ALL SCHEDULED DATES IN ${monthAgendaData.currentMonthShortUpper}`}
              </div>

              {monthAgendaData.monthScheduledEvents.length === 0 ? (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {expiryOnly ? 'No expiry dates in this month.' : 'No scheduled items this month.'}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {monthAgendaData.monthScheduledEvents.map(b => {
                    const [ey, em, ed] = b.date.split('-').map(Number);
                    const dLabel = new Date(ey, (em || 1) - 1, ed || 1).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric'
                    });
                    const endStr = b.deadline || b.date;
                    const isMultiDay = endStr > b.date;
                    const isExpiry = isExpiryEvent(b);
                    let endLabel = '';
                    if (isMultiDay) {
                      const [dy, dm, dd] = endStr.split('-').map(Number);
                      endLabel = new Date(dy, (dm || 1) - 1, dd || 1).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric'
                      });
                    }

                    return (
                      <button
                        key={`month-item-${b.id}`}
                        type="button"
                        onClick={() => {
                          setSelectedDateStr(b.date);
                          handleBookingClick(b);
                        }}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.5rem',
                          padding: '0.55rem 0.75rem',
                          borderRadius: '8px',
                          background: isExpiry ? 'var(--bad-bg)' : 'var(--bg-surface)',
                          border: isExpiry ? '1px solid var(--bad-dot)' : '1px solid var(--border-light)',
                          textAlign: 'left',
                          cursor: 'pointer'
                        }}
                      >
                        <span style={{ fontSize: '0.78rem', color: isExpiry ? 'var(--bad-text)' : 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          <strong>{isMultiDay ? `${dLabel}–${endLabel}` : dLabel}:</strong> {getBookingDisplayId(b)} ({b.category || b.type})
                        </span>
                        <ChevronRight size={14} color={isExpiry ? 'var(--bad-text)' : 'var(--text-tertiary)'} style={{ flexShrink: 0 }} />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}
        </div>

        {/* Persistent Right Column on Desktop (>= 769px): Mechanic Tickets across Day / Week / Month */}
        {showTicketsPanel && (
          <aside className="card calendar-tickets-rail no-print" aria-label="Mechanic Tickets">
            <div className="tickets-rail-head">
              <div className="tickets-rail-title-wrap">
                <span className="tickets-rail-icon">
                  <ClipboardList size={15} />
                </span>
                <div>
                  <div className="tickets-rail-title-row">
                    <h3 className="tickets-rail-title">Mechanic Tickets</h3>
                    <span className="tickets-head-badge">{pendingTickets.length}</span>
                  </div>
                  <p className="tickets-rail-sub">Maintenance notes to schedule</p>
                </div>
              </div>
            </div>

            {renderMechanicTicketsBody()}
          </aside>
        )}
        </div>
      </div>

      {/* Mobile Slide-Over Drawer / Bottom Sheet for Mechanic Tickets (< 768px only) */}
      {showTicketsPanel && mobileTicketsOpen && (
        <div
          className="tickets-mobile-drawer-root no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Mechanic Tickets"
        >
          <div
            className="tickets-mobile-backdrop"
            onClick={() => setMobileTicketsOpen(false)}
          />
          <div className="tickets-mobile-drawer">
            <div className="tickets-drawer-grab" aria-hidden="true" />
            <div className="tickets-rail-head">
              <div className="tickets-rail-title-wrap">
                <span className="tickets-rail-icon">
                  <ClipboardList size={15} />
                </span>
                <div>
                  <div className="tickets-rail-title-row">
                    <h3 className="tickets-rail-title">Mechanic Tickets</h3>
                    <span className="tickets-head-badge">{pendingTickets.length}</span>
                  </div>
                  <p className="tickets-rail-sub">Maintenance notes to schedule</p>
                </div>
              </div>
              <button
                type="button"
                className="modal-box-close"
                onClick={() => setMobileTicketsOpen(false)}
                aria-label="Close Mechanic Tickets"
              >
                <X size={18} />
              </button>
            </div>

            {renderMechanicTicketsBody()}
          </div>
        </div>
      )}

      {/* Bento Click-to-Schedule / Drop-to-Schedule Mechanic Ticket Modal */}
      {schedulingTicket && (() => {
        const ticketVeh = vehicles.find(v => v.id === schedulingTicket.vehicleId || v.code === schedulingTicket.vehicleCode);
        const ticketPhoto = getVehicleImage(ticketVeh);
        const priorityBadgeCls =
          schedulingTicket.priority === 'HIGH'
            ? 'badge-danger'
            : schedulingTicket.priority === 'MEDIUM'
            ? 'badge-warning'
            : 'badge-muted';

        return (
          <div className="modal-overlay" onClick={() => setSchedulingTicket(null)}>
            <div
              className="modal-box mobile-form-modal ticket-schedule-modal"
              style={{ maxWidth: '500px', borderRadius: '22px' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-box-header">
                <div className="modal-box-title">
                  <Wrench size={18} />
                  <span>Schedule Mechanic Ticket</span>
                </div>
                <button
                  type="button"
                  className="modal-box-close"
                  onClick={() => setSchedulingTicket(null)}
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleConfirmScheduleTicket}>
                <div className="modal-box-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                  {/* Ticket Details Bento Summary */}
                  <div className="ticket-modal-summary">
                    <div className="ticket-modal-veh-row">
                      <img
                        src={ticketPhoto}
                        alt={schedulingTicket.vehicleCode}
                        className="ticket-modal-thumb"
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.95rem', color: 'var(--text-main)', fontVariantNumeric: 'tabular-nums' }}>
                            {schedulingTicket.plateNo || schedulingTicket.vehicleCode}
                          </strong>
                          <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            &middot; {schedulingTicket.vehicleCode}
                          </span>
                          <span className={`badge ${priorityBadgeCls}`} style={{ marginLeft: 'auto', fontSize: '0.66rem' }}>
                            {schedulingTicket.priority || 'MEDIUM'}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {ticketVeh?.makeModel || schedulingTicket.makeModel || 'Fleet Vehicle'}
                        </div>
                      </div>
                    </div>

                    <div className="ticket-modal-issue">
                      <div className="ticket-modal-issue-title">{schedulingTicket.title}</div>
                      {schedulingTicket.notes && (
                        <p className="ticket-modal-issue-desc">{schedulingTicket.notes}</p>
                      )}
                      <div className="ticket-modal-issue-meta">
                        <span>Raised by <strong>{schedulingTicket.mechanic}</strong></span>
                        <span className="mono">{formatShortMonthDay(schedulingTicket.dateRaised)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Date & Time Pickers */}
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" htmlFor="ticket-sched-date">Schedule Date *</label>
                    <input
                      id="ticket-sched-date"
                      type="date"
                      className="form-input"
                      value={ticketScheduleDate}
                      onChange={(e) => setTicketScheduleDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="responsive-grid-2 mobile-pair-grid" style={{ gap: '0.75rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" htmlFor="ticket-sched-start">Start Time *</label>
                      <input
                        id="ticket-sched-start"
                        type="time"
                        className="form-input"
                        value={ticketStartTime}
                        onChange={(e) => setTicketStartTime(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" htmlFor="ticket-sched-end">End Time *</label>
                      <input
                        id="ticket-sched-end"
                        type="time"
                        className="form-input"
                        value={ticketEndTime}
                        onChange={(e) => setTicketEndTime(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" htmlFor="ticket-sched-mech">Assigned Mechanic</label>
                    <select
                      id="ticket-sched-mech"
                      className="form-select"
                      value={ticketAssignedMech}
                      onChange={(e) => setTicketAssignedMech(e.target.value)}
                    >
                      {ticketAssignedMech && !(editables.mechanics || []).includes(ticketAssignedMech) && (
                        <option value={ticketAssignedMech}>{ticketAssignedMech}</option>
                      )}
                      {(editables.mechanics || []).map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" htmlFor="ticket-sched-notes">Maintenance Notes (Optional)</label>
                    <textarea
                      id="ticket-sched-notes"
                      className="form-input"
                      rows={2}
                      value={ticketScheduleNotes}
                      onChange={(e) => setTicketScheduleNotes(e.target.value)}
                      placeholder="Bay assignment or parts note..."
                      style={{ resize: 'vertical' }}
                    />
                  </div>

                  <div className="ticket-sync-hint">
                    <CheckCircle2 size={14} color="var(--ok-dot)" style={{ flexShrink: 0 }} />
                    <span>Automatically moves to Scheduled, adds to Calendar, and queues in Maintenance &rarr; For Maintenance.</span>
                  </div>
                </div>

                <div className="modal-box-footer">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setSchedulingTicket(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    <CalendarDays size={15} /> Schedule Maintenance
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
