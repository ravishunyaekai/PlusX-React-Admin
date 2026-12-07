import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './history.module.css';
import Pagination from '../Pagination/Pagination';
import GenericTable from './GenericTable';
import { postRequestWithToken } from '../../../api/Requests';
import { formatMoney, normalizePartnerInvoiceRow } from '../../../utils/partnerInvoice';
import Eye from '../../../assets/images/ViewEye.svg';

const display = (value) => (value == null || value === '' ? '—' : value);

const StationInvoiceList = ({ stationId }) => {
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
        postRequestWithToken('partner-charge-invoice-list', payload, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok) {
                const list = Array.isArray(response?.data) ? response.data : [];
                setRows(list.map((row) => {
                    const item = normalizePartnerInvoiceRow(row);
                    return {
                        invoice_id     : display(item.invoice_id),
                        customer_name  : display(item.customer_name),
                        station_name   : display(item.station_name),
                        billing_month  : display(item.billing_month),
                        total_amount   : formatMoney(item.total_amount),
                        invoice_status : display(item.invoice_status),
                        raw_id         : item.invoice_id,
                    };
                }));
                setTotalPages(response?.total_page || 1);
            } else {
                setRows([]);
                setTotalPages(1);
            }
        });
    }, [stationId, currentPage]);

    const columns = [
        { label: 'Invoice ID', field: 'invoice_id' },
        { label: 'Customer', field: 'customer_name' },
        { label: 'Station', field: 'station_name' },
        { label: 'Billing Month', field: 'billing_month' },
        { label: 'Total (AED)', field: 'total_amount' },
        { label: 'Status', field: 'invoice_status' },
        {
            label  : 'Action',
            field  : 'raw_id',
            render : (_value, row) => (
                <div className={styles.editContent}>
                    <img
                        src={Eye}
                        alt="View invoice"
                        onClick={() => row.raw_id && navigate(`/partners/invoice-details/${row.raw_id}`)}
                    />
                </div>
            ),
        },
    ];

    return (
        <div className={styles.addressListContainer}>
            <div className={styles.brandHistorySection}>
                <span className={styles.sectionTitle}>Invoice List</span>
            </div>
            <GenericTable columns={columns} data={rows} />
            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
        </div>
    );
};

export default StationInvoiceList;
