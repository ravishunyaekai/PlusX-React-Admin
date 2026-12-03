import { useEffect, useState } from 'react';
import List from '../../SharedComponent/List/List';
import SubHeader from '../../SharedComponent/SubHeader/SubHeader';
import Pagination from '../../SharedComponent/Pagination/Pagination';
import { postRequestWithToken } from '../../../api/Requests';
import { useNavigate } from 'react-router-dom';
import Loader from '../../SharedComponent/Loader/Loader';
import EmptyList from '../../SharedComponent/EmptyList/EmptyList';

const TABLE_HEADERS = ['Client ID', 'Client Name', 'Mobile', 'Actions'];

const normalizeClientRow = (row = {}) => {
    const mobile = row.mobile_number ?? row.contact_number ?? row.manager_contact_no ?? '';
    const country = row.country_code ? String(row.country_code).trim() : '';
    return {
        ...row,
        client_id     : row.client_id ?? row.id ?? '',
        client_name   : row.client_name ?? row.name ?? '',
        mobile_number : [country, mobile].filter(Boolean).join(' '),
    };
};

const ClientList = () => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const [clientList, setClientList] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [filters, setFilters] = useState({
        start_date  : null,
        end_date    : null,
        search_text : '',
    });
    const [loading, setLoading] = useState(false);

    const searchTerm = [{
        label : 'Search',
        name  : 'search_text',
        type  : 'text',
    }];

    const addButtonProps = {
        heading : 'Add Client',
        link    : '/partners/add-client',
    };

    const fetchList = (page, appliedFilters = {}) => {
        setLoading(true);
        const payload = {
            userId  : userDetails?.user_id,
            email   : userDetails?.email,
            page_no : page,
        };
        const search = String(appliedFilters.search_text ?? '').trim();
        if (search) payload.search_text = search;
        if (appliedFilters.start_date && appliedFilters.end_date) {
            payload.start_date = appliedFilters.start_date;
            payload.end_date = appliedFilters.end_date;
        }

        postRequestWithToken('partner-client-list', payload, (response) => {
            const isSuccess = response.code === 200 || Number(response.status) === 1;
            if (isSuccess) {
                const rows = Array.isArray(response?.data) ? response.data : [];
                setClientList(rows.map(normalizeClientRow));
                setTotalPages(response?.total_page || response?.total_pages || 1);
                setTotalCount(response?.total ?? response?.total_count ?? rows.length);
            } else {
                console.log('error in partner-client-list api', response);
                setClientList([]);
            }
            setLoading(false);
        });
    };

    useEffect(() => {
        if (!userDetails || !userDetails.access_token) {
            navigate('/login');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!userDetails?.access_token) return;
        fetchList(currentPage, filters);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentPage, filters]);

    const fetchFilteredData = (newFilters = {}) => {
        setFilters(newFilters);
        setCurrentPage(1);
    };

    return (
        <div className="main-container">
            <SubHeader
                heading="Clients"
                addButtonProps={addButtonProps}
                filterValues={filters}
                fetchFilteredData={fetchFilteredData}
                searchTerm={searchTerm}
                count={totalCount}
            />
            {loading ? <Loader /> : clientList.length === 0 ? (
                <EmptyList tableHeaders={TABLE_HEADERS} message="No data available" />
            ) : (
                <>
                    <List
                        tableHeaders={TABLE_HEADERS}
                        pageHeading="Clients"
                        listData={clientList}
                        keyMapping={[
                            { key: 'client_id',     label: 'Client ID' },
                            { key: 'client_name',   label: 'Client Name' },
                            { key: 'mobile_number', label: 'Mobile' },
                        ]}
                    />
                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={setCurrentPage}
                    />
                </>
            )}
        </div>
    );
};

export default ClientList;
