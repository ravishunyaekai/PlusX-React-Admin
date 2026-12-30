import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import styles from './bookingdetails.module.css';
import ChargerList from './StationChargerList';
import StationSessionList from './StationSessionList';
import StationCustomerList from './StationCustomerList';
import StationMaintenanceList from './StationMaintenanceList';
import StationValetChargingList from './StationValetChargingList';
import StationInvoiceList from './StationInvoiceList';
// import PODOutput from './PODOutput';
// import PODBatteryData from './PODBatteryData';

const BookingDetailsButtons = ({ stationId }) => {
    const [searchParams] = useSearchParams();
    const requestedTab = searchParams.get('tab');
    const [activeSection, setActiveSection] = useState(
        requestedTab === 'sessions' ? 'sessionList'
            : requestedTab === 'customers' ? 'customerList'
                : 'chargerList'
    );

    useEffect(() => {
        if (requestedTab === 'chargers') setActiveSection('chargerList');
        if (requestedTab === 'sessions') setActiveSection('sessionList');
        if (requestedTab === 'customers') setActiveSection('customerList');
    }, [requestedTab, stationId]);

    return (
        <>
        <div className={styles.partnerButtonContainer}>
            <span className={styles.brandMainHeading}>Other Details</span>
            <div className={styles.iconContainer}>
                <button
                    className={`${styles.iconButton} ${activeSection === 'chargerList' ? styles.active : ''
                        }`} onClick={() => setActiveSection('chargerList')} >
                    <span>Chargers</span>
                </button>
                <button
                    className={`${styles.iconButton} ${activeSection === 'sessionList' ? styles.active : ''}`}
                    onClick={() => setActiveSection('sessionList')}
                >
                    <span>Session</span>
                </button>
                {/* <button
                    className={`${styles.iconButton} ${activeSection === 'podOutputHistory' ? styles.active : ''}`}
                    onClick={() => setActiveSection('podOutputHistory')}
                >
                    <span>POD Output</span>
                </button> */}
                <button
                    className={`${styles.iconButton} ${activeSection === 'customerList' ? styles.active : ''
                        }`}
                    onClick={() => setActiveSection('customerList')}
                >
                    <span>Customers</span>
                </button>
                <button
                    className={`${styles.iconButton} ${activeSection === 'Maintenance' ? styles.active : ''
                        }`}
                    onClick={() => setActiveSection('Maintenance')}
                >
                    <span>Maintenance</span>
                </button>
                <button
                    className={`${styles.iconButton} ${activeSection === 'valetCharging' ? styles.active : ''
                        }`}
                    onClick={() => setActiveSection('valetCharging')}
                >
                    <span>Valet Charging</span>
                </button>
                {/* <button
                    className={`${styles.iconButton} ${activeSection === 'invoiceList' ? styles.active : ''}`}
                    onClick={() => setActiveSection('invoiceList')}
                >
                    <span>Invoices </span>
                </button> */}
                {/* <button
                    className={`${styles.iconButton} ${activeSection === 'podBatteryData' ? styles.active : ''}`}
                    onClick={() => setActiveSection('podBatteryData')}
                >
                    <span>Battery Data</span>
                </button> */}
            </div>
        </div>
        <div className={styles.sectionContent}>
            { activeSection === 'chargerList' && <ChargerList key={stationId} stationId={stationId} /> }
            { activeSection === 'sessionList' && <StationSessionList key={stationId} stationId={stationId} /> }
            { activeSection === 'customerList' && <StationCustomerList key={stationId} stationId={stationId} /> }
            { activeSection === 'maintenance' && <StationMaintenanceList key={stationId} stationId={stationId} /> }
            { activeSection === 'valetCharging' && <StationValetChargingList key={stationId} stationId={stationId} /> }
            {/* { activeSection === 'invoiceList' && <StationInvoiceList key={stationId} stationId={stationId} /> } */}
            {/* { activeSection === 'podOutputHistory' && <PODOutput podId={stationId} /> } */}
            {/* { activeSection === 'podBatteryData' && <PODBatteryData podId={stationId} deviceBatteryData={deviceBatteryData} /> } */}
        </div>
        </>
    );
};

export default BookingDetailsButtons;
