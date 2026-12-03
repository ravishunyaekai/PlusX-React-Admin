import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import moment from 'moment';
import { toast, ToastContainer } from 'react-toastify';
import styles from '../stations/station.module.css';
import BookingDetailsHeader from '../../SharedComponent/Details/BookingDetails/BookingDetailsHeader';
import BookingLeftDetails from '../../SharedComponent/BookingDetails/BookingLeftDetails.jsx';
import { postRequestWithToken } from '../../../api/Requests';
import { getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
import 'react-toastify/dist/ReactToastify.css';

const money = (value) => Number(value || 0).toFixed(2);

const formatCreatedAt = (value) => {
    if (!value) return '';
    const parsed = moment(value);
    return parsed.isValid() ? parsed.format('DD MMM YYYY h:mm A') : value;
};

const formatBillingMonth = (value) => {
    const text = String(value ?? '').trim();
    if (!text) return '';
    if (text.includes(' - ')) return text;
    const parsed = moment(text, ['YYYY-MM-DD', 'YYYY-MM', 'MMMM YYYY', 'MMMM - YYYY'], true);
    return parsed.isValid() ? parsed.format('MMMM - YYYY') : text;
};

const InvoiceDetails = () => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const { invoiceId } = useParams();
    const [invoiceDetails, setInvoiceDetails] = useState();

    useEffect(() => {
        if (!userDetails?.access_token) {
            navigate('/login');
            return;
        }
        if (!invoiceId) return;
        postRequestWithToken('partner-charge-invoice-detail', {
            userId     : userDetails.user_id,
            email      : userDetails.email,
            invoice_id : String(invoiceId).trim(),
        }, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok) setInvoiceDetails(response.data || {});
            else toast(getBackendErrorMessage(response), { type: 'error' });
        });
    }, [invoiceId]);

    const headerTitles = {
        bookingIdTitle       : 'Invoice ID',
        customerDetailsTitle : 'Customer Details',
    };
    const content = {
        bookingId       : invoiceDetails?.invoice_id || invoiceId,
        createdAt       : formatCreatedAt(invoiceDetails?.created_at),
        customerName    : invoiceDetails?.customer_name,
        customerContact : invoiceDetails?.customer_email || invoiceDetails?.email,
    };

    const sectionTitles1 = {
        station_name : 'Station Name',
        emirates     : 'Emirates',
        address      : 'Full Address',

        no_of_session : 'No. Of Session',
        kwh_allocated : 'kWh Allocation/Month',
        billing_month : 'Billing Month',

        total_consumption  : 'Total Consumption',
        per_kwh_charge     : 'Per kWh Charge (AED)',
        energy_price_total : 'Energy KWH Price',

        over_time_min        : 'Over Time ( Min)',
        extra_charge_per_min : 'Extra Charge/Min Over Allocated Time (AED)',
        extra_charge_total   : 'Extra Charge (AED)',

        subtotal     : 'Sub Total',
        vat_amt      : 'Vat (5%)',
        total_amount : 'Total Amount',
        status       : 'Status',
    };
    const sectionContent1 = {
        station_name : invoiceDetails?.station_name,
        emirates     : invoiceDetails?.emirates,
        address      : invoiceDetails?.address || invoiceDetails?.customer_address,

        no_of_session : invoiceDetails?.no_of_session,
        kwh_allocated : invoiceDetails?.kwh_allocated ?? invoiceDetails?.kwh_allocation_per_month,
        billing_month : formatBillingMonth(invoiceDetails?.billing_month),

        total_consumption  : money(invoiceDetails?.total_consumption),
        per_kwh_charge     : money(invoiceDetails?.per_kwh_charge),
        energy_price_total : money(invoiceDetails?.energy_price_total ?? invoiceDetails?.energy_amount),

        over_time_min        : invoiceDetails?.over_time_min,
        extra_charge_per_min : invoiceDetails?.extra_charge_per_min ?? invoiceDetails?.extra_charge_per_min_aed,
        extra_charge_total   : money(invoiceDetails?.extra_charge_total ?? invoiceDetails?.extra_charge),

        subtotal     : money(invoiceDetails?.subtotal),
        vat_amt      : money(invoiceDetails?.vat ?? invoiceDetails?.vat_amt),
        total_amount : money(invoiceDetails?.total_amount),
        status       : invoiceDetails?.invoice_status || invoiceDetails?.status,
    };

    return (
        <div className="main-container">
            <ToastContainer />
            <BookingDetailsHeader content={content} titles={headerTitles} type="chargerInstallation" />
            <div className={styles.bookingLeftContainer}>
                <BookingLeftDetails titles={sectionTitles1} content={sectionContent1} />
            </div>
        </div>
    );
};

export default InvoiceDetails;
