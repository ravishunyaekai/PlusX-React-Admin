import { useState } from 'react';
import styles from './addPartnerCharger.module.css';
import {
    AddEntryButton, EntryBlock, FieldGrid, SelectField, TextField, localStyles, toOptions, trimNumber,
} from '../shared/PartnerFormFields';
import { findSelectOption, installationDateToApi } from '../../../utils/partnerChargerFormHelpers';

const iotTypeOptions = toOptions(['Occupancy Sensor', 'Metering Sensor']);
const connectionTypeOptions = toOptions(['WiFi', 'Sim', 'Ethernet']);
const simProviderOptions = toOptions(['e& (Etisalat)', 'du', 'Other']);

const emptyConnection = {
    connection_type: null, wifi_id: '', wifi_provider: '', mac_address: '',
    sim_provider: null, sim_number: '', sim_iccid: '', imei: '',
};

const CONNECTION_FIELDS = {
    WiFi: [
        { key: 'wifi_id', label: 'WiFi ID', maxLength: 100 },
        { key: 'wifi_provider', label: 'WiFi Provider', maxLength: 100 },
        { key: 'mac_address', label: 'MAC Address', maxLength: 50 },
    ],
    Sim: [
        { key: 'sim_provider', label: 'SIM Provider', options: simProviderOptions },
        { key: 'sim_number', label: 'SIM Number', maxLength: 30 },
        { key: 'sim_iccid', label: 'SIM ICCID', maxLength: 30 },
        { key: 'imei', label: 'IMEI', maxLength: 20 },
    ],
    Ethernet: [{ key: 'mac_address', label: 'MAC Address', maxLength: 50 }],
};

const LIMIT_KEYS = [
    'unit_price', 'per_session_kwh_limit', 'per_session_time_limit',
    'overstay_starts_in', 'overstay_charge_per_min',
    'free_access_overstay_starts_in', 'free_access_overstay_charge_per_min',
    'kw_limit', 'time_limit',
];
const emptyLimits = Object.fromEntries(LIMIT_KEYS.map((key) => [key, '']));

let sensorSeq = 0;
const createSensor = () => ({
    key: `sensor-${++sensorSeq}`, iot_type: null, device_id: '', installation_date: '', ...emptyConnection,
});

const isFilledSensor = (s) => Boolean(s.iot_type || s.device_id.trim() || s.installation_date || s.connection_type);

const toNumber = (value) => (value === '' || value == null ? null : Number(value));

const readConnection = (data = {}) => {
    const type = data.connection_type || ((data.sim_iccid || data.imei) ? 'Sim' : '');
    return {
        connection_type: findSelectOption(connectionTypeOptions, type),
        wifi_id: data.wifi_id ?? '',
        wifi_provider: data.wifi_provider ?? '',
        mac_address: data.mac_address ?? '',
        sim_provider: findSelectOption(simProviderOptions, data.sim_provider),
        sim_number: data.sim_number ?? '',
        sim_iccid: data.sim_iccid ?? '',
        imei: data.imei ?? '',
    };
};

const connectionPayload = (connection) => {
    const type = connection.connection_type?.value || null;
    const allowed = (CONNECTION_FIELDS[type] || []).map((field) => field.key);
    const payload = { connection_type: type };
    Object.keys(emptyConnection).forEach((key) => {
        if (key === 'connection_type') return;
        const raw = connection[key];
        const value = String((raw && typeof raw === 'object' ? raw.value : raw) ?? '').trim();
        payload[key] = allowed.includes(key) && value ? value : null;
    });
    return payload;
};

/** Pricing, free access, connectivity and IoT sensor state shared by add/edit charger. */
export const useChargerExtraFields = (setErrors, { startWithSensor = true } = {}) => {
    const [limits, setLimits] = useState(emptyLimits);
    const [connection, setConnection] = useState(emptyConnection);
    const [sensors, setSensors] = useState(() => (startWithSensor ? [createSensor()] : []));

    const setLimit = (key, value) => {
        setLimits((prev) => ({ ...prev, [key]: value }));
        setErrors((prev) => ({ ...prev, [key]: '' }));
    };

    const hydrate = (data = {}) => {
        const isPaid = String(data.charging_type || '').toLowerCase() === 'paid';
        const next = Object.fromEntries(LIMIT_KEYS.map((key) => [key, trimNumber(data[key])]));
        if (isPaid) {
            next.free_access_overstay_starts_in ||= next.overstay_starts_in;
            next.free_access_overstay_charge_per_min ||= next.overstay_charge_per_min;
            next.overstay_starts_in = '';
            next.overstay_charge_per_min = '';
        }
        setLimits(next);
        setConnection(readConnection(data));

        let saved = Array.isArray(data.iot_sensors) ? data.iot_sensors : [];
        if (!saved.length && (data.iot_type || data.iot_device_id)) {
            saved = [{ iot_type: data.iot_type, device_id: data.iot_device_id, installation_date: data.iot_installation_date }];
        }
        setSensors(saved.map((item) => ({
            ...createSensor(),
            ...readConnection(item),
            iot_type: findSelectOption(iotTypeOptions, item.iot_type),
            device_id: item.device_id ?? '',
            installation_date: installationDateToApi(String(item.installation_date ?? '').slice(0, 10)) || '',
        })));
    };

    const validate = (chargingType) => {
        const errors = {};
        const check = (key, label, { required = false, positive = false } = {}) => {
            const value = limits[key];
            if (value === '') {
                if (required) errors[key] = `${label} is required.`;
                return;
            }
            const num = Number(value);
            if (!Number.isFinite(num) || num < 0 || (positive && num <= 0)) {
                errors[key] = positive ? `${label} must be greater than 0.` : `${label} is invalid.`;
            }
        };

        if (chargingType === 'Paid') {
            check('unit_price', 'Unit Price per kW', { required: true });
            check('per_session_kwh_limit', 'Per Session kWh Limit', { positive: true });
            check('per_session_time_limit', 'Per Session Time Limit', { positive: true });
        }
        if (chargingType === 'Free') {
            check('overstay_starts_in', 'Overstay Starts In', { required: true });
            check('overstay_charge_per_min', 'Overstay Charge per Min', { required: true });
        }
        // On paid chargers the free access overstay is the only overstay setting.
        const freeAccessRequired = chargingType === 'Paid';
        check('free_access_overstay_starts_in', 'Overstay Starts In', { required: freeAccessRequired });
        check('free_access_overstay_charge_per_min', 'Overstay Charge per Min', { required: freeAccessRequired });
        check('kw_limit', 'Per Session kWh Limit', { positive: true });
        check('time_limit', 'Per Session Time Limit', { positive: true });

        sensors.filter(isFilledSensor).forEach((sensor) => {
            if (!sensor.iot_type) errors[`${sensor.key}-iot_type`] = 'Sensor Type is required.';
            if (!sensor.device_id.trim()) errors[`${sensor.key}-device_id`] = 'Device ID is required.';
        });
        return errors;
    };

    const buildPayload = (chargingType) => {
        const isPaid = chargingType === 'Paid';
        const iotSensors = sensors.filter(isFilledSensor).map((sensor) => ({
            iot_type: sensor.iot_type?.value || '',
            device_id: sensor.device_id.trim(),
            installation_date: sensor.installation_date || null,
            ...connectionPayload(sensor),
        }));
        return {
            unit_price: isPaid ? toNumber(limits.unit_price) : null,
            per_session_kwh_limit: isPaid ? toNumber(limits.per_session_kwh_limit) : null,
            per_session_time_limit: isPaid ? toNumber(limits.per_session_time_limit) : null,
            overstay_starts_in: toNumber(isPaid ? limits.free_access_overstay_starts_in : limits.overstay_starts_in),
            overstay_charge_per_min: toNumber(isPaid ? limits.free_access_overstay_charge_per_min : limits.overstay_charge_per_min),
            free_access_overstay_starts_in: toNumber(limits.free_access_overstay_starts_in),
            free_access_overstay_charge_per_min: toNumber(limits.free_access_overstay_charge_per_min),
            kw_limit: toNumber(limits.kw_limit),
            time_limit: toNumber(limits.time_limit),
            ...connectionPayload(connection),
            iot_type: iotSensors[0]?.iot_type || null,
            iot_device_id: iotSensors[0]?.device_id || null,
            iot_installation_date: iotSensors[0]?.installation_date || null,
            iot_sensors: iotSensors,
        };
    };

    const updateSensor = (key, changes) => {
        setSensors((prev) => prev.map((s) => (s.key === key ? { ...s, ...changes } : s)));
        setErrors((prev) => ({
            ...prev, ...Object.fromEntries(Object.keys(changes).map((field) => [`${key}-${field}`, ''])),
        }));
    };

    return {
        limits, setLimit, connection, setConnection, sensors, setSensors, updateSensor,
        hydrate, validate, buildPayload,
    };
};

const LimitField = ({ extra, errors, name, decimals = 2, ...props }) => (
    <TextField
        id={name}
        decimal
        decimals={decimals}
        maxLength={10}
        value={extra.limits[name]}
        error={errors[name]}
        onChange={(value) => extra.setLimit(name, value)}
        {...props}
    />
);

/** Charging type, its dependent pricing fields, and charging mode. */
export const ChargerPricingFields = ({ extra, errors, chargingType, typeField, modeField }) => {
    const field = (props) => <LimitField extra={extra} errors={errors} {...props} />;
    return (
        <FieldGrid>
            {typeField}
            {chargingType === 'Paid' && (
                <>
                    {field({ name: 'unit_price', label: 'Unit Price per kW', unit: 'AED / kW', decimals: 4 })}
                    {field({ name: 'per_session_kwh_limit', label: 'Per Session kWh Limit', placeholder: 'e.g. 10', unit: 'kWh', decimals: 3 })}
                    {field({ name: 'per_session_time_limit', label: 'Per Session Time Limit', placeholder: 'e.g. 40', unit: 'min' })}
                </>
            )}
            {chargingType === 'Free' && (
                <>
                    {field({ name: 'overstay_starts_in', label: 'Overstay Starts In', placeholder: 'Overstay Starts In (minutes)', unit: 'min' })}
                    {field({ name: 'overstay_charge_per_min', label: 'Overstay Charge per Min', unit: 'AED', decimals: 4 })}
                </>
            )}
            {modeField}
        </FieldGrid>
    );
};

export const FreeAccessSection = ({ extra, errors }) => {
    const field = (props) => <LimitField extra={extra} errors={errors} {...props} />;
    return (
        <div className={styles.formSectionBlock}>
            <div className={styles.formSectionHeading}>Free Access User Details</div>
            <FieldGrid>
                {field({ name: 'free_access_overstay_starts_in', label: 'Overstay Starts In', placeholder: 'Overstay Starts In (minutes)', unit: 'min' })}
                {field({ name: 'free_access_overstay_charge_per_min', label: 'Overstay Charge per Min', unit: 'AED', decimals: 4 })}
                {field({ name: 'kw_limit', label: 'Per Session kWh Limit', placeholder: 'e.g. 10', unit: 'kWh', decimals: 3, hint: 'Charging stops when a session reaches this energy' })}
                {field({ name: 'time_limit', label: 'Per Session Time Limit', placeholder: 'e.g. 40', unit: 'min', hint: 'Charging stops when a session reaches this time' })}
            </FieldGrid>
        </div>
    );
};

const ConnectionFields = ({ prefix, value, onChange }) => (
    <>
        <SelectField
            id={`${prefix}connection_type`}
            label="Connection"
            placeholder="Select Connection Type"
            options={connectionTypeOptions}
            value={value.connection_type}
            onChange={(option) => onChange({ ...emptyConnection, connection_type: option })}
        />
        {(CONNECTION_FIELDS[value.connection_type?.value] || []).map(({ key, options, ...props }) => (options ? (
            <SelectField
                key={key}
                id={`${prefix}${key}`}
                {...props}
                options={options}
                value={value[key]}
                onChange={(option) => onChange({ [key]: option })}
            />
        ) : (
            <TextField
                key={key}
                id={`${prefix}${key}`}
                {...props}
                value={value[key]}
                onChange={(text) => onChange({ [key]: text })}
            />
        )))}
    </>
);

export const ChargerConnectivitySections = ({ extra, errors }) => {
    const { connection, setConnection, sensors, setSensors, updateSensor } = extra;
    return (
        <>
            <div className={styles.formSectionBlock}>
                <div className={styles.formSectionHeading}>Charger Connectivity</div>
                <FieldGrid>
                    <ConnectionFields
                        prefix=""
                        value={connection}
                        onChange={(changes) => setConnection((prev) => ({ ...prev, ...changes }))}
                    />
                </FieldGrid>
            </div>

            <div className={styles.formSectionBlock}>
                <div className={styles.sectionHeadingRow}>
                    <div className={styles.formSectionHeading}>IoT Sensors</div>
                    <AddEntryButton
                        label="Add Sensor"
                        onClick={() => {
                            const sensor = createSensor();
                            setSensors((prev) => [...prev, sensor]);
                        }}
                    />
                </div>
                {sensors.length === 0 && (
                    <p className={localStyles.hint}>No sensors added. Use Add Sensor to add an occupancy or metering sensor.</p>
                )}
                {sensors.map((sensor, index) => (
                    <EntryBlock
                        key={sensor.key}
                        title={`Sensor ${index + 1}`}
                        removeLabel="Remove sensor"
                        onRemove={() => setSensors((prev) => prev.filter((s) => s.key !== sensor.key))}
                    >
                        <FieldGrid>
                            <SelectField
                                id={`${sensor.key}-iot_type`}
                                label="Sensor Type"
                                options={iotTypeOptions}
                                value={sensor.iot_type}
                                error={errors[`${sensor.key}-iot_type`]}
                                onChange={(option) => updateSensor(sensor.key, { iot_type: option })}
                            />
                            <TextField
                                id={`${sensor.key}-device_id`}
                                label="Device ID"
                                maxLength={100}
                                value={sensor.device_id}
                                error={errors[`${sensor.key}-device_id`]}
                                onChange={(text) => updateSensor(sensor.key, { device_id: text })}
                            />
                            <TextField
                                id={`${sensor.key}-installation_date`}
                                label="Installation Date"
                                type="date"
                                value={sensor.installation_date}
                                onChange={(text) => updateSensor(sensor.key, { installation_date: text })}
                            />
                            <ConnectionFields
                                prefix={`${sensor.key}-`}
                                value={sensor}
                                onChange={(changes) => updateSensor(sensor.key, changes)}
                            />
                        </FieldGrid>
                    </EntryBlock>
                ))}
            </div>
        </>
    );
};
