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
import {
    formatPartnerDate, maintenanceChargerLabel, maintenanceIssueLabel,
} from '../../../utils/partnerMaintenanceHelpers';

const display = (value) => (value == null || value === '' ? '—' : value);

const searchTerm = [{ label: 'search', name: 'search_text', type: 'text' }];

const tableHeaders = ['Ticket ID', 'Charger', 'Issue', 'Reason', 'Date', 'Assigned To', 'Status', 'Action'];

const keyMapping = [
    { key: 'ticket_id', label: 'Ticket ID' },
    { key: 'charger', label: 'Charger' },
    {
        key: 'issue',
        label: 'Issue',
        format: (value) => <span className={styles.issue} title={value}>{value}</span>,
    },
    { key: 'reason', label: 'Reason' },
    { key: 'date', label: 'Date' },
    { key: 'assigned_to', label: 'Assigned To' },
    {
        key: 'status',
        label: 'Status',
        format: (value) => (
            <span className={value === 'Resolved' ? styles.resolved : styles.scheduled}>{value}</span>
        ),
    },
];

const StationMaintenanceList = ({ stationId }) => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const [rows, setRows] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [filters, setFilters] = useState({ start_date: null, end_date: null });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!stationId) {
            setRows([]);
            return undefined;
        }
        let cancelled = false;
        setLoading(true);
        postRequestWithToken('partner-maintenance-list', {
            userId      : userDetails?.user_id,
            email       : userDetails?.email,
            station_id  : String(stationId).trim(),
            page_no     : currentPage,
            search_text : (filters.search_text || '').trim(),
        }, (response) => {
            if (cancelled) return;
            if (response.code === 200 || Number(response.status) === 1) {
                const list = Array.isArray(response.data) ? response.data : [];
                setRows(list.map((row) => ({
                    ticket_id   : display(row.ticket_id),
                    charger     : maintenanceChargerLabel(row),
                    issue       : maintenanceIssueLabel(row),
                    reason      : display(row.reason),
                    date        : formatPartnerDate(row.maintenance_date),
                    assigned_to : display(row.maintenance_done_by),
                    status      : display(row.maintenance_status),
                })));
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

    const fetchFilteredData = (newFilters = {}) => {
        if ((filters.search_text || '').trim() === (newFilters.search_text || '').trim()) return;
        setFilters(newFilters);
        setCurrentPage(1);
    };

    return (
        <>
            <SubHeader
                heading="Maintenance List"
                addButtonProps={{
                    heading : 'Add Maintenance Schedule',
                    link    : `/partners/add-maintenance/${encodeURIComponent(String(stationId ?? '').trim())}`,
                }}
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
                    <List tableHeaders={tableHeaders} listData={rows} keyMapping={keyMapping} pageHeading="Maintenance" />
                    <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
                </>
            )}
        </>
    );
};

export default StationMaintenanceList;
