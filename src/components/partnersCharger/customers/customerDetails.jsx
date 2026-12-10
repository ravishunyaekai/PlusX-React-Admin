import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { postRequestWithToken } from '../../../api/Requests';
import { toast, ToastContainer } from 'react-toastify';
import styles from '../stations/station.module.css';
import BookingDetailsHeader from '../../SharedComponent/Details/BookingDetails/BookingDetailsHeader';
import BookingLeftDetails from '../../SharedComponent/BookingDetails/BookingLeftDetails.jsx';
import bookingStyles from '../../SharedComponent/BookingDetails/bookingdetails.module.css';
import { getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
import DetailsVehicleList from '../../SharedComponent/Details/DetailsVehicleList';
import 'react-toastify/dist/ReactToastify.css';

const display = (value) => (value == null || value === '' ? '—' : value);

const displayAmount = (value) => {
    if (value == null || value === '') return '—';
    const numberValue = Number(value);
    return Number.isFinite(numberValue) ? String(numberValue) : display(value);
};

const parseList = (value) => {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string' && value.trim()) {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return value.split(',').map((item) => item.trim()).filter(Boolean);
        }
    }
    return [];
};

const mapVehicles = (data = {}) => {
    const vehicles = parseList(data.vehicles || data.vehicle_list);
    return vehicles
        .filter((vehicle) => vehicle && typeof vehicle === 'object')
        .map((vehicle) => ({
            ...vehicle,
            vehicle_code : vehicle.vehicle_code || vehicle.plate_code,
            vehicle_number : vehicle.vehicle_number || vehicle.plate_number,
            emirates : vehicle.emirates || vehicle.vehicle_emirates,
        }));
};

const CustomerDetails = () => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const { customerId } = useParams();
    const [customer, setCustomer] = useState(null);

    useEffect(() => {
        if (!userDetails || !userDetails.access_token) {
            navigate('/login');
            return;
        }
        if (!customerId) return;
        postRequestWithToken('partner-customer-details', {
            userId      : userDetails?.user_id,
            email       : userDetails?.email,
            customer_id : String(customerId).trim(),
        }, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok) {
                setCustomer(response?.data || {});
            } else {
                toast(getBackendErrorMessage(response), { type: 'error' });
            }
        });
    }, [customerId]);

    const data = customer || {};
    const chargers = parseList(data.chargers || data.charger_ids || data.charger_list);
    const chargerLabel = chargers.map((item) => (
        typeof item === 'string' ? item : (item.charger_id || item.label || item.value || '')
    )).filter(Boolean).join(', ');
    const vehicleList = mapVehicles(data);

    const mobile = [data.country_code, data.mobile_number || data.contact_number]
        .filter(Boolean)
        .join(' ');

    return (
        <div className="main-container">
            <ToastContainer />
            <BookingDetailsHeader
                type="partnerCharger"
                titles={{
                    customer_id   : 'Customer ID',
                    customer_name : 'Customer Name',
                    mobile        : 'Mobile Number',
                    email         : 'Email Address',
                }}
                content={{
                    customer_id   : display(data.customer_id),
                    customer_name : display(data.customer_name || data.name),
                    mobile        : display(mobile),
                    email         : display(data.email || data.customer_email),
                }}
            />
            <div className={styles.bookingLeftContainer}>
                <BookingLeftDetails
                    titles={{
                        emirates : 'Emirates',
                        address  : 'Address',
                        station  : 'Station',
                    }}
                    content={{
                        emirates : display(data.emirates || data.state_emirate),
                        address  : display(data.address),
                        station  : display(data.station_name || data.station_id),
                    }}
                    sectionTitles2={{
                        chargers : 'Chargers',
                    }}
                    sectionContent2={{
                        chargers : display(chargerLabel),
                    }}
                />
                <DetailsVehicleList vehicleList={vehicleList} />
                <div className={bookingStyles.bookingStatusContainer}>
                    <div className={`row ${bookingStyles.customRow}`}>
                        {[
                            ['monthly_session_allocation', 'Monthly Session Allocation', displayAmount(data.monthly_session_allocation)],
                            ['allocated_time', 'Allocated Time In Minute', displayAmount(data.allocated_time_minutes ?? data.allocated_time_in_minute ?? data.allocated_time)],
                            ['kwh_allocation', 'kWh Allocation/Month', displayAmount(data.kwh_allocation_per_month ?? data.kwh_allocation_month ?? data.kwh_allocated)],
                            // ['extra_charge', 'Extra Charge/Min Over Allocated Time (AED)', displayAmount(data.extra_charge_per_min_aed ?? data.extra_charge_per_min ?? data.extra_charge)],
                        ].map(([key, label, value]) => (
                            <div className={`${bookingStyles.detailItem} col-xl-4 col-md-6 col-12`} key={key}>
                                <span className={bookingStyles.label}>{label}</span>
                                <span className={bookingStyles.value}>{value}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CustomerDetails;
