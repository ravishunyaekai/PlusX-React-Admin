import { useState, useEffect } from 'react';
import GenericTable from './GenericTable';
import Pagination from '../Pagination/Pagination';
import styles from './history.module.css';
import { getRequestWithToken } from '../../../api/Requests';
import moment from 'moment';

const StationInvoiceList = ({stationId}) => {
    const userDetails                              = JSON.parse(sessionStorage.getItem('userDetails'));
    const [currentPage, setCurrentPage]            = useState(1);
    const [totalPages, setTotalPages]              = useState(1);
    const[podBookingHistory, setPodBookingHistory] = useState([]);

    useEffect(() => {
        let AreaObj = {
            userId  : userDetails?.user_id,
            email   : userDetails?.email,
            podId   : stationId, 
            page_no : currentPage
        }
        getRequestWithToken('pod-booking-history', AreaObj, (response) => {
            if (response.code === 200) {
                // console.log(response.code)
                setPodBookingHistory(response?.data || []);  
                setTotalPages(response?.total_page || 1);
            } else {
                console.log('error in brand-list API', response);
            }
        });
    }, [currentPage]);

    const itemsPerPage  = 3;
    // Handle page change
    const handlePageChange = (page) => {
        setCurrentPage(page);
    };
    // Table columns
    const columns = [
        { label : 'Invoice ID', field : 'booiking_id' },
        { label : 'Start Date & Time', field : 'start_date' },
        { label : 'End Date & Time',   field : 'end_date' },
        { label : 'KW Consumed',   field : 'kilowatt' },
        { label : 'Battery',   field : 'battery' },
    ];
    var tableVal = []
    podBookingHistory.map((item) =>{ 
        // console.log( 'item', item.end_charging_level - item.start_charging_level );  //; 
        // .tz('Asia/Dubai')
        var chargingLevels = ['start_charging_level', 'end_charging_level'].map(key => 
            item[key] ? item[key].split(',').map(Number) : []
        );
        var chargingLevelSum = chargingLevels[0].reduce((sum, startLevel, index) => sum + (startLevel - chargingLevels[1][index]), 0);

        let percentage    = 0;
        var batteryLength = 0
        if(item?.pod_data) {
            percentage    = item.pod_data.reduce((sum, row) => sum + (parseFloat(row.percentage) || 0), 0);
            batteryLength = item.pod_data.length ;
        }
        tableVal.push({ 
            booiking_id : item.booking_id, 
            start_date  : moment(item.start_time).format('DD-MM-YYYY hh:mm A'), 
            end_date    : moment(item.end_time).format('DD-MM-YYYY hh:mm A'), 
            kilowatt    : (chargingLevelSum * 0.25).toFixed(2) +' kw',
            battery     : ( percentage > 0 ) ? ( percentage / batteryLength ).toFixed(2) +" %" : '0 %'
        });
    });
    return (
        <div className={styles.addressListContainer}>
            <div className={styles.brandHistorySection}>
                <span className={styles.sectionTitle}>Invoice List</span>
            </div>
            {/* { tableVal.length == 0 ? (
                    <div className={styles.errorContainer}>No data available</div>
                ) : (
                <>  
                    <GenericTable columns={columns} data={tableVal} firstLink={1} />
                </>
            )} */}
            <GenericTable columns={columns} data={tableVal} firstLink={1} />
            <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
            />
        </div>
    );
};

export default StationInvoiceList;
