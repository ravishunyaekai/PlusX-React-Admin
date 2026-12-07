import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './history.module.css';
import Pagination from '../Pagination/Pagination';
import GenericTable from './GenericTable';
import { postRequestWithToken } from '../../../api/Requests';
import { normalizePartnerSessionListRow } from '../../../utils/partnerChargerFormHelpers';
import Eye from '../../../assets/images/ViewEye.svg';

const display = (value) => (value == null || value === '' ? '—' : value);

const StationSessionList = ({ stationId }) => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const [rows, setRows] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    useEffect(() => {
        if (!stationId) {
            setRows([]);
            return;
        }
        const payload = {
            userId     : userDetails?.user_id,
            email      : userDetails?.email,
            station_id : String(stationId).trim(),
            page_no    : currentPage,
        };
        postRequestWithToken('partner-session-list', payload, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok) {
                const list = Array.isArray(response?.data) ? response.data : [];
                setRows(list.map((row) => {
                    const item = normalizePartnerSessionListRow(row);
                    return {
                        display_session_id : display(item.display_session_id),
                        charger_id         : display(item.charger_id),
                        station_name       : display(item.station_name),
                        start_time         : display(item.start_time),
                        duration           : display(item.duration),
                        status             : display(item.status),
                        raw_charger_id     : item.charger_id,
                        raw_session_id     : item.session_id,
                    };
                }));
                setTotalPages(response?.total_page || 1);
            } else {
                setRows([]);
                setTotalPages(1);
            }
        });
    }, [stationId, currentPage]);

    const columns = [
        { label: 'Session ID', field: 'display_session_id' },
        { label: 'Charger ID', field: 'charger_id' },
        { label: 'Station Name', field: 'station_name' },
        { label: 'Start Time', field: 'start_time' },
        { label: 'Duration', field: 'duration' },
        { label: 'Status', field: 'status' },
        {
            label  : 'Action',
            field  : 'raw_session_id',
            render : (_value, row) => (
                <div className={styles.editContent}>
                    <img
                        src={Eye}
                        alt="View session"
                        onClick={() => {
                            if (row.raw_charger_id && row.raw_session_id) {
                                navigate(`/partners/sessions-details/${row.raw_charger_id}/${row.raw_session_id}`);
                            }
                        }}
                    />
                </div>
            ),
        },
    ];

    return (
        <div className={styles.addressListContainer}>
            <div className={styles.brandHistorySection}>
                <span className={styles.sectionTitle}>Session List</span>
            </div>
            <GenericTable columns={columns} data={rows} />
            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
        </div>
    );
};

export default StationSessionList;
