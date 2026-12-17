import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { postRequestWithToken } from '../../../api/Requests';
import { toast, ToastContainer } from 'react-toastify';
import styles from './station.module.css';
import BookingDetailsHeader from '../../SharedComponent/Details/BookingDetails/BookingDetailsHeader';
import BookingLeftDetails from '../../SharedComponent/BookingDetails/BookingLeftDetails.jsx';
import BookingImageSection from '../../SharedComponent/Details/BookingDetails/BookingImageSection';
import BookingMultipleImages from '../../SharedComponent/Details/BookingDetails/BookingMultipleImages.jsx';
import { getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
import { PARTNER_STATION_IMAGE_BASE } from '../../../utils/partnerChargerFormHelpers';
import { readPartnerStationDetails } from '../../../utils/partnerChargerFormHelpers';
import BookingDetailsButtons from '../../SharedComponent/BookingDetails/PartnerBookingDetailsButtons.jsx';
import 'react-toastify/dist/ReactToastify.css';

const display = (value) => (value == null || value === '' ? '—' : value);

const displayShare = (value) => {
    if (value == null || value === '') return '—';
    const text = String(value).trim();
    if (!text) return '—';
    return text.endsWith('%') ? text : `${text}%`;
};

const StationDetails = () => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const params = useParams();
    const stationId = params.stationId ?? params.stationID;
    const [stationDetails, setStationDetails] = useState(null);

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
                const data = response?.data || {};
                setStationDetails({
                    ...data,
                    gallery_data: data.gallery_data || response.gallery_data || [],
                    gallery_id: data.gallery_id || response.gallery_id || [],
                    base_url: data.base_url || response.base_url || PARTNER_STATION_IMAGE_BASE,
                });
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

    const fields = readPartnerStationDetails(stationDetails || {});

    const headerTitles = {
        station_id     : 'Station ID',
        station_name   : 'Station Name',
        station_type   : 'Station Type',
        no_of_chargers : 'No of Chargers',
        revenue        : 'Total Revenue',
    };

    const content = {
        station_id     : display(fields.station_id),
        station_name   : display(fields.station_name),
        station_type   : display(fields.station_type),
        no_of_chargers : display(fields.no_of_chargers),
        revenue        : display(fields.revenue),
    };

    const parkingIsFree = fields.parking_free === 'Yes';

    const sectionHeading1 = "Station Information";
    const sectionHeading2 = "Investment Details";
    const sectionHeading3 = "Revenue Model";
    const sectionHeading4 = "Agreement & Additional Information";
    const sectionHeading5 = "Location Details";
    const sectionHeading6 = "Operational Details";

    const sectionTitles1 = {
        show_on_public_list : 'Show on Public Charging Station List',
        available_for       : 'Available For',
        operated_by         : 'Operated By',
        amenities           : 'Amenities',
        parking_free        : 'Parking Free',
        ...(parkingIsFree ? {} : { parking_fee_per_hour: 'Parking Fee per Hour' }),
        description         : 'Description',
    };

    const sectionContent1 = {
        show_on_public_list : display(fields.show_on_public_list),
        available_for       : display(fields.available_for),
        operated_by         : display(fields.operated_by),
        amenities           : display(fields.amenities),
        parking_free        : display(fields.parking_free),
        ...(parkingIsFree ? {} : { parking_fee_per_hour: display(fields.parking_fee_per_hour) }),
        description         : display(fields.description),
    };

    const sectionTitles2 = {
        invested_by      : 'Invested By',
        invested_by_name : 'Name',
    };

    const sectionContent2 = {
        invested_by      : display(fields.invested_by),
        invested_by_name : display(fields.invested_by_name),
    };

    const sectionTitles3 = {
        plusx_revenue_share    : 'PlusX Electric Revenue Share',
        customer_revenue_share : 'Customer Revenue Share',
    };

    const sectionContent3 = {
        plusx_revenue_share    : displayShare(fields.plusx_revenue_share),
        customer_revenue_share : displayShare(fields.customer_revenue_share),
    };

    const sectionTitles5 = {
        emirate : 'Emirates',
        address : 'Address',
        lat     : 'Latitude',
        long    : 'Longitude',
    };

    const sectionContent5 = {
        emirate : display(fields.emirate),
        address : display(fields.address),
        lat     : display(fields.lat),
        long    : display(fields.long),
    };

    const sectionTitles6 = {
        operation_hour : 'Operating Hours',
        admin_status   : 'Station Status',
    };

    const sectionContent6 = {
        operation_hour : display(fields.operation_hour),
        admin_status   : display(fields.admin_status),
    };

    const sectionTitles4 = {
        remarks : 'Remarks',
    };

    const sectionContent4 = {
        remarks : display(fields.remarks),
    };

    const agreementFile = String(fields.agreement_document || '').trim();
    const agreementIsAbsolute = /^https?:\/\//i.test(agreementFile);
    const agreementBaseUrl = agreementIsAbsolute
        ? ''
        : `${process.env.REACT_APP_DIR_UPLOADS || ''}partner-station-agreements/`;

    return (
        <div className="main-container">
            <ToastContainer />
            <BookingDetailsHeader titles={headerTitles} content={content} type="partnersStation" />
            <div className={styles.bookingLeftContainer}>
                <BookingLeftDetails
                    sectionHeading1={sectionHeading1}
                    sectionHeading2={sectionHeading2}
                    sectionHeading3={sectionHeading3}
                    sectionHeading4={sectionHeading4}
                    sectionHeading5={sectionHeading5}
                    sectionHeading6={sectionHeading6}

                    titles={sectionTitles1}
                    content={sectionContent1}
                    sectionTitles2={sectionTitles2}
                    sectionContent2={sectionContent2}
                    sectionTitles3={sectionTitles3}
                    sectionContent3={sectionContent3}
                    sectionTitles4={sectionTitles4}
                    sectionContent4={sectionContent4}
                    sectionTitles5={sectionTitles5}
                    sectionContent5={sectionContent5}
                    sectionTitles6={sectionTitles6}
                    sectionContent6={sectionContent6}
                    type="partnersStation"
                />
                {agreementFile && (
                    <BookingMultipleImages
                        titles={{ evChargerFiles: 'Agreement Document' }}
                        content={{
                            evChargerFiles: agreementFile,
                            baseUrl: agreementBaseUrl,
                        }}
                        type="evGuide"
                    />
                )}
                <BookingImageSection
                    titles={{ coverImage: 'Cover Gallery' }}
                    content={{
                        coverImage: fields.cover_image || stationDetails?.station_image || stationDetails?.cover_image || '',
                        baseUrl: stationDetails?.base_url || PARTNER_STATION_IMAGE_BASE,
                    }}
                    type="publicChargingStation"
                />
                <BookingMultipleImages
                    titles={{ galleryImages: 'Station Gallery' }}
                    content={{
                        galleryImages: stationDetails?.gallery_data || [],
                        baseUrl: stationDetails?.base_url || PARTNER_STATION_IMAGE_BASE,
                    }}
                    type="publicChargingStation"
                />
                <BookingDetailsButtons stationId={stationId} />
            </div>
        </div>
    );
};

export default StationDetails;