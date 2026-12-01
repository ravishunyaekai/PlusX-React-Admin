import { useEffect, useState } from 'react';
import List from '../../SharedComponent/List/List';
import SubHeader from '../../SharedComponent/SubHeader/SubHeader';
import Pagination from '../../SharedComponent/Pagination/Pagination';
import { postRequestWithToken } from '../../../api/Requests';
import { useNavigate } from 'react-router-dom';
import Loader from '../../SharedComponent/Loader/Loader';
import EmptyList from '../../SharedComponent/EmptyList/EmptyList';

const TABLE_HEADERS = ['Customer ID', 'Customer Name', 'Mobile Number', 'Email', 'Station', 'Action'];

const normalizeCustomerRow = (row = {}) => ({
    ...row,
    customer_id   : row.customer_id ?? row.id ?? '',
    customer_name : row.customer_name ?? row.name ?? '',
    mobile_number : row.mobile_number ?? row.contact_number ?? row.manager_contact_no ?? '',
    email         : row.customer_email ?? row.email ?? '',
    station       : row.station_name ?? row.station_id ?? '',
});

const CustomerList = () => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const [customerList, setCustomerList] = useState([]);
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
        heading : 'Add Customer',
        link    : '/partners/add-customer',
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

        postRequestWithToken('partner-customer-list', payload, (response) => {
            const isSuccess = response.code === 200 || Number(response.status) === 1;
            if (isSuccess) {
                const rows = Array.isArray(response?.data) ? response.data : [];
                setCustomerList(rows.map(normalizeCustomerRow));
                setTotalPages(response?.total_page || response?.total_pages || 1);
                setTotalCount(response?.total ?? response?.total_count ?? rows.length);
            } else {
                console.log('error in partner-customer-list api', response);
                setCustomerList([]);
            }
            setLoading(false);
        });
    };

    useEffect(() => {
        if (!userDetails || !userDetails.access_token) {
            navigate('/login');
        }
    }, []);

    useEffect(() => {
        if (!userDetails?.access_token) return;
        fetchList(currentPage, filters);
    }, [currentPage, filters]);

    const fetchFilteredData = (newFilters = {}) => {
        setFilters(newFilters);
        setCurrentPage(1);
    };

    return (
        <div className="main-container">
            <SubHeader
                heading="Customers"
                addButtonProps={addButtonProps}
                filterValues={filters}
                fetchFilteredData={fetchFilteredData}
                searchTerm={searchTerm}
                count={totalCount}
            />
            {loading ? <Loader /> : customerList.length === 0 ? (
                <EmptyList tableHeaders={TABLE_HEADERS} message="No data available" />
            ) : (
                <>
                    <List
                        tableHeaders={TABLE_HEADERS}
                        pageHeading="Customers"
                        listData={customerList}
                        keyMapping={[
                            { key: 'customer_id',   label: 'Customer ID' },
                            { key: 'customer_name', label: 'Customer Name' },
                            { key: 'mobile_number', label: 'Mobile Number' },
                            { key: 'email',         label: 'Email' },
                            { key: 'station',       label: 'Station' },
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

export default CustomerList;
