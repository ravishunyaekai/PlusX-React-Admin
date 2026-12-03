import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { postRequestWithToken } from '../../../api/Requests';
import { toast, ToastContainer } from 'react-toastify';
import styles from '../stations/station.module.css';
import BookingDetailsHeader from '../../SharedComponent/Details/BookingDetails/BookingDetailsHeader';
import BookingLeftDetails from '../../SharedComponent/BookingDetails/BookingLeftDetails.jsx';
import { getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
import 'react-toastify/dist/ReactToastify.css';

const display = (value) => (value == null || value === '' ? '—' : value);

const stationLabel = (data = {}) => {
    if (data.station_names) return data.station_names;
    const source = data.stations || data.station_list || data.station_ids || data.station_id;
    if (Array.isArray(source)) {
        return source
            .map((station) => (
                typeof station === 'string' || typeof station === 'number'
                    ? String(station)
                    : (station.station_name || station.name || station.label || station.station_id || '')
            ))
            .filter(Boolean)
            .join(', ');
    }
    if (typeof source === 'string') return source;
    return data.station_name || '';
};

const ClientDetails = () => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const { clientId } = useParams();
    const [client, setClient] = useState(null);

    useEffect(() => {
        if (!userDetails || !userDetails.access_token) {
            navigate('/login');
            return;
        }
        if (!clientId) return;
        postRequestWithToken('partner-client-details', {
            userId    : userDetails?.user_id,
            email     : userDetails?.email,
            client_id : String(clientId).trim(),
        }, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok) {
                setClient(response?.data || {});
            } else {
                toast(getBackendErrorMessage(response), { type: 'error' });
            }
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [clientId]);

    const data = client || {};
    const mobile = [data.country_code, data.mobile_number || data.contact_number]
        .filter(Boolean)
        .join(' ');

    return (
        <div className="main-container">
            <ToastContainer />
            <BookingDetailsHeader
                type="partnerCharger"
                titles={{
                    client_id   : 'Client ID',
                    client_name : 'Client Name',
                    mobile      : 'Mobile',
                    email       : 'Email',
                }}
                content={{
                    client_id   : display(data.client_id || clientId),
                    client_name : display(data.client_name || data.name),
                    mobile      : display(mobile),
                    email       : display(data.client_email || data.email),
                }}
            />
            <div className={styles.bookingLeftContainer}>
                <BookingLeftDetails
                    titles={{
                        manager_name : 'Manager Name',
                        stations     : 'Stations',
                    }}
                    content={{
                        manager_name : display(data.manager_name),
                        stations     : display(stationLabel(data)),
                    }}
                />
            </div>
        </div>
    );
};

export default ClientDetails;
