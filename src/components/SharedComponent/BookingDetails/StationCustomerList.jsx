import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import List from '../List/List';
import SubHeader from '../SubHeader/SubHeader';
import Pagination from '../Pagination/Pagination';
import EmptyList from '../EmptyList/EmptyList';
import Loader from '../Loader/Loader';
import { postRequestWithToken } from '../../../api/Requests';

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
                    customer_id        : row.customer_id ?? row.id ?? '',
                    customer_name      : display(row.customer_name ?? row.name),
                    mobile_number      : display(row.mobile_number ?? row.contact_number ?? row.manager_contact_no),
                    vehicle_make       : display(row.vehicle_make),
                    sessions_per_month : display(row.monthly_session_allocation ?? row.sessions_per_month),
                    min_per_session    : display(row.session_time_limit ?? row.allocated_time_minutes ?? row.min_per_session),
                    kwh_per_month      : display(row.kwh_allocation_per_month ?? row.kwh_per_month),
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
                    <List tableHeaders={tableHeaders} listData={rows} keyMapping={keyMapping} pageHeading="Customers" />
                    <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
                </>
            )}
        </>
    );
};

export default StationCustomerList;
