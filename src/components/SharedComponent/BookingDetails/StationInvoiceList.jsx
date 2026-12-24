import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './history.module.css';
import Pagination from '../Pagination/Pagination';
import GenericTable from './GenericTable';
import { postRequestWithToken } from '../../../api/Requests';
import { formatMoney, normalizePartnerInvoiceRow } from '../../../utils/partnerInvoice';
import Eye from '../../../assets/images/ViewEye.svg';
import { toast } from 'react-toastify';
import List from '../List/List';
import SubHeader from '../SubHeader/SubHeader';
import EmptyList from '../EmptyList/EmptyList';
import Loader from '../Loader/Loader';

const display = (value) => (value == null || value === '' ? '—' : value);

const searchTerm = [
    {
        label: 'search',
        name: 'search_text',
        type: 'text',
    },
];
// const addButtonProps = {
//     heading : "Add Customer",
//     link    : "/partners/add-customer"
// };

const tableHeaders = ['Invoice ID', 'Session ID', 'Station', 'Charger', 'Date & Time', 'Duration', 'Energy (kWh)', 'Total (AED)', 'Action'];

const StationInvoiceList = ({ stationId }) => {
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
            page_no    : currentPage,
            ...appliedFilters,
        };

        postRequestWithToken('partner-charge-invoice-list', payload, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok) {
                const list = Array.isArray(response?.data) ? response.data : [];
                setRows(list.map((row) => {
                    const item = normalizePartnerInvoiceRow(row);
                    return {
                        invoice_id   : display(item.invoice_id),
                        session_id   : display(item.session_id),
                        station_name : display(item.station_name),
                        charger      : display(item.charger_id ?? item.charger),
                        date_time    : display(item.date_time ?? item.created_at),
                        duration     : display(item.duration),
                        energy       : display(item.energy_kwh ?? item.kwh),
                        total_amount : formatMoney(item.total_amount),
                        raw_id       : item.invoice_id,
                    };
                }));
                setTotalPages(response?.total_page || 1);
                setTotalCount(response?.total || list.length);
            } else {
                setRows([]);
                setTotalPages(1);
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
        { key: 'invoice_id', label: 'Invoice ID' },
        { key: 'session_id', label: 'Session ID' },
        { key: 'station_name', label: 'Station' },
        { key: 'charger', label: 'Charger' },
        { key: 'date_time', label: 'Date & Time' },
        { key: 'duration', label: 'Duration' },
        { key: 'energy', label: 'Energy (kWh)' },
        { key: 'total_amount', label: 'Total (AED)' },
        {
            key    : 'raw_id',
            label  : 'Action',
            format : (rawId) => (
                <div className={styles.editContent}>
                    <img
                        src={Eye}
                        alt="View invoice"
                        onClick={() => rawId && navigate(`/partners/invoice-details/${rawId}`)}
                    />
                </div>
            ),
        },
    ];

    return (
        <>
            <SubHeader heading="Invoice List" hideAddButton={true} hideSearchButton = {true} hideFilterButton = {true} fetchFilteredData={fetchFilteredData} filterValues={filters} searchTerm={searchTerm} count={totalCount} />

            {loading ? (
                <Loader />
            ) : rows.length === 0 ? (
                <EmptyList tableHeaders={tableHeaders} message="No data available" />
            ) : (
                <>
                    <List tableHeaders={tableHeaders} listData={rows} keyMapping={keyMapping} pageHeading="Invoice List" />
                    <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
                </>
            )}
        </>
        // <div className={styles.addressListContainer}>
        //     <div className={styles.brandHistorySection}>
        //         <span className={styles.sectionTitle}>Invoice List</span>
        //     </div>
        //     <GenericTable columns={columns} data={rows} />
        //     <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
        // </div>
    );
};

export default StationInvoiceList;
