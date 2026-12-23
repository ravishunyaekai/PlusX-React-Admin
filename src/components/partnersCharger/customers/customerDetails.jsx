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
import DetailsCard from '../../SharedComponent/BookingDetails/CardDetails.jsx';
import StationCard from '../../SharedComponent/BookingDetails/StationCard.jsx';
// import PartnerInvoiceList from "../components/partnersCharger/invoices/invoiceList.jsx";
import PartnerInvoiceList from "../invoices/invoiceList.jsx";
// import StationInvoiceList from './StationInvoiceList';
import StationInvoiceList from '../../SharedComponent/BookingDetails/StationInvoiceList.jsx';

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

    const sectionHeading1 = 'Customer Details';
    const sectionTitles1 = {
        emirates : 'Emirates',
        station  : 'Station',
        chargers : 'Chargers',
        address  : 'Address',
    };
    const sectionContent1 = {
        emirates : display(data.emirates || data.state_emirate),
        station  : display(data.station_name || data.station_id),
        chargers : display(chargerLabel),
        address  : display(data.address),
    };

    const vehicleTitles = {
        make     : 'Vehicle Make',
        model    : 'Vehicle Model',
        code     : 'Vehicle Code',
        number   : 'Vehicle Number',
        emirates : 'Emirates',
    };
    const vehicleCards = vehicleList.map((vehicle, index) => ({
        key     : vehicle.vehicle_id || index,
        heading : vehicleList.length > 1 ? `Vehicle ${index + 1}` : 'Vehicle Details',
        content : {
            make     : display(vehicle.vehicle_make),
            model    : display(vehicle.vehicle_model),
            code     : display(vehicle.vehicle_code),
            number   : display(vehicle.vehicle_number),
            emirates : display(vehicle.emirates),
        },
    }));

    // const allocationHeading = 'Stations & Allocations';
    // const allocationTitles = {
    //     chargers   : 'Chargers',
    //     sessions   : 'Sessions / Month',
    //     minutes    : 'Min / Session',
    //     kwh        : 'kWh / Month',
    //     timeLimit  : 'Per Session Time Limit',
    //     kwhLimit   : 'Per Session kWh Limit',
    //     validUntil : 'Valid Until',
    // };

    // const allocationStations = (data.stations || []).map((item) => ({
    //     id      : item.station_id,
    //     name    : item.station_name,
    //     code    : item.station_id,
    //     status  : item.status,          // 'Active' or 'Expired'
    //     content : {
    //         chargers   : item.chargers,  // text, e.g. 'CH-01, CH-02'
    //         sessions   : item.sessions_per_month,
    //         minutes    : item.min_per_session,
    //         kwh        : item.kwh_per_month,
    //         timeLimit  : item.session_time_limit,
    //         kwhLimit   : item.session_kwh_limit,
    //         validUntil : item.valid_until,
    //     },
    // }));

    const allocationTitles = {
    chargers   : 'Chargers',
    sessions   : 'Sessions / Month',
    minutes    : 'Min / Session',
    kwh        : 'kWh / Month',
    timeLimit  : 'Per Session Time Limit',
    kwhLimit   : 'Per Session kWh Limit',
    validUntil : 'Valid Until',
};

const dummyStations = [
    {
        id      : 'ST-07',
        name    : 'DIFC Gate Avenue Station',
        code    : 'ST-07',
        status  : 'Active',
        content : {
            chargers   : 'DIFC-CH-01, DIFC-CH-02',
            sessions   : 10,
            minutes    : 120,
            kwh        : '40 kWh',
            timeLimit  : '120 min',
            kwhLimit   : '15 kWh',
            validUntil : '31 Mar 2027',
        },
    },
    {
        id      : 'ST-03',
        name    : 'Dubai Marina Charging Hub',
        code    : 'ST-03',
        status  : 'Active',
        content : {
            chargers   : 'CH-04',
            sessions   : 8,
            minutes    : 90,
            kwh        : '30 kWh',
            timeLimit  : '90 min',
            kwhLimit   : '12 kWh',
            validUntil : '30 Jun 2027',
        },
    },
    {
        id      : 'ST-05',
        name    : 'Business Bay Charge Point',
        code    : 'ST-05',
        status  : 'Expired',
        content : {
            chargers   : 'All chargers',
            sessions   : 4,
            minutes    : 60,
            kwh        : '20 kWh',
            timeLimit  : '60 min',
            kwhLimit   : '10 kWh',
            validUntil : '30 Nov 2026',
        },
    },
];

    return (
        <>
        {/* <div className="main-container">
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
        </div> */}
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
            
            <div className={styles.newBookingContainer}>
                <div className="row">
                    <div className="col-xl-6">
                        {/* <DetailsCard
                            heading="Customer Details"
                            titles={{
                                customer_name : 'Customer Name',
                                mobile        : 'Mobile Number',
                                email         : 'Email Address',
                                emirates : 'Emirates',
                                // station  : 'Station',
                                // chargers : 'Chargers',
                                address  : 'Address',
                            }}
                            content={{
                                customer_name : display(data.customer_name || data.name),
                                mobile        : display(mobile),
                                email         : display(data.email || data.customer_email),
                                emirates : display(data.emirates || data.state_emirate),
                                // station  : display(data.station_name || data.station_id),
                                // chargers : display(chargerLabel),
                                address  : display(data.address),
                            }}
                        /> */}
                        <DetailsCard
                            heading={sectionHeading1}
                            titles={sectionTitles1}
                            content={sectionContent1}
                        />
                    </div>
                    <div className="col-xl-6">
                        {/* {vehicleList.length === 0 ? (
                            <DetailsCard heading="Vehicle List">
                                <span>No data available</span>
                            </DetailsCard>
                        ) : (
                            vehicleList.map((vehicle, index) => (
                                <DetailsCard
                                    key={vehicle.vehicle_id || index}
                                    heading={vehicleList.length > 1 ? `Vehicle ${index + 1}` : 'Vehicle Details'}
                                    titles={{
                                        make     : 'Vehicle Make',
                                        model    : 'Vehicle Model',
                                        code     : 'Vehicle Code',
                                        number   : 'Vehicle Number',
                                        emirates : 'Emirates',
                                    }}
                                    content={{
                                        make     : display(vehicle.vehicle_make),
                                        model    : display(vehicle.vehicle_model),
                                        code     : display(vehicle.vehicle_code),
                                        number   : display(vehicle.vehicle_number),
                                        emirates : display(vehicle.emirates),
                                    }}
                                />
                            ))
                        )} */}
                         {vehicleCards.length === 0 ? (
                            <DetailsCard heading="Vehicle List">
                                <span>No data available</span>
                            </DetailsCard>
                        ) : (
                            vehicleCards.map((vehicle) => (
                                <DetailsCard
                                    key={vehicle.key}
                                    heading={vehicle.heading}
                                    titles={vehicleTitles}
                                    content={vehicle.content}
                                />
                            ))
                        )}
                    </div>
                </div>

                {/* <StationCard
                    heading={allocationHeading}
                    titles={allocationTitles}
                    stations={allocationStations}
                    onAssign={() => console.log('assign')}
                    onEdit={(station) => console.log('edit', station)}
                    onDelete={(station) => console.log('delete', station)}
                /> */}
                <StationCard
                    heading="Stations & Allocations"
                    titles={allocationTitles}
                    stations={dummyStations}
                    selectedId="ST-07"
                    onAssign={() => alert('Assign to Station')}
                    onEdit={(station) => alert(`Edit ${station.name}`)}
                    onDelete={(station) => alert(`Delete ${station.name}`)}
                />
            </div>

            <div className={styles.newBookingContainer}>
                <PartnerInvoiceList />,
                {/* <StationInvoiceList key={stationId} stationId={stationId} /> */}
            </div>
        </div>
        </>
    );
};

export default CustomerDetails;


// import { useEffect, useState } from 'react';
// import { useNavigate, useParams } from 'react-router-dom';
// import { postRequestWithToken } from '../../../api/Requests';
// import { toast, ToastContainer } from 'react-toastify';
// import styles from '../stations/station.module.css';
// import BookingDetailsHeader from '../../SharedComponent/Details/BookingDetails/BookingDetailsHeader';
// import BookingLeftDetails from '../../SharedComponent/BookingDetails/BookingLeftDetails.jsx';
// import bookingStyles from '../../SharedComponent/BookingDetails/bookingdetails.module.css';
// import { getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
// import DetailsVehicleList from '../../SharedComponent/Details/DetailsVehicleList';
// import 'react-toastify/dist/ReactToastify.css';

// const display = (value) => (value == null || value === '' ? '—' : value);

// const displayAmount = (value) => {
//     if (value == null || value === '') return '—';
//     const numberValue = Number(value);
//     return Number.isFinite(numberValue) ? String(numberValue) : display(value);
// };

// const parseList = (value) => {
//     if (Array.isArray(value)) return value;
//     if (typeof value === 'string' && value.trim()) {
//         try {
//             const parsed = JSON.parse(value);
//             return Array.isArray(parsed) ? parsed : [];
//         } catch {
//             return value.split(',').map((item) => item.trim()).filter(Boolean);
//         }
//     }
//     return [];
// };

// const mapVehicles = (data = {}) => {
//     const vehicles = parseList(data.vehicles || data.vehicle_list);
//     return vehicles
//         .filter((vehicle) => vehicle && typeof vehicle === 'object')
//         .map((vehicle) => ({
//             ...vehicle,
//             vehicle_code : vehicle.vehicle_code || vehicle.plate_code,
//             vehicle_number : vehicle.vehicle_number || vehicle.plate_number,
//             emirates : vehicle.emirates || vehicle.vehicle_emirates,
//         }));
// };

// const CustomerDetails = () => {
//     const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
//     const navigate = useNavigate();
//     const { customerId } = useParams();
//     const [customer, setCustomer] = useState(null);

//     useEffect(() => {
//         if (!userDetails || !userDetails.access_token) {
//             navigate('/login');
//             return;
//         }
//         if (!customerId) return;
//         postRequestWithToken('partner-customer-details', {
//             userId      : userDetails?.user_id,
//             email       : userDetails?.email,
//             customer_id : String(customerId).trim(),
//         }, (response) => {
//             const ok = response.code === 200 || Number(response.status) === 1;
//             if (ok) {
//                 setCustomer(response?.data || {});
//             } else {
//                 toast(getBackendErrorMessage(response), { type: 'error' });
//             }
//         });
//     }, [customerId]);

//     const data = customer || {};
//     const chargers = parseList(data.chargers || data.charger_ids || data.charger_list);
//     const chargerLabel = chargers.map((item) => (
//         typeof item === 'string' ? item : (item.charger_id || item.label || item.value || '')
//     )).filter(Boolean).join(', ');
//     const vehicleList = mapVehicles(data);

//     const mobile = [data.country_code, data.mobile_number || data.contact_number]
//         .filter(Boolean)
//         .join(' ');

//     return (
//         <div className="main-container">
//             <ToastContainer />
//             <BookingDetailsHeader
//                 type="partnerCharger"
//                 titles={{
//                     customer_id   : 'Customer ID',
//                     customer_name : 'Customer Name',
//                     mobile        : 'Mobile Number',
//                     email         : 'Email Address',
//                 }}
//                 content={{
//                     customer_id   : display(data.customer_id),
//                     customer_name : display(data.customer_name || data.name),
//                     mobile        : display(mobile),
//                     email         : display(data.email || data.customer_email),
//                 }}
//             />
//             <div className={styles.bookingLeftContainer}>
//                 <BookingLeftDetails
//                     titles={{
//                         emirates : 'Emirates',
//                         address  : 'Address',
//                         station  : 'Station',
//                     }}
//                     content={{
//                         emirates : display(data.emirates || data.state_emirate),
//                         address  : display(data.address),
//                         station  : display(data.station_name || data.station_id),
//                     }}
//                     sectionTitles2={{
//                         chargers : 'Chargers',
//                     }}
//                     sectionContent2={{
//                         chargers : display(chargerLabel),
//                     }}
//                 />
//                 <DetailsVehicleList vehicleList={vehicleList} />
//                 <div className={bookingStyles.bookingStatusContainer}>
//                     <div className={`row ${bookingStyles.customRow}`}>
//                         {[
//                             ['monthly_session_allocation', 'Monthly Session Allocation', displayAmount(data.monthly_session_allocation)],
//                             ['allocated_time', 'Allocated Time In Minute', displayAmount(data.allocated_time_minutes ?? data.allocated_time_in_minute ?? data.allocated_time)],
//                             ['kwh_allocation', 'kWh Allocation/Month', displayAmount(data.kwh_allocation_per_month ?? data.kwh_allocation_month ?? data.kwh_allocated)],
//                             // ['extra_charge', 'Extra Charge/Min Over Allocated Time (AED)', displayAmount(data.extra_charge_per_min_aed ?? data.extra_charge_per_min ?? data.extra_charge)],
//                         ].map(([key, label, value]) => (
//                             <div className={`${bookingStyles.detailItem} col-xl-4 col-md-6 col-12`} key={key}>
//                                 <span className={bookingStyles.label}>{label}</span>
//                                 <span className={bookingStyles.value}>{value}</span>
//                             </div>
//                         ))}
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default CustomerDetails;
