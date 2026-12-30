import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import styles from './charger.module.css';
import detailStyles from '../../SharedComponent/Details/details.module.css';
import Eye from '../../../assets/images/ViewEye.svg';
import BookingDetailsHeader from '../../SharedComponent/Details/BookingDetails/BookingDetailsHeader.jsx';
import DetailsCard from '../../SharedComponent/BookingDetails/CardDetails.jsx';
import PartnerChargingSession from '../../SharedComponent/Details/PartnerChargingSession.jsx';
import Loader from '../../SharedComponent/Loader/Loader';
import { postRequestWithToken } from '../../../api/Requests.js';
import { getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
import {
    buildPartnerChargerSessionHistoryRequest,
    installationDateFromApi,
    mapPartnerChargerDetailsHeaderContent,
    mapPartnerChargerSessionHistoryRows,
    pickPartnerChargerLiveSession,
    readPartnerChargerDetails,
} from '../../../utils/partnerChargerFormHelpers';
import 'react-toastify/dist/ReactToastify.css';

const display = (value) => (value == null || value === '' ? '—' : value);

const parseCustomerList = (value) => {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string' && value.trim()) {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    return [];
};

const chargerIdsOnCustomer = (row = {}) => {
    const ids = [];
    parseCustomerList(row.charger_ids).forEach((item) => {
        if (item != null && item !== '') ids.push(String(item));
    });
    parseCustomerList(row.chargers).forEach((item) => {
        const id = typeof item === 'string' ? item : item?.charger_id;
        if (id != null && id !== '') ids.push(String(id));
    });
    if (row.charger_id != null && row.charger_id !== '') ids.push(String(row.charger_id));
    return ids;
};

const customersForCharger = (rows, chargerId) => {
    const target = String(chargerId);
    const hasChargerIds = rows.some((row) => chargerIdsOnCustomer(row).length > 0);
    if (!hasChargerIds) return rows;
    return rows.filter((row) => chargerIdsOnCustomer(row).includes(target));
};

const normalizeCustomer = (row = {}) => ({
    customer_id   : row.customer_id ?? row.id ?? '',
    customer_name : row.customer_name ?? row.name ?? '',
    mobile        : [row.country_code, row.mobile_number ?? row.contact_number].filter(Boolean).join(' '),
    email         : row.email ?? row.customer_email ?? '',
    station       : row.station_name ?? row.station_id ?? '',
});

const formatMetric = (value, unit) => {
    if (value == null || value === '') return '—';
    return `${value} ${unit}`.trim();
};

const ChargerDetails = () => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const { chargerId } = useParams();
    const navigate = useNavigate();
    const [details, setDetails] = useState(null);
    const [sessionRows, setSessionRows] = useState([]);
    const [totalSessions, setTotalSessions] = useState(0);
    const [liveMetrics, setLiveMetrics] = useState(null);
    const [customers, setCustomers] = useState([]);
    const [customerCount, setCustomerCount] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!userDetails?.access_token) {
            navigate('/login');
            return;
        }
        if (!chargerId) {
            return;
        }

        const userId = userDetails.user_id;
        const email = userDetails.email;
        let cancelled = false;

        const fetchSessionHistory = () => {
            const payload = buildPartnerChargerSessionHistoryRequest(
                { user_id: userId, email },
                chargerId,
                1
            );
            postRequestWithToken('partner-session-list', payload, (response) => {
                if (cancelled) return;
                const ok = response.code === 200 || Number(response.status) === 1;
                if (!ok) {
                    return;
                }
                const rows = Array.isArray(response.data) ? response.data : [];
                const forCharger = mapPartnerChargerSessionHistoryRows(rows, chargerId);
                setSessionRows(forCharger);
                setTotalSessions(Number(response.total) || forCharger.length);

                const liveSession = pickPartnerChargerLiveSession(rows);
                setLiveMetrics(
                    liveSession
                        ? { duration: liveSession.duration ?? '' }
                        : null
                );
            });
        };

        setLoading(true);
        setDetails(null);
        setSessionRows([]);
        setTotalSessions(0);
        setLiveMetrics(null);
        setCustomers([]);
        setCustomerCount(0);

        const fetchCustomers = (page, collected = []) => {
            postRequestWithToken('partner-customer-list', {
                userId     : userId,
                email,
                charger_id : chargerId,
                page_no    : page,
            }, (response) => {
                if (cancelled) return;
                const ok = response.code === 200 || Number(response.status) === 1;
                if (!ok) return;
                const rows = Array.isArray(response.data) ? response.data : [];
                if (!rows.length && page === 1) return;
                const totalPage = Number(response.total_page || response.total_pages || 1);
                const next = collected.concat(rows);
                if (page < totalPage && page < 20) {
                    fetchCustomers(page + 1, next);
                    return;
                }
                const matched = customersForCharger(next, chargerId);
                const serverFiltered = matched.length === next.length;
                setCustomers(matched.map(normalizeCustomer));
                setCustomerCount(serverFiltered
                    ? (Number(response.total ?? response.total_count) || matched.length)
                    : matched.length);
            });
        };

        postRequestWithToken(
            'partner-charger-details',
            { userId, email, charger_id: chargerId },
            (response) => {
                if (cancelled) return;
                const ok = response.code === 200 || Number(response.status) === 1;
                if (ok) {
                    const data = response?.data || {};
                    setDetails(data);
                    const embedded = parseCustomerList(data.customers || data.customer_list || data.assigned_customers);
                    if (embedded.length) {
                        const matched = customersForCharger(embedded, chargerId);
                        setCustomers(matched.map(normalizeCustomer));
                        setCustomerCount(matched.length);
                    }
                    fetchSessionHistory();
                    fetchCustomers(1);
                } else {
                    toast(getBackendErrorMessage(response), { type: 'error' });
                    setDetails(null);
                }
                setLoading(false);
            }
        );

        return () => {
            cancelled = true;
        };
    }, [chargerId, navigate]);

    const fields = readPartnerChargerDetails(details || {});
    const isPaid = String(fields.chargingType ?? '').trim().toLowerCase() === 'paid';
    const hasIot = String(fields.iotType ?? '').trim() !== '';
    const connection = String(fields.connectionType ?? '').trim().toLowerCase();
    const isWifi = connection === 'wifi';
    const isSim = connection === 'sim';
    const isEthernet = connection === 'ethernet';

    const topHeaderTitles = {
        charger_id         : 'Charger ID',
        station            : 'Station',
        admin_status       : 'Charger Status',
        charging_type      : 'Charging Type',
        ...(isPaid ? { unit_price: 'Unit Price' } : {}),
        overstay_starts_in : 'Overstay Starts In',
        overstay_charge_per_min : 'Overstay Charge per Min',
        charging_mode      : 'Charging Mode',
        latitude           : 'Latitude',
        longitude          : 'Longitude',
        max_output_voltage : 'Maximum Output Voltage (V)',
    };

    const topHeaderContent = mapPartnerChargerDetailsHeaderContent(fields, display);

    const generalTitles = {
        rated_power    : 'Rated Power (kW)',
        manufacturer   : 'Manufacturer',
        model          : 'Model',
        serial_number  : 'Serial Number',
        charger_type   : 'Charger Type',
        connector_type : 'Connector Type',
        no_of_guns     : 'Number of Guns',
        input_supply   : 'Input Supply',
    };

    const generalContent = {
        rated_power    : display(fields.ratedPower),
        manufacturer   : display(fields.manufacturer),
        model          : display(fields.model),
        serial_number  : display(fields.serialNumber),
        charger_type   : display(fields.chargerType),
        connector_type : display(fields.connectorType),
        no_of_guns     : display(fields.noOfConnector),
        input_supply   : display(fields.inputSupply),
    };

    const iotTitles = {
        iot_type : 'IoT Type',
        ...(hasIot ? { device_id: 'Device ID', iot_installation_date: 'Installation Date' } : {}),
    };

    const iotContent = {
        iot_type : display(fields.iotType),
        ...(hasIot ? {
            device_id             : display(fields.deviceId),
            iot_installation_date : installationDateFromApi(fields.iotInstDate) || '—',
        } : {}),
    };

    const connectionTitles = {
        connection : 'Connection',
        ...(isWifi ? { wifi_id: 'WiFi ID', wifi_provider: 'WiFi Provider', mac_address: 'MAC Address' } : {}),
        ...(isSim ? { sim_iccid: 'SIM ICCID', imei: 'IMEI' } : {}),
        ...(isEthernet ? { mac_address: 'MAC Address' } : {}),
    };

    const connectionContent = {
        connection : display(fields.connectionType),
        ...(isWifi ? {
            wifi_id       : display(fields.wifiId),
            wifi_provider : display(fields.wifiProvide),
            mac_address   : display(fields.macAddress),
        } : {}),
        ...(isSim ? {
            sim_iccid : display(fields.sim),
            imei      : display(fields.imei),
        } : {}),
        ...(isEthernet ? { mac_address: display(fields.macAddress) } : {}),
    };

    const installationTitles = {
        installation_date : 'Installation Date',
        installed_by      : 'Installed By',
    };

    const installationContent = {
        installation_date : installationDateFromApi(fields.installationDate) || '—',
        installed_by      : display(fields.installedBy),
    };

    const metricTitles = {
        voltage          : 'Voltage',
        current          : 'Current',
        energy           : 'Energy (Session)',
        session_duration : 'Session Duration',
    };

    const metricContent = {
        voltage          : formatMetric(liveMetrics?.voltage, 'V'),
        current          : formatMetric(liveMetrics?.current, 'A'),
        energy           : liveMetrics?.energy_kwh != null ? `${liveMetrics.energy_kwh} kWh` : '—',
        session_duration : liveMetrics?.duration || '—',
    };

    const customerHeaders = ['Customer ID', 'Customer Name', 'Mobile Number', 'Email', 'Station', 'Action'];

    const sessionHeaders = [
        'Session ID',
        'Start Date & Time',
        'End Date & Time',
        'Duration',
        'Energy (kWh)',
        'Status',
        'Action',
    ];

    if (loading && !details) {
        return (
            <div className="main-container">
                <Loader />
            </div>
        );
    }

    return (
        <div className="main-container">
            <ToastContainer />
            <BookingDetailsHeader
                titles={topHeaderTitles}
                content={topHeaderContent}
                type="partnerCharger"
            />
            <div className={styles.bookingLeftContainer}>
                <DetailsCard heading="General Information" titles={generalTitles} content={generalContent} />
                <DetailsCard heading="IoT" titles={iotTitles} content={iotContent} />
                <DetailsCard heading="Connecting Details" titles={connectionTitles} content={connectionContent} />
                <DetailsCard heading="Installation Details" titles={installationTitles} content={installationContent} />
                <div className={detailStyles.addressListContainer}>
                    <div className={detailStyles.bookingHeadCard}>
                        <div className={detailStyles.bookingHeadCardNumber}>{customerCount}</div>
                        <div className={detailStyles.bookingHeadCardText}>Customers</div>
                    </div>
                    <table className={`table ${detailStyles.customTable}`}>
                        <thead>
                            <tr>
                                {customerHeaders.map((header) => (
                                    <th key={header}>{header}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {customers.length > 0 ? (
                                customers.map((customer) => (
                                    <tr key={customer.customer_id || customer.email}>
                                        <td>{display(customer.customer_id)}</td>
                                        <td>{display(customer.customer_name)}</td>
                                        <td>{display(customer.mobile)}</td>
                                        <td>{display(customer.email)}</td>
                                        <td>{display(customer.station)}</td>
                                        <td>
                                            <div className={detailStyles.editContent}>
                                                <img
                                                    src={Eye}
                                                    alt="View customer"
                                                    onClick={() => customer.customer_id && navigate(`/partners/customer-details/${customer.customer_id}`)}
                                                    style={{ cursor: 'pointer' }}
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={customerHeaders.length} className={detailStyles.noData}>
                                        No data available
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <BookingDetailsHeader
                    titles={metricTitles}
                    content={metricContent}
                    type="partnersSession"
                />
                <PartnerChargingSession
                    title="Total Charging Sessions"
                    count={totalSessions}
                    headers={sessionHeaders}
                    bookingData={sessionRows}
                    chargerId={chargerId}
                />
            </div>
        </div>
    );
};

export default ChargerDetails;