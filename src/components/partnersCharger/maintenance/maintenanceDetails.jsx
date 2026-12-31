import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import styles from '../charger/charger.module.css';
import tabStyles from '../../SharedComponent/BookingDetails/stationTabs.module.css';
import BookingDetailsHeader from '../../SharedComponent/Details/BookingDetails/BookingDetailsHeader.jsx';
import DetailsCard from '../../SharedComponent/BookingDetails/CardDetails.jsx';
import Loader from '../../SharedComponent/Loader/Loader';
import { postRequestWithToken } from '../../../api/Requests';
import { getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
import { formatPartnerAmount } from '../../../utils/partnerChargerFormHelpers';
import {
    MAINTENANCE_ISSUE_LABELS, formatPartnerDate, maintenanceChargerLabel, stationMaintenancePath,
} from '../../../utils/partnerMaintenanceHelpers';
import { formStyles, localStyles } from '../shared/PartnerFormFields';

const display = (value) => (value == null || value === '' ? '—' : value);
const multiline = (value) => <span style={{ whiteSpace: 'pre-wrap' }}>{display(value)}</span>;

const headerTitles = {
    ticket_id          : 'Ticket ID',
    station            : 'Station',
    charger            : 'Charger',
    maintenance_status : 'Status',
};

const buildOutcome = (data) => {
    const hasFault = data.reason === 'Error' || (data.reason === 'Preventive' && data.fault_found === 'Yes');
    const titles = {
        fault_found               : 'Any Error or Fault Found?',
        issue                     : hasFault ? MAINTENANCE_ISSUE_LABELS[data.reason] : 'Issue',
        solution                  : 'What was the solution',
        covered_under_warranty    : 'Covered Under Warranty',
        maintenance_amount        : 'Maintenance Amount',
        schedule_next_maintenance : 'Schedule Next Maintenance',
        next_maintenance_date     : 'Next Maintenance Date',
    };
    const content = {
        ...(data.reason === 'Preventive' ? { fault_found: display(data.fault_found) } : {}),
        issue: multiline(data.issue),
        ...(hasFault ? { solution: multiline(data.solution) } : {}),
        ...(data.reason === 'Error' ? {
            schedule_next_maintenance: display(data.schedule_next_maintenance),
            ...(data.schedule_next_maintenance === 'Yes'
                ? { next_maintenance_date: formatPartnerDate(data.next_maintenance_date) } : {}),
        } : {}),
        ...(data.reason === 'Complaint' ? {
            covered_under_warranty: display(data.covered_under_warranty),
            ...(data.covered_under_warranty === 'No'
                ? { maintenance_amount: formatPartnerAmount(data.maintenance_amount) } : {}),
        } : {}),
    };
    return { titles, content };
};

const MaintenanceDetails = () => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const { ticketId } = useParams();
    const navigate = useNavigate();
    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!userDetails?.access_token) {
            navigate('/login');
            return undefined;
        }
        let cancelled = false;
        setLoading(true);
        setDetails(null);
        postRequestWithToken('partner-maintenance-details', {
            userId: userDetails.user_id, email: userDetails.email, ticket_id: ticketId,
        }, (response) => {
            if (cancelled) return;
            if ((response.code === 200 || Number(response.status) === 1) && response.data) {
                setDetails(response.data);
            } else {
                toast(getBackendErrorMessage(response, 'Failed to load maintenance.'), { type: 'error' });
            }
        }).finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ticketId, navigate]);

    if (loading) {
        return (
            <div className="main-container">
                <Loader />
            </div>
        );
    }

    const data = details || {};
    const outcome = buildOutcome(data);
    const canEdit = Number(userDetails?.departmentId) === 1;

    return (
        <div className="main-container">
            <ToastContainer />
            {details && (
                <BookingDetailsHeader
                    titles={headerTitles}
                    content={{
                        ticket_id : display(data.ticket_id),
                        station   : display(data.station_name || data.station_id),
                        charger   : maintenanceChargerLabel(data),
                        maintenance_status : (
                            <span className={data.maintenance_status === 'Resolved' ? tabStyles.resolved : tabStyles.scheduled}>
                                {display(data.maintenance_status)}
                            </span>
                        ),
                    }}
                    type="partnerCharger"
                />
            )}
            <div className={styles.bookingLeftContainer} style={{ rowGap: 16 }}>
                <div className={localStyles.actions}>
                    <button type="button" className={formStyles.editCancelBtn} onClick={() => navigate(stationMaintenancePath(data.station_id))}>
                        Back
                    </button>
                    {details && canEdit && (
                        <button
                            type="button"
                            className={formStyles.editSubmitBtn}
                            onClick={() => navigate(`/partners/edit-maintenance/${encodeURIComponent(data.ticket_id)}`)}
                        >
                            Edit Maintenance
                        </button>
                    )}
                </div>
                {details && (
                    <div>
                        <DetailsCard
                            heading="Maintenance Details"
                            titles={{
                                reason              : 'Reason of Maintenance',
                                maintenance_date    : 'Maintenance Date',
                                maintenance_done_by : 'Maintenance Done By',
                                created_at          : 'Created At',
                                updated_at          : 'Last Updated',
                            }}
                            content={{
                                reason              : display(data.reason),
                                maintenance_date    : formatPartnerDate(data.maintenance_date),
                                maintenance_done_by : display(data.maintenance_done_by),
                                created_at          : display(data.created_at),
                                updated_at          : display(data.updated_at),
                            }}
                        />
                        <DetailsCard heading={`${display(data.reason)} Details`} titles={outcome.titles} content={outcome.content} />
                    </div>
                )}
            </div>
        </div>
    );
};

export default MaintenanceDetails;
