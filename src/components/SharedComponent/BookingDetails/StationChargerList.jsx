import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './history.module.css';
import Pagination from '../Pagination/Pagination';
import GenericTable from './GenericTable';
import { postRequestWithToken } from '../../../api/Requests';
import Eye from '../../../assets/images/ViewEye.svg';

const display = (value) => (value == null || value === '' ? '—' : value);

const StationChargerList = ({ stationId }) => {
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
        postRequestWithToken('partner-charger-list', payload, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok) {
                const list = Array.isArray(response?.data) ? response.data : [];
                setRows(list.map((row) => ({
                    charger_id  : display(row.charger_id ?? row.id),
                    station     : display(row.station_name ?? row.station_id ?? row.station),
                    type        : display(row.charger_type ?? row.type),
                    rated_power : display(row.rated_power_kw ?? row.rated_power),
                    connectors  : display(row.connector_count ?? row.no_of_connector ?? row.number_of_connectors ?? row.connectors),
                    status      : display(row.charger_status ?? row.status),
                    raw_id      : row.charger_id ?? row.id,
                })));
                setTotalPages(response?.total_page || 1);
            } else {
                setRows([]);
                setTotalPages(1);
            }
        });
    }, [stationId, currentPage]);

    const columns = [
        { label: 'Charger ID', field: 'charger_id' },
        { label: 'Station', field: 'station' },
        { label: 'Type', field: 'type' },
        { label: 'Rated Power', field: 'rated_power' },
        { label: 'Connectors', field: 'connectors' },
        { label: 'Status', field: 'status' },
        {
            label  : 'Action',
            field  : 'raw_id',
            render : (_value, row) => (
                <div className={styles.editContent}>
                    <img
                        src={Eye}
                        alt="View charger"
                        onClick={() => row.raw_id && navigate(`/partners/charger-details/${row.raw_id}`)}
                    />
                </div>
            ),
        },
    ];

    return (
        <div className={styles.addressListContainer}>
            <div className={styles.brandHistorySection}>
                <span className={styles.sectionTitle}>Charger List</span>
            </div>
            <GenericTable columns={columns} data={rows} />
            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
        </div>
    );
};

export default StationChargerList;
