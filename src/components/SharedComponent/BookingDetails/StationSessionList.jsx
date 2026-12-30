import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './history.module.css';
import { toast } from 'react-toastify';
import Pagination from '../Pagination/Pagination';
// import GenericTable from './GenericTable';
import { postRequestWithToken } from '../../../api/Requests';
import { normalizePartnerSessionListRow } from '../../../utils/partnerChargerFormHelpers';
import Eye from '../../../assets/images/ViewEye.svg';
import List from '../List/List';
import SubHeader from '../SubHeader/SubHeader';
import EmptyList from '../EmptyList/EmptyList';
import Loader from '../Loader/Loader';

const searchTerm = [
    {
        label: 'search',
        name: 'search_text',
        type: 'text',
    },
];
const display = (value) => (value == null || value === '' ? '—' : value);
const tableHeaders = ['Session ID', 'Customer', 'Charger', 'Start', 'End', 'Duration', 'VC', 'kWh', 'Amount', 'Status', 'Action'];

const StationSessionList = ({ stationId }) => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const [rows, setRows] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [filters, setFilters] = useState({ start_date: null, end_date: null });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!stationId) {
            setRows([]);
            return;
        }
        setLoading(true);
        const payload = {
            userId     : userDetails?.user_id,
            email      : userDetails?.email,
            station_id : String(stationId).trim(),
            page_no    : currentPage,
            ...filters,
        };
        postRequestWithToken('partner-session-list', payload, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok) {
                const list = Array.isArray(response?.data) ? response.data : [];
                setRows(list.map((row) => {
                    const item = { ...row, ...normalizePartnerSessionListRow(row) };
                    return {
                        session_id     : display(item.display_session_id),
                        customer       : display(item.customer_name ?? item.customer),
                        charger        : display(item.charger_id),
                        start          : display(item.start_time),
                        end            : display(item.end_time),
                        duration       : display(item.duration),
                        vc             : display(item.vc),
                        kwh            : display(item.kwh ?? item.energy_kwh),
                        amount         : display(item.amount ?? item.total_amount),
                        status         : display(item.status),
                        raw_charger_id : item.charger_id,
                        raw_session_id : item.session_id,
                    };
                }));
                setTotalPages(response?.total_page || 1);
                setTotalCount(response?.total || list.length);
            } else {
                setRows([]);
                setTotalPages(1);
                setTotalCount(0);
                toast(Array.isArray(response.message) ? response.message[0] : response.message, { type: 'error' });
            }
            setLoading(false);
        });
    }, [stationId, currentPage, filters]);

    // click on Session ID to open the details page
    const openSession = (sessionId) => {
        const row = rows.find((item) => item.session_id === sessionId);
        if (row?.raw_charger_id && row?.raw_session_id) {
            navigate(`/partners/sessions-details/${row.raw_charger_id}/${row.raw_session_id}`);
        }
    };

    // same order as tableHeaders
    const keyMapping = [
        {
            key    : 'session_id',
            label  : 'Session ID',
            format : (value) => (
                <span role="button" tabIndex={0} style={{ cursor: 'pointer', color: '#00ffc3' }} onClick={() => openSession(value)}>
                    {value}
                </span>
            ),
        },
        { key: 'customer', label: 'Customer' },
        { key: 'charger', label: 'Charger' },
        { key: 'start', label: 'Start' },
        { key: 'end', label: 'End' },
        { key: 'duration', label: 'Duration' },
        { key: 'VC', label: 'VC' },
        { key: 'kwh', label: 'kWh' },
        { key: 'amount', label: 'Amount' },
        { key: 'status', label: 'Status' },
        {
            key    : 'raw_id',
            label  : 'Action',
            format : (rawId) => (
                <div className={styles.editContent}>
                    <img
                        src={Eye}
                        alt="View charger"
                        onClick={() => rawId && navigate(`/partners/session-details/${rawId}`)}
                    />
                    {/* <img
                        src={Edit}
                        alt='edit'
                        onClick={() => rawId && navigate(`/partners/edit-charger/${rawId}`)}
                    /> */}
                </div>
            ),
        },
    ];

    const fetchFilteredData = (newFilters = {}) => {
        const oldText = (filters.search_text || '').trim();
        const newText = (newFilters.search_text || '').trim();
        if (oldText === newText) return;
        
        setFilters(newFilters);
        setCurrentPage(1);
    };

    return (
        <>
            <SubHeader heading="Session List" fetchFilteredData={fetchFilteredData} filterValues={filters} searchTerm={searchTerm} count={totalCount} />

            {loading ? (
                <Loader />
            ) : rows.length === 0 ? (
                <EmptyList tableHeaders={tableHeaders} message="No data available" />
            ) : (
                <>
                    <List tableHeaders={tableHeaders} listData={rows} keyMapping={keyMapping} pageHeading="Session List" />
                    <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
                </>
            )}
        </>
    );
};

export default StationSessionList;


// import { useEffect, useState } from 'react';
// import { useNavigate } from 'react-router-dom';
// import styles from './history.module.css';
// import Pagination from '../Pagination/Pagination';
// import GenericTable from './GenericTable';
// import { postRequestWithToken } from '../../../api/Requests';
// import { normalizePartnerSessionListRow } from '../../../utils/partnerChargerFormHelpers';
// import Eye from '../../../assets/images/ViewEye.svg';

// const display = (value) => (value == null || value === '' ? '—' : value);

// const StationSessionList = ({ stationId }) => {
//     const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
//     const navigate = useNavigate();
//     const [rows, setRows] = useState([]);
//     const [currentPage, setCurrentPage] = useState(1);
//     const [totalPages, setTotalPages] = useState(1);

//     useEffect(() => {
//         if (!stationId) {
//             setRows([]);
//             return;
//         }
//         const payload = {
//             userId     : userDetails?.user_id,
//             email      : userDetails?.email,
//             station_id : String(stationId).trim(),
//             page_no    : currentPage,
//         };
//         postRequestWithToken('partner-session-list', payload, (response) => {
//             const ok = response.code === 200 || Number(response.status) === 1;
//             if (ok) {
//                 const list = Array.isArray(response?.data) ? response.data : [];
//                 setRows(list.map((row) => {
//                     const item = normalizePartnerSessionListRow(row);
//                     return {
//                         display_session_id : display(item.display_session_id),
//                         charger_id         : display(item.charger_id),
//                         station_name       : display(item.station_name),
//                         start_time         : display(item.start_time),
//                         duration           : display(item.duration),
//                         status             : display(item.status),
//                         raw_charger_id     : item.charger_id,
//                         raw_session_id     : item.session_id,
//                     };
//                 }));
//                 setTotalPages(response?.total_page || 1);
//             } else {
//                 setRows([]);
//                 setTotalPages(1);
//             }
//         });
//     }, [stationId, currentPage]);

//     const columns = [
//         { label: 'Session ID', field: 'display_session_id' },
//         { label: 'Charger ID', field: 'charger_id' },
//         { label: 'Station Name', field: 'station_name' },
//         { label: 'Start Time', field: 'start_time' },
//         { label: 'Duration', field: 'duration' },
//         { label: 'Status', field: 'status' },
//         {
//             label  : 'Action',
//             field  : 'raw_session_id',
//             render : (_value, row) => (
//                 <div className={styles.editContent}>
//                     <img
//                         src={Eye}
//                         alt="View session"
//                         onClick={() => {
//                             if (row.raw_charger_id && row.raw_session_id) {
//                                 navigate(`/partners/sessions-details/${row.raw_charger_id}/${row.raw_session_id}`);
//                             }
//                         }}
//                     />
//                 </div>
//             ),
//         },
//     ];

//     return (
//         <div className={styles.addressListContainer}>
//             <div className={styles.brandHistorySection}>
//                 <span className={styles.sectionTitle}>Session List</span>
//             </div>
//             <GenericTable columns={columns} data={rows} />
//             <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
//         </div>
//     );
// };

// export default StationSessionList;
