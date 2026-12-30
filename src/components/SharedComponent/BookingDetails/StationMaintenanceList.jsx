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

const display = (value) => (value == null || value === '' ? '—' : value);

const searchTerm = [
    {
        label: 'search',
        name: 'search_text',
        type: 'text',
    },
];
const addButtonProps = {
    heading : "Add Customer",
    link    : "/partners/add-customer"
};

const tableHeaders = ['Customer Name', 'Mobile No.', 'Vehicle Make', 'Sessions / Month', 'Min / Session', 'kWh / Month', 'Action'];

const StationCustomerList = ({ stationId }) => {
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

        postRequestWithToken('partner-customer-list', payload, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok) {
                const list = Array.isArray(response?.data) ? response.data : [];
                setRows(list.map((row) => ({
                    customer_name      : display(row.customer_name ?? row.name),
                    mobile_number      : display(row.mobile_number ?? row.contact_number ?? row.manager_contact_no),
                    vehicle_make       : display(row.vehicle_make),
                    sessions_per_month : display(row.sessions_per_month),
                    min_per_session    : display(row.min_per_session),
                    kwh_per_month      : display(row.kwh_per_month),
                    raw_id             : row.customer_id ?? row.id,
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
        { key: 'customer_name', label: 'Customer Name' },
        { key: 'mobile_number', label: 'Mobile No.' },
        { key: 'vehicle_make', label: 'Vehicle Make' },
        { key: 'sessions_per_month', label: 'Sessions / Month' },
        { key: 'min_per_session', label: 'Min / Session' },
        { key: 'kwh_per_month', label: 'kWh / Month' },
        {
            key    : 'raw_id',
            label  : 'Action',
            format : (rawId) => (
                <div className={styles.editContent}>
                    <img
                        src={Eye}
                        alt="View customer"
                        onClick={() => rawId && navigate(`/partners/customer-details/${rawId}`)}
                    />
                </div>
            ),
        },
    ];

    function handleBulkUpload() {
        alert('');
    }

    return (
        <>
            <SubHeader heading="Customers List" addButtonProps={addButtonProps} fetchFilteredData={fetchFilteredData} filterValues={filters} searchTerm={searchTerm} count={totalCount} handleBulkUpload={handleBulkUpload} />

            {loading ? (
                <Loader />
            ) : rows.length === 0 ? (
                <EmptyList tableHeaders={tableHeaders} message="No data available" />
            ) : (
                <>
                    <List tableHeaders={tableHeaders} listData={rows} keyMapping={keyMapping} pageHeading="Customers List" />
                    <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
                </>
            )}
        </>
    );
};

export default StationCustomerList;


// import { useEffect, useState } from 'react';
// import { useNavigate } from 'react-router-dom';
// import styles from './history.module.css';
// import Pagination from '../Pagination/Pagination';
// import GenericTable from './GenericTable';
// import { postRequestWithToken } from '../../../api/Requests';
// import Eye from '../../../assets/images/ViewEye.svg';

// const display = (value) => (value == null || value === '' ? '—' : value);

// const StationCustomerList = ({ stationId }) => {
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
//         postRequestWithToken('partner-customer-list', payload, (response) => {
//             const ok = response.code === 200 || Number(response.status) === 1;
//             if (ok) {
//                 const list = Array.isArray(response?.data) ? response.data : [];
//                 setRows(list.map((row) => ({
//                     customer_id   : display(row.customer_id ?? row.id),
//                     customer_name : display(row.customer_name ?? row.name),
//                     mobile_number : display(row.mobile_number ?? row.contact_number ?? row.manager_contact_no),
//                     email         : display(row.customer_email ?? row.email),
//                     station       : display(row.station_name ?? row.station_id),
//                     raw_id        : row.customer_id ?? row.id,
//                 })));
//                 setTotalPages(response?.total_page || 1);
//             } else {
//                 setRows([]);
//                 setTotalPages(1);
//             }
//         });
//     }, [stationId, currentPage]);

//     const columns = [
//         { label: 'Customer ID', field: 'customer_id' },
//         { label: 'Customer Name', field: 'customer_name' },
//         { label: 'Mobile Number', field: 'mobile_number' },
//         { label: 'Email', field: 'email' },
//         { label: 'Station', field: 'station' },
//         {
//             label  : 'Action',
//             field  : 'raw_id',
//             render : (_value, row) => (
//                 <div className={styles.editContent}>
//                     <img
//                         src={Eye}
//                         alt="View customer"
//                         onClick={() => row.raw_id && navigate(`/partners/customer-details/${row.raw_id}`)}
//                     />
//                 </div>
//             ),
//         },
//     ];

//     return (
//         <div className={styles.addressListContainer}>
//             <div className={styles.brandHistorySection}>
//                 <span className={styles.sectionTitle}>Customer List</span>
//             </div>
//             <GenericTable columns={columns} data={rows} />
//             <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
//         </div>
//     );
// };

// export default StationCustomerList;
