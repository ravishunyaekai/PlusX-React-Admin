import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { postRequestWithToken } from '../../../api/Requests';
import { toast, ToastContainer } from 'react-toastify';
import styles from './station.module.css';
import BookingDetailsHeader from '../../SharedComponent/Details/BookingDetails/BookingDetailsHeader';
import BookingLeftDetails from '../../SharedComponent/BookingDetails/BookingLeftDetails.jsx';
import { getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
import { readPartnerStationDetails } from '../../../utils/partnerChargerFormHelpers';
import BookingDetailsButtons from '../../SharedComponent/BookingDetails/PartnerBookingDetailsButtons.jsx';
import 'react-toastify/dist/ReactToastify.css';

const display = (value) => (value == null || value === '' ? '—' : value);

const StationDetails = () => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const params = useParams();
    const stationId = params.stationId ?? params.stationID;
    const [stationDetails, setStationDetails] = useState(null);

    const [currentPage, setCurrentPage]         = useState(1);
    const [totalPages, setTotalPages]           = useState(1);
    const [deviceBrandList, setdeviceBrandList] = useState([]);
    const [brandImagePath, setBrandImagePath]   = useState('');
    const [deviceBatteryData, setDeviceBatteryData] = useState([
            { id : '', batteryId : '', capacity : '' }
        ]);

    const fetchDetails = () => {
        if (!stationId) {
            return;
        }
        const obj = {
            userId     : userDetails?.user_id,
            email      : userDetails?.email,
            station_id : String(stationId).trim(),
        };
        postRequestWithToken('partner-station-details', obj, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok) {
                setStationDetails(response?.data || {});
            } else {
                toast(getBackendErrorMessage(response), { type: 'error' });
            }
        });
    };

    useEffect(() => {
        if (!userDetails || !userDetails.access_token) {
            navigate('/login');
            return;
        }
        fetchDetails();
    }, [stationId]);

    const handlePageChange = (pageNumber) => {
        setCurrentPage(pageNumber);
    };

    const fields = readPartnerStationDetails(stationDetails || {});

    const headerTitles = {
        station_id     : 'Station ID',
        station_name   : 'Station Name',
        station_type   : 'Station Type',
        no_of_chargers   : 'No of Chargers',
        revenue        : 'Total Revenue',
    };

    const content = {
        station_id     : display(fields.station_id),
        station_name   : display(fields.station_name),
        station_type   : display(fields.station_type),
        no_of_chargers   : display(fields.no_of_chargers),
        revenue         : display(fields.revenue),
    };

    const sectionTitles1 = {
        emirate : 'Emirates',
        address : 'Address',
    };

    const sectionContent1 = {
        emirate : display(fields.emirate),
        address : display(fields.address),
    };

    const sectionTitles2 = {
        lat  : 'Latitude',
        long : 'Longitude',
    };

    const sectionContent2 = {
        lat  : display(fields.lat),
        long : display(fields.long),
    };

    const sectionTitles3 = {
        contact_person : 'Manager Name',
        master_email   : 'Email ID',
        contact_number : 'Contact No',
        operation_hour : 'Operating Hours',
        admin_status   : 'Station Status',
    };

    const sectionContent3 = {
        contact_person : display(fields.contact_person),
        master_email   : display(fields.master_email),
        contact_number : display(fields.contact_number),
        operation_hour : display(fields.operation_hour),
        admin_status   : display(fields.admin_status),
    };

    const sectionTitles4 = {};
    const sectionContent4 = {};

    return (
        <div className="main-container">
            <ToastContainer />
            <BookingDetailsHeader titles={headerTitles} content={content} type="partnersStation" />
            <div className={styles.bookingLeftContainer}>
                <BookingLeftDetails
                    titles={sectionTitles1}
                    content={sectionContent1}
                    sectionTitles2={sectionTitles2}
                    sectionContent2={sectionContent2}
                    sectionTitles3={sectionTitles3}
                    sectionContent3={sectionContent3}
                    sectionTitles4={sectionTitles4}
                    sectionContent4={sectionContent4}
                    type="partnersStation"
                />

                <BookingDetailsButtons
                    deviceId={stationId}
                    deviceBrandList={deviceBrandList}
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                    brandImagePath={brandImagePath} 
                    deviceBatteryData={deviceBatteryData}
                />
            </div>
        </div>
    );
};

export default StationDetails;