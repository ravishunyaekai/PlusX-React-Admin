import moment from 'moment';

export const ALL_CHARGERS_OPTION = { value: 'ALL', label: 'All chargers' };
export const MAINTENANCE_REASONS = ['Error', 'Preventive', 'Complaint'];
export const MAINTENANCE_STATUSES = ['Scheduled', 'Resolved'];

export const MAINTENANCE_ISSUE_LABELS = {
    Error: 'What was the error',
    Preventive: 'What was the problem',
};

/** "2026-12-17" → "17 Dec 2026" */
export const formatPartnerDate = (value) => {
    if (!value) return '—';
    const date = moment(String(value).slice(0, 10), 'YYYY-MM-DD', true);
    return date.isValid() ? date.format('DD MMM YYYY') : String(value);
};

export const maintenanceChargerLabel = (row = {}) => (
    row.charger_label || (Number(row.all_chargers) === 1 ? ALL_CHARGERS_OPTION.label : row.charger_id) || '—'
);

export const maintenanceIssueLabel = (row = {}) => (
    row.issue || (row.reason === 'Preventive' ? 'Preventive maintenance' : '—')
);

export const stationMaintenancePath = (stationId) => (
    stationId ? `/partners/stations-details/${encodeURIComponent(stationId)}?tab=maintenance` : '/partners/stations-list'
);

export const defaultMaintenanceStatus = (date) => (
    date && date > moment().format('YYYY-MM-DD') ? 'Scheduled' : 'Resolved'
);
