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

const TAB_SECTIONS = {
    chargers    : 'chargerList',
    sessions    : 'sessionList',
    customers   : 'customerList',
    maintenance : 'maintenance',
    valet       : 'valetCharging',
};

const BookingDetailsButtons = ({ stationId }) => {
    const [searchParams] = useSearchParams();
    const requestedTab = searchParams.get('tab');
    const requestedSection = Object.prototype.hasOwnProperty.call(TAB_SECTIONS, requestedTab)
        ? TAB_SECTIONS[requestedTab]
        : '';
    const [activeSection, setActiveSection] = useState(requestedSection || 'chargerList');

    useEffect(() => {
        if (requestedSection) setActiveSection(requestedSection);
    }, [requestedSection, stationId]);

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
                    <span>Sessions</span>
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
                    className={`${styles.iconButton} ${activeSection === 'maintenance' ? styles.active : ''
                        }`}
                    onClick={() => setActiveSection('maintenance')}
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
