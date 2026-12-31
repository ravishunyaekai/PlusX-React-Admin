import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import styles from './stationTabs.module.css';
import List from '../List/List';
import Pagination from '../Pagination/Pagination';
import SubHeader from '../SubHeader/SubHeader';
import EmptyList from '../EmptyList/EmptyList';
import Loader from '../Loader/Loader';
import { postRequestWithToken } from '../../../api/Requests';
import { getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
import { formatPartnerDate } from '../../../utils/partnerMaintenanceHelpers';

const display = (value) => (value == null || value === '' ? '—' : value);
const isOk = (response) => response.code === 200 || Number(response.status) === 1;

const searchTerm = [{ label: 'search', name: 'search_text', type: 'text' }];

const tableHeaders = ['Driver Name', 'Contact Number', 'Email ID', 'Added On', 'Inactive Since', 'Status'];

const normalizeDriver = (row) => ({
    id             : row.id,
    driver_name    : display(row.driver_name),
    contact_number : display(row.contact_number),
    email          : display(row.email),
    added_on       : formatPartnerDate(row.added_on ?? row.created_at),
    inactive_since : formatPartnerDate(row.inactive_since),
    is_active      : Number(row.is_active) === 1,
});

const StationValetChargingList = ({ stationId }) => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const canEdit = Number(userDetails?.departmentId) === 1;
    const [rows, setRows] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [filters, setFilters] = useState({ start_date: null, end_date: null });
    const [loading, setLoading] = useState(false);
    const [savingId, setSavingId] = useState(null);

    const auth = {
        userId     : userDetails?.user_id,
        email      : userDetails?.email,
        station_id : String(stationId ?? '').trim(),
    };

    useEffect(() => {
        if (!stationId) {
            setRows([]);
            return undefined;
        }
        let cancelled = false;
        setLoading(true);
        postRequestWithToken('partner-valet-driver-list', {
            ...auth,
            page_no     : currentPage,
            search_text : (filters.search_text || '').trim(),
        }, (response) => {
            if (cancelled) return;
            if (isOk(response)) {
                const list = Array.isArray(response.data) ? response.data : [];
                setRows(list.map(normalizeDriver));
                setTotalPages(response.total_page || 1);
                setTotalCount(response.total || list.length);
            } else {
                setRows([]);
                setTotalPages(1);
                setTotalCount(0);
                toast(getBackendErrorMessage(response), { type: 'error' });
            }
            setLoading(false);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [stationId, currentPage, filters]);

    const toggleDriver = (row) => {
        setSavingId(row.id);
        postRequestWithToken('partner-valet-driver-status', {
            ...auth,
            driver_id : row.id,
            is_active : row.is_active ? 0 : 1,
        }, (response) => {
            if (isOk(response) && response.data) {
                setRows((prev) => prev.map((item) => (item.id === row.id ? normalizeDriver(response.data) : item)));
                toast(getBackendErrorMessage(response, 'Driver status updated.'), { type: 'success' });
            } else {
                toast(getBackendErrorMessage(response), { type: 'error' });
            }
        }).finally(() => setSavingId(null));
    };

    const fetchFilteredData = (newFilters = {}) => {
        if ((filters.search_text || '').trim() === (newFilters.search_text || '').trim()) return;
        setFilters(newFilters);
        setCurrentPage(1);
    };

    const keyMapping = [
        { key: 'driver_name', label: 'Driver Name' },
        { key: 'contact_number', label: 'Contact Number' },
        { key: 'email', label: 'Email ID' },
        { key: 'added_on', label: 'Added On' },
        { key: 'inactive_since', label: 'Inactive Since' },
        {
            key: 'is_active',
            label: 'Status',
            relatedKeys: ['id'],
            format: (row) => (
                <div className={styles.toggleCell}>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={row.is_active}
                        aria-label={`${row.driver_name} active`}
                        className={`${styles.toggle} ${row.is_active ? styles.toggleOn : ''}`}
                        disabled={!canEdit || savingId === row.id}
                        onClick={() => toggleDriver(row)}
                    />
                    <span className={row.is_active ? styles.resolved : styles.inactive}>
                        {row.is_active ? 'Active' : 'Inactive'}
                    </span>
                </div>
            ),
        },
    ];

    return (
        <>
            <SubHeader
                heading="Valet Drivers"
                hideAddButton
                hideFilterButton
                fetchFilteredData={fetchFilteredData}
                filterValues={filters}
                searchTerm={searchTerm}
                count={totalCount}
            />

            {loading ? (
                <Loader />
            ) : rows.length === 0 ? (
                <EmptyList tableHeaders={tableHeaders} message="No data available" />
            ) : (
                <>
                    <List tableHeaders={tableHeaders} listData={rows} keyMapping={keyMapping} pageHeading="Valet Drivers" hideActionCell />
                    <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
                </>
            )}
        </>
    );
};

export default StationValetChargingList;
