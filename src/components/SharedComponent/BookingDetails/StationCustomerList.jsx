import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './history.module.css';
import Pagination from '../Pagination/Pagination';
import GenericTable from './GenericTable';
import { postRequestWithToken } from '../../../api/Requests';
import Eye from '../../../assets/images/ViewEye.svg';

const display = (value) => (value == null || value === '' ? '—' : value);

const StationCustomerList = ({ stationId }) => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const [rows, setRows] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    useEffect(() => {
        if (!stationId) {
            setRows([]);
            return;
        }
        const payload = {
            userId     : userDetails?.user_id,
            email      : userDetails?.email,
            station_id : String(stationId).trim(),
            page_no    : currentPage,
        };
        postRequestWithToken('partner-customer-list', payload, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok) {
                const list = Array.isArray(response?.data) ? response.data : [];
                setRows(list.map((row) => ({
                    customer_id   : display(row.customer_id ?? row.id),
                    customer_name : display(row.customer_name ?? row.name),
                    mobile_number : display(row.mobile_number ?? row.contact_number ?? row.manager_contact_no),
                    email         : display(row.customer_email ?? row.email),
                    station       : display(row.station_name ?? row.station_id),
                    raw_id        : row.customer_id ?? row.id,
                })));
                setTotalPages(response?.total_page || 1);
            } else {
                setRows([]);
                setTotalPages(1);
            }
        });
    }, [stationId, currentPage]);

    const columns = [
        { label: 'Customer ID', field: 'customer_id' },
        { label: 'Customer Name', field: 'customer_name' },
        { label: 'Mobile Number', field: 'mobile_number' },
        { label: 'Email', field: 'email' },
        { label: 'Station', field: 'station' },
        {
            label  : 'Action',
            field  : 'raw_id',
            render : (_value, row) => (
                <div className={styles.editContent}>
                    <img
                        src={Eye}
                        alt="View customer"
                        onClick={() => row.raw_id && navigate(`/partners/customer-details/${row.raw_id}`)}
                    />
                </div>
            ),
        },
    ];

    return (
        <div className={styles.addressListContainer}>
            <div className={styles.brandHistorySection}>
                <span className={styles.sectionTitle}>Customer List</span>
            </div>
            <GenericTable columns={columns} data={rows} />
            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
        </div>
    );
};

export default StationCustomerList;
