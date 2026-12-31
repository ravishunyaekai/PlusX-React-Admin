export const PARTNER_STATION_IMAGE_BASE = 'https://plusx.s3.ap-south-1.amazonaws.com/_uploads/partner-station-images/';

export const STATION_IMAGE_ACCEPT = '.jpg,.jpeg,.png,image/jpeg,image/png';

export const isAllowedStationImage = (file) => {
    if (!file) return false;
    const name = String(file.name ?? '').toLowerCase();
    const type = String(file.type ?? '').toLowerCase();
    return /\.(jpe?g|png)$/.test(name) || type === 'image/jpeg' || type === 'image/jpg' || type === 'image/png';
};

export const stationImageName = (item) => {
    if (!item || item instanceof File) return '';
    if (typeof item === 'string') return item;
    return item.name || item.image_name || '';
};

export const stationImageId = (item) => {
    if (!item || item instanceof File || typeof item === 'string') return '';
    return item.id != null && item.id !== '' ? String(item.id) : '';
};

export const stationImageUrl = (file, baseUrl = PARTNER_STATION_IMAGE_BASE) => {
    if (!file) return '';
    if (file instanceof File) return URL.createObjectURL(file);
    const name = stationImageName(file);
    return name ? `${baseUrl}${name}` : '';
};

export const collectValidStationImages = (fileList) => {
    const files = Array.from(fileList || []);
    const validFiles = files.filter(isAllowedStationImage);
    return {
        validFiles,
        hasInvalid: validFiles.length !== files.length,
    };
};

export const findSelectOption = (options, value) => {
    const v = String(value ?? '').trim();
    if (!v) return null;
    return options.find(
        (o) => o.value.toLowerCase() === v.toLowerCase() || o.label.toLowerCase() === v.toLowerCase()
    ) || { value: v, label: v };
};

/** DD-MM-YYYY → YYYY-MM-DD for API */
export const installationDateToApi = (display) => {
    const s = String(display ?? '').trim();
    if (!s) return null;
    if (/^\d{2}-\d{2}-\d{4}$/.test(s)) {
        const [day, month, year] = s.split('-');
        return `${year}-${month}-${day}`;
    }
    return s;
};

/** YYYY-MM-DD or ISO → DD-MM-YYYY for the form mask */
export const installationDateFromApi = (value) => {
    if (value == null || value === '') return '';
    const s = String(value).trim();
    if (/^\d{2}-\d{2}-\d{4}$/.test(s)) return s;
    const iso = s.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
        const [year, month, day] = iso.split('-');
        return `${day}-${month}-${year}`;
    }
    return s;
};

export const submitPartnerStationRequest = ({
    url,
    body,
    agreementFile,
    coverImage,
    galleryFiles = [],
    postJson,
    postFile,
    callback,
}) => {
    const galleryUploads = galleryFiles.filter((file) => file instanceof File);
    const hasUpload = agreementFile instanceof File || coverImage instanceof File || galleryUploads.length > 0;
    if (hasUpload) {
        const formData = new FormData();
        Object.entries(body).forEach(([key, value]) => {
            if (value === undefined || value === null || key === 'agreement_document') return;
            if (key === 'cover_image' && coverImage instanceof File) return;
            formData.append(key, Array.isArray(value) ? JSON.stringify(value) : value);
        });
        if (agreementFile instanceof File) formData.append('agreement_document', agreementFile);
        if (coverImage instanceof File) formData.append('cover_image', coverImage);
        galleryUploads.forEach((file) => formData.append('shop_gallery', file));
        postFile(url, formData, callback);
        return;
    }
    postJson(url, body, callback);
};

export const buildPartnerChargerPayload = (form, userDetails) => {
    const chargingType = form.chargingType?.value || '';
    const isPaid = chargingType.toLowerCase() === 'paid';
    const status = form.adminStatus?.value || '';
    return {
        userId               : userDetails?.user_id,
        email                : userDetails?.email,
        charger_id           : String(form.chargerId ?? '').trim(),
        rated_power_kw       : form.ratedPower === '' ? null : Number(form.ratedPower),
        charging_type        : chargingType,
        unit_price           : isPaid && form.unitPrice !== '' ? Number(form.unitPrice) : null,
        overstay_charge_per_min : form.overstayCharges !== '' ? Number(form.overstayCharges) : null,
        overstay_starts_in   : form.overstayStart !== '' ? Number(form.overstayStart) : null,
        charging_mode        : form.chargingMode?.value || '',
        station_id           : form.station?.value || '',
        latitude             : String(form.latitude ?? '').trim() || null,
        longitude            : String(form.longitude ?? '').trim() || null,
        manufacturer         : String(form.manufacturer).trim(),
        model                : String(form.model).trim(),
        serial_number        : String(form.serialNumber).trim(),
        charger_type         : form.chargerType?.value || '',
        connector_type       : form.connectorType?.value || '',
        connector_count      : form.noOfConnector === '' ? null : Number(form.noOfConnector),
        input_supply         : form.inputSupply?.value || '',
        max_output_voltage_v : form.outputVoltage === '' ? null : Number(form.outputVoltage),
        installation_date    : installationDateToApi(form.installationDate),
        admin_status         : status,
        charger_status       : status,
        iot_type             : form.iotType?.value || null,
        iot_device_id        : form.iotType ? (String(form.deviceId ?? '').trim() || null) : null,
        iot_installation_date: form.iotType ? (form.iotInstDate || null) : null,
        connection_type      : form.connectionType?.value || null,
        wifi_id              : form.connectionType?.value === 'WiFi' ? (String(form.wifiId ?? '').trim() || null) : null,
        wifi_provider        : form.connectionType?.value === 'WiFi' ? (String(form.wifiProvide ?? '').trim() || null) : null,
        mac_address          : form.connectionType?.value === 'WiFi' || form.connectionType?.value === 'Ethernet'
            ? (String(form.macAddress ?? '').trim() || null)
            : null,
        installed_by         : String(form.installedBy ?? '').trim() || null,
        sim_iccid            : form.connectionType?.value === 'Sim' ? (String(form.sim ?? '').trim() || null) : null,
        imei                 : form.connectionType?.value === 'Sim' ? (String(form.imei ?? '').trim() || null) : null,
    };
};

export const mapStationListToOptions = (rows = []) =>
    rows.map((row) => {
        const value = row.value ?? row.station_id ?? row.id ?? '';
        const label = row.station_name ?? row.label ?? value;
        return { value, label };
    }).filter((o) => o.value);

/** react-select value: keep station_id as value, show station_name as label */
/** Normalize partner-charger-details API `data` for forms and display */
export const readPartnerChargerDetails = (data = {}) => ({
    chargerId          : data.charger_id ?? '',
    chargerName        : data.charger_name ?? '',
    stationId          : data.station_id ?? data.station ?? '',
    stationName        : data.station_name ?? '',
    manufacturer       : data.manufacturer ?? '',
    model              : data.model ?? '',
    serialNumber       : data.serial_number ?? '',
    chargerType        : data.charger_type ?? '',
    ratedPower         : data.rated_power_kw ?? data.rated_power ?? '',
    chargingType       : data.charging_type ?? '',
    unitPrice          : data.unit_price ?? '',
    overstayCharges    : data.overstay_charge_per_min ?? '',
    overstayStart      : data.overstay_starts_in ?? '',
    paidKwhLimit       : data.per_session_kwh_limit ?? '',
    paidTimeLimit      : data.per_session_time_limit ?? '',
    freeAccessOverstayStart : data.free_access_overstay_starts_in
        ?? (String(data.charging_type ?? '').toLowerCase() === 'paid' ? data.overstay_starts_in : null) ?? '',
    freeAccessOverstayCharge : data.free_access_overstay_charge_per_min
        ?? (String(data.charging_type ?? '').toLowerCase() === 'paid' ? data.overstay_charge_per_min : null) ?? '',
    freeAccessKwhLimit : data.kw_limit ?? '',
    freeAccessTimeLimit : data.time_limit ?? '',
    simProvider        : data.sim_provider ?? '',
    simNumber          : data.sim_number ?? '',
    iotSensors         : Array.isArray(data.iot_sensors) && data.iot_sensors.length
        ? data.iot_sensors
        : (data.iot_type || data.iot_device_id
            ? [{ iot_type: data.iot_type, device_id: data.iot_device_id, installation_date: data.iot_installation_date }]
            : []),
    chargingMode       : data.charging_mode ?? '',
    latitude           : data.latitude ?? data.lat ?? '',
    longitude          : data.longitude ?? data.long ?? '',
    connectorType      : data.connector_type ?? '',
    noOfConnector      : data.connector_count ?? data.no_of_connector ?? data.number_of_connectors ?? '',
    inputSupply        : data.input_supply ?? '',
    outputVoltage      : data.max_output_voltage_v ?? data.output_voltage ?? '',
    installationDate   : data.installation_date ?? '',
    adminStatus        : data.charger_status ?? data.admin_status ?? '',
    sim                : data.sim_iccid ?? '',
    imei               : data.imei ?? data.imei_number ?? '',
    iotType            : data.iot_type ?? '',
    deviceId           : data.iot_device_id ?? '',
    iotInstDate        : data.iot_installation_date ? String(data.iot_installation_date).slice(0, 10) : '',
    connectionType     : data.connection_type
        || ((data.sim_iccid || data.imei) ? 'Sim' : ''),
    wifiId             : data.wifi_id ?? '',
    wifiProvide        : data.wifi_provider ?? '',
    macAddress         : data.mac_address ?? '',
    installedBy        : data.installed_by ?? '',
    note               : data.installation_notes ?? data.installation_note ?? '',
});

export const buildPartnerChargerSessionHistoryRequest = (userDetails, chargerId, page = 1) => ({
    userId       : userDetails?.user_id,
    email        : userDetails?.email,
    page_no      : page,
    search_text  : String(chargerId ?? '').trim(),
});

export const formatChargingModeLabel = (value) => {
    const key = String(value ?? '').trim().toLowerCase();
    if (key === 'auto' || key === 'automatic' || key === 'open') return 'Open';
    if (
        key === 'manual'
        || key === 'userbase'
        || key === 'user base'
        || key === 'user-base'
        || key === 'user-based'
        || key === 'user based'
    ) return 'User-Based';
    return value ?? '';
};

/** Map API charging_mode → react-select option (auto/manual values kept) */
export const chargingModeSelectOption = (options, value) => {
    const key = String(value ?? '').trim().toLowerCase();
    if (key === 'auto' || key === 'automatic' || key === 'open') {
        return options.find((o) => o.value === 'auto') || findSelectOption(options, value);
    }
    if (
        key === 'manual'
        || key === 'userbase'
        || key === 'user base'
        || key === 'user-base'
        || key === 'user-based'
        || key === 'user based'
    ) {
        return options.find((o) => o.value === 'manual') || findSelectOption(options, value);
    }
    return findSelectOption(options, value);
};

export const mapPartnerChargerDetailsHeaderContent = (fields, display) => {
    const overstayStart = fields.overstayStart !== '' && fields.overstayStart != null
        ? `${fields.overstayStart} min`
        : '—';
    const overstayCharge = fields.overstayCharges !== '' && fields.overstayCharges != null
        ? String(fields.overstayCharges)
        : '—';
    return {
        charger_id         : display(fields.chargerId),
        station            : display(fields.stationName || fields.stationId),
        admin_status       : display(fields.adminStatus),
        charging_type      : display(fields.chargingType),
        unit_price         : display(fields.unitPrice),
        overstay_starts_in : overstayStart,
        overstay_charge_per_min : overstayCharge,
        charging_mode      : display(formatChargingModeLabel(fields.chargingMode)),
        latitude           : display(fields.latitude),
        longitude          : display(fields.longitude),
        max_output_voltage : fields.outputVoltage !== '' && fields.outputVoltage != null
            ? `${fields.outputVoltage} V`
            : '—',
    };
};

/** Session history rows on charger details */
export const mapPartnerChargerSessionHistoryRows = (rows = [], chargerId) =>
    rows
        .filter((row) => String(row.charger_id ?? '') === String(chargerId ?? ''))
        .map((row) => ({
            session_id      : row.display_session_id ?? (row.session_id ? `S-${row.session_id}` : ''),
            session_row_id  : row.session_id ?? '',
            charger_id      : row.charger_id ?? chargerId,
            start_date      : row.start_time ?? '—',
            end_date        : row.end_time ?? '—',
            duration        : row.duration ?? '—',
            energy          : row.energy_kwh != null ? `${row.energy_kwh} kWh` : '—',
            status          : row.status ?? '—',
        }));

export const pickPartnerChargerLiveSession = (rows = []) => {
    if (!rows.length) return null;
    const charging = rows.find((row) => /^charging$/i.test(String(row.status ?? '').trim()));
    return charging ?? rows[0];
};

export const stationSelectOption = (stationId, stationName, options = []) => {
    const id = String(stationId ?? '').trim();
    if (!id) return null;
    const matched = findSelectOption(options, id);
    const name = String(stationName ?? '').trim();
    return {
        value : id,
        label : name || (matched?.label !== id ? matched?.label : '') || id,
    };
};

const parseDurationLabelToSeconds = (duration) => {
    if (duration == null || duration === '') return null;
    if (typeof duration === 'number' && Number.isFinite(duration)) {
        return duration;
    }
    const s = String(duration).trim().toLowerCase();
    let total = 0;
    const hours = s.match(/(\d+)\s*h/);
    const minutes = s.match(/(\d+)\s*m/);
    const seconds = s.match(/(\d+)\s*s/);
    if (hours) total += Number(hours[1]) * 3600;
    if (minutes) total += Number(minutes[1]) * 60;
    if (seconds) total += Number(seconds[1]);
    return total > 0 ? total : null;
};

const formatSecondsAsDurationLabel = (seconds) => {
    if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) {
        return '—';
    }
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) {
        return `${h}h ${m}m`;
    }
    if (m > 0) {
        return `${m}m`;
    }
    return `${Math.round(seconds)}s`;
};

/** Summary cards on Live Sessions list (API summary fields preferred). */
export const buildPartnerSessionSummaryCards = (response = {}, rows = []) => {
    const summary = response.summary ?? response.session_summary ?? {};

    let activeSessions =
        summary.active_sessions ??
        response.active_sessions ??
        response.active_session_count;
    let avgDuration =
        summary.avg_duration ??
        response.avg_duration ??
        response.average_duration;

    if (activeSessions == null) {
        activeSessions = rows.filter((row) => {
            const status = String(row.status ?? '').toLowerCase();
            return status === 'charging' || status === 'active';
        }).length;
    }

    if (avgDuration == null || avgDuration === '') {
        const durationSeconds = rows
            .map((row) => {
                if (row.duration_seconds != null && row.duration_seconds !== '') {
                    const n = Number(row.duration_seconds);
                    return Number.isFinite(n) ? n : null;
                }
                return parseDurationLabelToSeconds(row.duration);
            })
            .filter((n) => n != null && n > 0);
        if (durationSeconds.length) {
            const avg =
                durationSeconds.reduce((acc, n) => acc + n, 0) / durationSeconds.length;
            avgDuration = formatSecondsAsDurationLabel(avg);
        }
    }

    return [
        { module: 'Active Sessions', count: activeSessions ?? 0 },
        { module: 'Avg Duration', count: avgDuration ?? '—' },
    ];
};

export const normalizePartnerSessionListRow = (row = {}) => ({
    ...row,
    session_id         : row.session_id ?? '',
    display_session_id : row.display_session_id ?? (row.session_id ? `S-${row.session_id}` : ''),
    charger_id         : row.charger_id ?? '',
    station_name       : row.station_name ?? row.station_id ?? '',
    start_time         : row.start_time ?? '',
    duration           : row.duration ?? '',
    status             : row.status ?? row.latest_status ?? '—',
});

export const PARTNER_STATION_ADMIN_STATUS_OPTIONS = [
    { value: 'Active',            label: 'Active' },
    { value: 'Inactive',          label: 'Inactive' },
    { value: 'Pending approval',  label: 'Pending approval' },
    { value: 'Under maintenance', label: 'Under maintenance' },
];

export const PARTNER_STATION_ADMIN_INVESTED_BY_OPTIONS = [
    { value: 'Client',            label: 'Client' },
    { value: 'PlusX Electric',    label: 'PlusX Electric' },
];

export const PARTNER_CHARGER_ADMIN_STATUS_OPTIONS = [
    { value: 'Active',              label: 'Active' },
    { value: 'Pending Connection',  label: 'Pending Connection' },
    { value: 'Available',           label: 'Available' },
    { value: 'Charging',            label: 'Charging' },
    { value: 'Faulty',              label: 'Faulty' },
    { value: 'Inactive',            label: 'Inactive' },
];

export const PARTNER_SESSION_STATUS_OPTIONS = [
    { value: 'Available',  label: 'Available' },
    { value: 'Charging',   label: 'Charging' },
    { value: 'Completed',  label: 'Completed' },
    { value: 'Failed',     label: 'Failed' },
    { value: 'Fault',      label: 'Fault' },
];

export const buildPartnerStationListRequest = (userDetails, page, appliedFilters = {}) => {
    const payload = {
        userId  : userDetails?.user_id,
        email   : userDetails?.email,
        page_no : page,
    };
    const search = String(appliedFilters.search_text ?? '').trim();
    const adminStatus = String(appliedFilters.admin_status ?? '').trim();
    const investedBy = String(appliedFilters.invested_by ?? '').trim();
    if (search) payload.search_text = search;
    if (adminStatus) payload.admin_status = adminStatus;
    if (investedBy) payload.invested_by = investedBy;
    if (appliedFilters.start_date && appliedFilters.end_date) {
        payload.start_date = appliedFilters.start_date;
        payload.end_date = appliedFilters.end_date;
    }
    return payload;
};

export const buildPartnerChargerListRequest = (userDetails, page, appliedFilters = {}) => {
    const payload = {
        userId  : userDetails?.user_id,
        email   : userDetails?.email,
        page_no : page,
    };
    const search = String(appliedFilters.search_text ?? '').trim();
    const stationId = String(appliedFilters.station_id ?? '').trim();
    const adminStatus = String(appliedFilters.admin_status ?? '').trim();
    if (search) payload.search_text = search;
    if (stationId) payload.station_id = stationId;
    if (adminStatus) payload.admin_status = adminStatus;
    if (appliedFilters.start_date && appliedFilters.end_date) {
        payload.start_date = appliedFilters.start_date;
        payload.end_date = appliedFilters.end_date;
    }
    return payload;
};

export const buildPartnerSessionListRequest = (userDetails, page, appliedFilters = {}) => {
    const payload = {
        userId  : userDetails?.user_id,
        email   : userDetails?.email,
        page_no : page,
    };
    const search = String(appliedFilters.search_text ?? '').trim();
    const stationId = String(appliedFilters.station_id ?? '').trim();
    const status = String(appliedFilters.status ?? '').trim();
    if (search) payload.search_text = search;
    if (stationId) payload.station_id = stationId;
    if (status) payload.status = status;
    if (appliedFilters.start_date && appliedFilters.end_date) {
        payload.start_date = appliedFilters.start_date;
        payload.end_date = appliedFilters.end_date;
    }
    return payload;
};

export const readPartnerSessionDetails = (data = {}) => {
    const samples = Array.isArray(data.meter_samples) ? data.meter_samples : [];
    const latestSample = samples.length ? samples[samples.length - 1] : {};
    return {
        display_session_id : data.display_session_id ?? (data.session_id ? `S-${data.session_id}` : ''),
        session_id         : data.session_id ?? '',
        charger_id         : data.charger_id ?? '',
        station_id         : data.station_id ?? '',
        station_name       : data.station_name ?? '',
        user               : data.user ?? '',
        start_time         : data.start_time ?? '',
        end_time           : data.end_time ?? '',
        duration           : data.duration ?? '',
        status             : data.latest_status ?? '',
        error_code         : data.latest_error_code ?? '',
        energy_kwh         : data.energy_kwh,
        voltage            : latestSample.voltage,
        current            : latestSample.current,
        power              : latestSample.power,
        events             : data.events ?? [],
        meter_samples      : samples,
    };
};

/** Alert list: show clock time only (no calendar date). */
export const formatAlertListTimeOnly = (value) => {
    const s = String(value ?? '').trim();
    if (!s) return '—';
    const timePart = s.includes(' ') ? s.split(' ').pop() : s;
    const [hour, minute, second] = timePart.split(':').map((p) => Number(p));
    if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
        return timePart;
    }
    const date = new Date();
    date.setHours(hour, minute, Number.isFinite(second) ? second : 0, 0);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
};

export const normalizePartnerAlertListRow = (row = {}) => {
    const rawTime = row.time ?? row.created_at ?? row.updated_at ?? '';
    return {
    ...row,
    alert_id     : row.alert_id ?? row.id ?? '',
    time         : formatAlertListTimeOnly(rawTime),
    message      : row.message ?? row.title ?? row.alert_type ?? row.error_code ?? '—',
    station_name : row.station_name ?? row.station_id ?? '',
    charger_id   : row.charger_id ?? '',
    severity     : row.severity ?? '',
    admin_status : row.admin_status ?? '',
    };
};

const isAlwaysOpenFlag = (value) => value === true || value === 1 || value === '1' || value === 'true';

const formatPartnerOperatingHours = (data = {}) => {
    const hours = data.operating_hours;
    const hoursObject = hours && typeof hours === 'object' ? hours : null;
    const hoursText = typeof hours === 'string' ? hours.trim() : '';
    const alwaysOpen = isAlwaysOpenFlag(hoursObject?.always_open)
        || isAlwaysOpenFlag(data.always_open)
        || hoursText.toLowerCase() === 'always open'
        || hoursText.toLowerCase() === '24 x 7';
    if (alwaysOpen) return 'Always Open';

    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const schedule = hoursObject?.schedule;
    const parts = days.flatMap((day) => {
        const entry = schedule?.[day];
        const open = entry?.open ?? data[`${day}_open_time`] ?? data[`${day}_open`];
        const close = entry?.close ?? data[`${day}_close_time`] ?? data[`${day}_close`];
        if (!open || !close || entry?.closed) return [];
        const label = day.charAt(0).toUpperCase() + day.slice(1);
        return [`${label} ${open}-${close}`];
    });
    if (parts.length) return parts.join(', ');
    return hoursText;
};

/** "1/2" — available chargers / total chargers on a station */
export const formatPartnerStationChargerCount = (data = {}) => {
    const totalRaw = data.charger_count ?? data.number_of_chargers ?? data.no_of_chargers ?? data.total_chargers;
    if (totalRaw == null || totalRaw === '') return '';
    const total = Number(totalRaw);
    if (!Number.isFinite(total)) return String(totalRaw);
    const availableRaw = data.available_chargers ?? data.available_charger_count;
    if (availableRaw == null || availableRaw === '') return String(total);
    const available = Number(availableRaw);
    return `${Number.isFinite(available) ? available : 0}/${total}`;
};

const formatListValue = (value) => {
    if (Array.isArray(value)) return value.filter(Boolean).join(', ');
    return value ?? '';
};

const readYesNo = (value) => {
    if (value == null || value === '') return '';
    const yes = value === true || value === 1 || value === '1'
        || String(value).toLowerCase() === 'yes'
        || String(value).toLowerCase() === 'true';
    return yes ? 'Yes' : 'No';
};

/** Normalize partner-station-details API `data` for display */
export const readPartnerStationDetails = (data = {}) => ({
    station_id       : data.station_id ?? '',
    station_name     : data.station_name ?? '',
    station_type     : data.station_type ?? '',
    operator_name    : data.operated_by ?? data.operator_name ?? '',
    operated_by      : data.operated_by ?? data.operator_name ?? '',
    available_for    : data.available_for ?? '',
    amenities        : formatListValue(data.amenities ?? data.station_amenities),
    parking_free     : readYesNo(data.parking_free ?? data.is_parking_free),
    parking_fee_per_hour : data.parking_fee_per_hour ?? data.parking_fee ?? '',
    show_on_public_list : readYesNo(data.show_on_public_list),
    admin_status     : data.admin_status ?? data.station_status ?? '',
    revenue          : data.revenue ?? data.total_revenue ?? '',
    current_revenue  : data.current_month_revenue ?? data.current_revenue ?? '',
    valet_charging_available : readYesNo(data.valet_charging_available),
    valet_service_price : data.valet_service_price ?? '',
    cover_image      : data.cover_image ?? data.station_image ?? '',
    no_of_chargers   : formatPartnerStationChargerCount(data),
    available_chargers : data.available_chargers ?? data.available_charger_count ?? '',
    charger_count    : data.charger_count ?? data.number_of_chargers ?? data.no_of_chargers ?? data.total_chargers ?? '',
    address          : data.address ?? '',
    city             : data.city ?? '',
    emirate          : data.state_emirate ?? data.emirates ?? data.emirate ?? '',
    country          : data.country ?? '',
    postal_code      : data.postal_code ?? '',
    lat              : data.latitude ?? data.lat ?? '',
    long             : data.longitude ?? data.long ?? '',
    invested_by      : data.invested_by ?? '',
    invested_by_name : data.invested_by_name ?? '',
    remarks          : data.remarks ?? '',
    agreement_document : data.agreement_document ?? '',
    plusx_revenue_share : data.plusx_revenue_share ?? '',
    customer_revenue_share : data.customer_revenue_share ?? '',
    operation_hour   : formatPartnerOperatingHours(data),
    description      : data.description ?? data.station_description ?? '',
    created_at       : data.created_at ?? '',
    updated_at       : data.updated_at ?? '',
});

/** 39 → "AED 39.00" */
export const formatPartnerAmount = (value) => {
    if (value == null || value === '') return '—';
    const num = Number(value);
    return Number.isFinite(num) ? `AED ${num.toFixed(2)}` : String(value);
};

export const buildPartnerAlertListRequest = (userDetails, page, appliedFilters = {}) => {
    const payload = {
        userId  : userDetails?.user_id,
        email   : userDetails?.email,
        page_no : page,
    };
    const search = String(appliedFilters.search_text ?? '').trim();
    const adminStatus = String(appliedFilters.admin_status ?? '').trim();
    const severity = String(appliedFilters.severity ?? '').trim();
    if (search) payload.search_text = search;
    if (adminStatus) payload.admin_status = adminStatus;
    if (severity) payload.severity = severity;
    return payload;
};