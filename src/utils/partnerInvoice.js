const VAT_RATE = 0.05;

const toNumber = (value) => {
    const numberValue = Number(value);
    return Number.isFinite(numberValue) ? numberValue : 0;
};

export const roundMoney = (value) => Math.round(toNumber(value) * 100) / 100;

export const formatMoney = (value) => roundMoney(value).toFixed(2);

const sessionIdentity = (row = {}) => [
    row.customer_id,
    row.partner_customer_id,
    row.user_id,
    row.user,
    row.customer_name,
    row.mobile_number,
    row.customer_mobile,
    row.contact_number,
].filter((value) => value != null && String(value).trim() !== '')
    .map((value) => String(value).trim().toLowerCase());

export const durationToMinutes = (row = {}) => {
    if (row.duration_minutes != null && row.duration_minutes !== '') {
        return toNumber(row.duration_minutes);
    }
    if (row.duration_seconds != null && row.duration_seconds !== '') {
        return toNumber(row.duration_seconds) / 60;
    }
    const duration = row.duration;
    if (typeof duration === 'number') return duration / 60;
    const text = String(duration ?? '').trim().toLowerCase();
    if (!text) return 0;
    const clock = text.match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
    if (clock) {
        const hours = Number(clock[1]);
        const minutes = Number(clock[2]);
        const seconds = Number(clock[3] || 0);
        return clock[3] != null ? hours * 60 + minutes + seconds / 60 : hours * 60 + minutes;
    }
    const hours = text.match(/(\d+)\s*h/);
    const minuteMatch = text.match(/(\d+)\s*m/);
    const seconds = text.match(/(\d+)\s*s/);
    if (hours || minuteMatch || seconds) {
        return (hours ? Number(hours[1]) * 60 : 0)
            + (minuteMatch ? Number(minuteMatch[1]) : 0)
            + (seconds ? Number(seconds[1]) / 60 : 0);
    }
    return toNumber(text);
};

const sessionEnergy = (row = {}) => toNumber(row.energy_kwh ?? row.kwh ?? row.energy);

const sessionStamp = (row = {}) => row.start_time || row.session_date || row.created_at || '';

export const isSessionInMonth = (row, billingMonth) => {
    const month = billingMonth instanceof Date ? billingMonth : new Date(billingMonth);
    if (Number.isNaN(month.getTime())) return false;
    const stamp = String(sessionStamp(row)).trim();
    if (!stamp) return false;
    const parsed = new Date(stamp.includes('T') ? stamp : stamp.replace(' ', 'T'));
    if (!Number.isNaN(parsed.getTime())) {
        return parsed.getFullYear() === month.getFullYear() && parsed.getMonth() === month.getMonth();
    }
    const prefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
    return stamp.startsWith(prefix);
};

const isFreeCharger = (charger = {}) => String(charger.charging_type ?? charger.chargingType ?? '').trim().toLowerCase() === 'free';

export const buildPartnerInvoicePreview = ({ customer = {}, chargers = [], sessions = [], billingMonth }) => {
    const assignedIds = new Set(chargers.map((charger) => String(charger.charger_id ?? charger.value ?? '')).filter(Boolean));
    const monthSessions = (sessions || []).filter((row) => (
        assignedIds.has(String(row.charger_id ?? '')) && isSessionInMonth(row, billingMonth)
    ));
    const customerKeys = [
        customer.customer_id,
        customer.customer_name,
        customer.mobile_number,
        customer.email,
    ].filter((value) => value != null && String(value).trim() !== '')
        .map((value) => String(value).trim().toLowerCase());
    const sessionsIdentifyCustomer = monthSessions.some((row) => sessionIdentity(row).length > 0);
    const matched = sessionsIdentifyCustomer
        ? monthSessions.filter((row) => sessionIdentity(row).some((key) => customerKeys.includes(key)))
        : monthSessions;

    const lines = chargers.map((charger) => {
        const chargerId = String(charger.charger_id ?? charger.value ?? '');
        const rows = matched.filter((row) => String(row.charger_id ?? '') === chargerId);
        const kwh = rows.reduce((sum, row) => sum + sessionEnergy(row), 0);
        const minutes = rows.reduce((sum, row) => sum + durationToMinutes(row), 0);
        const free = isFreeCharger(charger);
        const unitPrice = free ? 0 : toNumber(charger.unit_price ?? charger.unitPrice);
        return {
            charger_id    : chargerId,
            charging_type : free ? 'Free' : 'Paid',
            sessions      : rows.length,
            kwh           : roundMoney(kwh),
            minutes       : Math.round(minutes),
            unit_price    : unitPrice,
            amount        : free ? 0 : roundMoney(kwh * unitPrice),
            billed        : !free,
        };
    });

    const billedLines = lines.filter((line) => line.billed);
    const energyAmount = roundMoney(billedLines.reduce((sum, line) => sum + line.amount, 0));
    const paidMinutes = Math.round(billedLines.reduce((sum, line) => sum + line.minutes, 0));
    const paidKwh = roundMoney(billedLines.reduce((sum, line) => sum + line.kwh, 0));
    const paidSessions = billedLines.reduce((sum, line) => sum + line.sessions, 0);
    const allocatedMinutes = toNumber(customer.allocated_time_minutes ?? customer.allocated_time_in_minute);
    const overtimeMinutes = Math.max(0, paidMinutes - allocatedMinutes);
    const extraRate = toNumber(customer.extra_charge_per_min_aed ?? customer.extra_charge_per_min);
    const extraCharge = roundMoney(overtimeMinutes * extraRate);
    const subtotal = roundMoney(energyAmount + extraCharge);
    const vat = roundMoney(subtotal * VAT_RATE);
    const totalAmount = roundMoney(subtotal + vat);

    return {
        lines,
        energyAmount,
        paidMinutes,
        paidKwh,
        paidSessions,
        allocatedMinutes,
        monthlySessionAllocation : toNumber(customer.monthly_session_allocation),
        kwhAllocation            : toNumber(customer.kwh_allocation_per_month ?? customer.kwh_allocation_month),
        overtimeMinutes,
        extraRate,
        extraCharge,
        subtotal,
        vat,
        totalAmount,
        matchedByCustomer : sessionsIdentifyCustomer,
        hasPaidUsage      : totalAmount > 0,
    };
};

/** Maps `get-partner-invoice-data` response to create-invoice UI preview. */
export const mapPartnerInvoicePreviewFromApi = (apiData = {}, customer = {}) => {
    const noOfSession = Number(apiData.no_of_session) || 0;
    return {
        lines                    : [],
        energyAmount             : roundMoney(apiData.energy_price),
        paidMinutes              : 0,
        paidKwh                  : roundMoney(apiData.total_consumption),
        paidSessions             : noOfSession,
        allocatedMinutes         : Number(apiData.allocated_time_minutes ?? customer.allocated_time_minutes) || 0,
        monthlySessionAllocation : Number(apiData.monthly_session_allocation ?? customer.monthly_session_allocation) || 0,
        kwhAllocation            : Number(apiData.kwh_allocation_per_month) || 0,
        overtimeMinutes          : Number(apiData.over_time_min) || 0,
        extraRate                : Number(apiData.extra_charge_per_min) || 0,
        extraCharge              : roundMoney(apiData.extra_charge),
        subtotal                 : roundMoney(apiData.subtotal),
        vat                      : roundMoney(apiData.vat),
        totalAmount              : roundMoney(apiData.total_amount),
        per_kwh_charge           : Number(apiData.per_kwh_charge) || 0,
        hasPaidUsage             : noOfSession > 0,
    };
};

export const buildPartnerInvoiceLinesFromSessions = (sessions = []) => {
    const byCharger = {};
    (sessions || []).forEach((row) => {
        const chargerId = String(row.charger_id ?? '').trim();
        if (!chargerId) return;
        if (!byCharger[chargerId]) {
            byCharger[chargerId] = {
                charger_id    : chargerId,
                charging_type : Number(row.energy_amount) > 0 ? 'Paid' : 'Free',
                sessions      : 0,
                kwh           : 0,
                minutes       : 0,
                amount        : 0,
                billed        : Number(row.energy_amount) > 0,
            };
        }
        const bucket = byCharger[chargerId];
        bucket.sessions += 1;
        bucket.kwh += toNumber(row.total_consumption);
        bucket.minutes += toNumber(row.total_duration);
        bucket.amount += toNumber(row.energy_amount);
    });
    return Object.values(byCharger).map((line) => ({
        ...line,
        kwh    : roundMoney(line.kwh),
        amount : roundMoney(line.amount),
    }));
};

export const mapPartnerInvoiceDetailToPreview = (data = {}) => {
    const sessions = Array.isArray(data.sessions) ? data.sessions : [];
    return {
        lines                    : buildPartnerInvoiceLinesFromSessions(sessions),
        paidSessions             : Number(data.no_of_session) || sessions.length,
        monthlySessionAllocation : Number(data.monthly_session_allocation) || 0,
        paidMinutes              : sessions.reduce((sum, row) => sum + toNumber(row.total_duration), 0),
        allocatedMinutes         : Number(data.allocated_time_minutes) || 0,
        paidKwh                  : roundMoney(data.total_consumption),
        kwhAllocation            : Number(data.kwh_allocated ?? data.kwh_allocation_per_month) || 0,
        energyAmount             : roundMoney(data.energy_price_total),
        overtimeMinutes          : Number(data.over_time_min) || 0,
        extraCharge              : roundMoney(data.extra_charge_total),
        subtotal                 : roundMoney(data.subtotal),
        vat                      : roundMoney(data.vat),
        totalAmount              : roundMoney(data.total_amount),
    };
};

export const normalizePartnerInvoiceRow = (row = {}) => ({
    ...row,
    invoice_id     : row.invoice_id ?? row.id ?? '',
    customer_name  : row.customer_name ?? row.name ?? '',
    station_name   : row.station_name ?? row.station_id ?? '',
    billing_month  : row.billing_month ?? row.invoice_month ?? '',
    total_amount   : row.total_amount ?? row.total ?? 0,
    invoice_status : row.invoice_status ?? row.status ?? 'Created',
});
