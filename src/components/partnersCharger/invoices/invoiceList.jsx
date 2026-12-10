import { useEffect, useState } from 'react';
import List from '../../SharedComponent/List/List';
import SubHeader from '../../SharedComponent/SubHeader/SubHeader';
import Pagination from '../../SharedComponent/Pagination/Pagination';
import { postRequestWithToken } from '../../../api/Requests';
import { useNavigate } from 'react-router-dom';
import Loader from '../../SharedComponent/Loader/Loader';
import EmptyList from '../../SharedComponent/EmptyList/EmptyList';
import { formatMoney, normalizePartnerInvoiceRow } from '../../../utils/partnerInvoice';

const TABLE_HEADERS = ['Invoice ID', 'Customer', 'Station', 'Billing Month', 'Total (AED)', 'Status', 'Action'];

const InvoiceList = () => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const [invoiceList, setInvoiceList] = useState([]);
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

    // Create Invoice is disabled for the partner charger invoice section.
    // const addButtonProps = {
    //     heading : 'Create Invoice',
    //     link    : '/partners/create-invoice',
    // };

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

        postRequestWithToken('partner-charge-invoice-list', payload, (response) => {
            const isSuccess = response.code === 200 || Number(response.status) === 1;
            if (isSuccess) {
                const rows = Array.isArray(response?.data) ? response.data : [];
                setInvoiceList(rows.map(normalizePartnerInvoiceRow));
                setTotalPages(response?.total_page || response?.total_pages || 1);
                setTotalCount(response?.total ?? response?.total_count ?? rows.length);
            } else {
                setInvoiceList([]);
                setTotalCount(0);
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

    return (
        <div className="main-container">
            <SubHeader
                heading="Invoices"
                // addButtonProps={addButtonProps}
                filterValues={filters}
                fetchFilteredData={(newFilters = {}) => {
                    setFilters(newFilters);
                    setCurrentPage(1);
                }}
                searchTerm={searchTerm}
                count={totalCount}
            />
            {loading ? <Loader /> : invoiceList.length === 0 ? (
                <EmptyList tableHeaders={TABLE_HEADERS} message="No data available" />
            ) : (
                <>
                    <List
                        tableHeaders={TABLE_HEADERS}
                        pageHeading="Partner Invoices"
                        listData={invoiceList}
                        keyMapping={[
                            { key: 'invoice_id', label: 'Invoice ID' },
                            { key: 'customer_name', label: 'Customer' },
                            { key: 'station_name', label: 'Station' },
                            { key: 'billing_month', label: 'Billing Month' },
                            { key: 'total_amount', label: 'Total (AED)', format: (value) => formatMoney(value) },
                            { key: 'invoice_status', label: 'Status' },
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

export default InvoiceList;
