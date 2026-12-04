import { useState } from 'react';
import styles from './bookingdetails.module.css';
import ChargerList from './StationChargerList';
import StationSessionList from './StationSessionList';
import StationCustomerList from './StationCustomerList';
import StationInvoiceList from './StationInvoiceList';
// import PODOutput from './PODOutput';
// import PODBatteryData from './PODBatteryData';

const BookingDetailsButtons = ({ stationId, deviceBrandList, currentPage, totalPages, onPageChange, brandImagePath, deviceBatteryData }) => {
    const [activeSection, setActiveSection] = useState('chargerList');

    return (
        <div className={styles.brandButtonContainer}>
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
                    className={`${styles.iconButton} ${activeSection === 'invoiceList' ? styles.active : ''}`}
                    onClick={() => setActiveSection('invoiceList')}
                >
                    <span>Invoices </span>
                </button>
                {/* <button
                    className={`${styles.iconButton} ${activeSection === 'podBatteryData' ? styles.active : ''}`}
                    onClick={() => setActiveSection('podBatteryData')}
                >
                    <span>Battery Data</span>
                </button> */}
            </div>
            <div className={styles.sectionContent}>
                { activeSection === 'chargerList' &&
                    <ChargerList
                        stationId={stationId}
                        deviceBrandList={deviceBrandList}
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={onPageChange}
                        brandImagePath={brandImagePath}
                    />
                }
                { activeSection === 'sessionList' &&    <StationSessionList stationId={stationId} /> }
                { activeSection === 'customerList' &&   <StationCustomerList stationId={stationId} /> }
                { activeSection === 'invoiceList' &&    <StationInvoiceList stationId={stationId} /> }
                {/* { activeSection === 'podOutputHistory' && <PODOutput podId={stationId} /> } */}
                {/* { activeSection === 'podBatteryData' && <PODBatteryData podId={stationId} deviceBatteryData={deviceBatteryData} /> } */}
            </div>
        </div>
    );
};

export default BookingDetailsButtons;
