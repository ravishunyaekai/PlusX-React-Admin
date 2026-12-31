import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import styles from './history.module.css';
import List from '../List/List';
import SubHeader from '../SubHeader/SubHeader';
import Pagination from '../Pagination/Pagination';
import EmptyList from '../EmptyList/EmptyList';
import Loader from '../Loader/Loader';
import { postRequestWithToken } from '../../../api/Requests';
import Eye from '../../../assets/images/ViewEye.svg';
import Edit from '../../../assets/images/Pen.svg';
import { formatChargingModeLabel } from '../../../utils/partnerChargerFormHelpers';

const display = (value) => (value == null || value === '' ? '—' : value);

const searchTerm = [
    {
        label: 'search',
        name: 'search_text',
        type: 'text',
    },
];
const tableHeaders = ['Charger ID', 'Type', 'Connector Type', 'Guns', 'Rated Power', 'Charging Type', 'Charging Mode', 'Unit Price', 'Status', 'Action'];

const StationChargerList = ({ stationId }) => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const [rows, setRows] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [filters, setFilters] = useState({ start_date: null, end_date: null });
    const [loading, setLoading] = useState(false);

    const fetchList = (page, appliedFilters = {}) => {
        setLoading(true);

        const payload = {
            userId     : userDetails?.user_id,
            email      : userDetails?.email,
            station_id : String(stationId).trim(),
            page_no    : page,
            ...appliedFilters,
        };

        postRequestWithToken('partner-charger-list', payload, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok) {
                const list = Array.isArray(response?.data) ? response.data : [];
                setRows(list.map((row) => ({
                    charger_id     : display(row.charger_id ?? row.id),
                    type           : display(row.charger_type ?? row.type),
                    connector_type : display(row.connector_type),
                    connectors     : display(row.connector_count ?? row.no_of_connector ?? row.number_of_connectors ?? row.connectors),
                    rated_power    : display(row.rated_power_kw ?? row.rated_power),
                    charging_type  : display(row.charging_type),
                    charging_mode  : display(formatChargingModeLabel(row.charging_mode)),
                    unit_price     : display(row.unit_price),
                    status         : display(row.charger_status ?? row.status),
                    raw_id         : row.charger_id ?? row.id,
                })));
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
    };

    useEffect(() => {
        if (!stationId) {
            setRows([]);
            return;
        }
        fetchList(currentPage, filters);
    }, [stationId, currentPage, filters]);

    const fetchFilteredData = (newFilters = {}) => {
        const oldText = (filters.search_text || '').trim();
        const newText = (newFilters.search_text || '').trim();
        if (oldText === newText) return;
        
        setFilters(newFilters);
        setCurrentPage(1);
    };

    const keyMapping = [
        { key: 'charger_id', label: 'Charger ID' },
        { key: 'type', label: 'Type' },
        { key: 'connector_type', label: 'Connector Type' },
        { key: 'connectors', label: 'Guns' },
        { key: 'rated_power', label: 'Rated Power' },
        { key: 'charging_type', label: 'Charging Type' },
        { key: 'charging_mode', label: 'Charging Mode' },
        { key: 'unit_price', label: 'Unit Price' },
        { key: 'status', label: 'Status' },
        {
            key    : 'raw_id',
            label  : 'Action',
            format : (rawId) => (
                <div className={styles.editContent}>
                    <img
                        src={Eye}
                        alt="View charger"
                        onClick={() => rawId && navigate(`/partners/charger-details/${rawId}`)}
                    />
                    <img
                        src={Edit}
                        alt='edit'
                        onClick={() => rawId && navigate(`/partners/edit-charger/${rawId}`)}
                    />
                </div>
            ),
        },
    ];

    const addButtonProps = {
        heading : "Add Charger",
        link    : `/partners/add-charger?station_id=${encodeURIComponent(String(stationId ?? '').trim())}`,
    };

    return (
        <>
            <SubHeader heading="Charger List" addButtonProps= {addButtonProps} fetchFilteredData={fetchFilteredData} filterValues={filters} searchTerm={searchTerm} count={totalCount} />

            {loading ? (
                <Loader />
            ) : rows.length === 0 ? (
                <EmptyList tableHeaders={tableHeaders} message="No data available" />
            ) : (
                <>
                    <List tableHeaders={tableHeaders} listData={rows} keyMapping={keyMapping} pageHeading="Charger List" />
                    <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
                </>
            )}
        </>
    );
};

export default StationChargerList;


// import { useEffect, useState } from 'react';
// import { useNavigate } from 'react-router-dom';
// import styles from './history.module.css';
// import Pagination from '../Pagination/Pagination';
// import GenericTable from './GenericTable';
// import { postRequestWithToken } from '../../../api/Requests';
// import Eye from '../../../assets/images/ViewEye.svg';

// const display = (value) => (value == null || value === '' ? '—' : value);

// const StationChargerList = ({ stationId }) => {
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
//         postRequestWithToken('partner-charger-list', payload, (response) => {
//             const ok = response.code === 200 || Number(response.status) === 1;
//             if (ok) {
//                 const list = Array.isArray(response?.data) ? response.data : [];
//                 setRows(list.map((row) => ({
//                     charger_id  : display(row.charger_id ?? row.id),
//                     station     : display(row.station_name ?? row.station_id ?? row.station),
//                     type        : display(row.charger_type ?? row.type),
//                     rated_power : display(row.rated_power_kw ?? row.rated_power),
//                     connectors  : display(row.connector_count ?? row.no_of_connector ?? row.number_of_connectors ?? row.connectors),
//                     status      : display(row.charger_status ?? row.status),
//                     raw_id      : row.charger_id ?? row.id,
//                 })));
//                 setTotalPages(response?.total_page || 1);
//             } else {
//                 setRows([]);
//                 setTotalPages(1);
//             }
//         });
//     }, [stationId, currentPage]);

//     const columns = [
//         { label: 'Charger ID', field: 'charger_id' },
//         { label: 'Station', field: 'station' },
//         { label: 'Type', field: 'type' },
//         { label: 'Rated Power', field: 'rated_power' },
//         { label: 'Connectors', field: 'connectors' },
//         { label: 'Status', field: 'status' },
//         {
//             label  : 'Action',
//             field  : 'raw_id',
//             render : (_value, row) => (
//                 <div className={styles.editContent}>
//                     <img
//                         src={Eye}
//                         alt="View charger"
//                         onClick={() => row.raw_id && navigate(`/partners/charger-details/${row.raw_id}`)}
//                     />
//                 </div>
//             ),
//         },
//     ];

//     return (
//         <div className={styles.addressListContainer}>
//             <div className={styles.brandHistorySection}>
//                 <span className={styles.sectionTitle}>Charger List</span>
//             </div>
//             <GenericTable columns={columns} data={rows} />
//             <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
//         </div>
//     );
// };

// export default StationChargerList;