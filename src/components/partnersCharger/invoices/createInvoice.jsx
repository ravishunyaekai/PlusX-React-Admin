import { useEffect, useState } from 'react';
import Select from 'react-select';
import DatePicker from 'react-datepicker';
import moment from 'moment';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-datepicker/dist/react-datepicker.css';
import 'react-toastify/dist/ReactToastify.css';
import styles from '../stations/addPartnerStation.module.css';
import invoiceStyles from '../../SharedComponent/Invoice/invoice.module.css';
import { postRequestWithToken } from '../../../api/Requests';
import { getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
import { mapStationListToOptions } from '../../../utils/partnerChargerFormHelpers';
import { formatMoney, mapPartnerInvoicePreviewFromApi } from '../../../utils/partnerInvoice';

const postAsync = (endpoint, payload) => new Promise((resolve) => {
    postRequestWithToken(endpoint, payload, (response) => resolve(response || {}));
});

const isOk = (response) => response?.code === 200 || Number(response?.status) === 1;

const pickMessage = (response, fallback) => {
    const msg = response?.message;
    if (Array.isArray(msg)) return msg[0] || fallback;
    return msg || fallback;
};

const CreateInvoice = () => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const [stationOptions, setStationOptions] = useState([]);
    const [station, setStation] = useState(null);
    const [customerId, setCustomerId] = useState('');
    const [customer, setCustomer] = useState(null);
    const [billingMonth, setBillingMonth] = useState(new Date());
    const [preview, setPreview] = useState(null);
    const [loadingPreview, setLoadingPreview] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    const today = new Date();
    const minDate = new Date(today.getFullYear(), today.getMonth() - 2, 1);
    const maxDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    useEffect(() => {
        if (!userDetails?.access_token) {
            navigate('/login');
            return;
        }
        postRequestWithToken('all-partner-station-list', {
            userId : userDetails.user_id,
            email  : userDetails.email,
        }, (response) => {
            if (isOk(response)) setStationOptions(mapStationListToOptions(response.data));
        });
    }, []);

    const loadPreview = async (selectedCustomer, month, selectedStation) => {
        if (!selectedCustomer?.customer_id || !selectedStation?.value || !month) {
            setPreview(null);
            return;
        }
        setLoadingPreview(true);
        const response = await postAsync('get-partner-invoice-data', {
            userId        : userDetails.user_id,
            email         : userDetails.email,
            station_id    : selectedStation.value,
            customer_id   : selectedCustomer.customer_id,
            invoice_month : moment(month).format('YYYY-MM-DD'),
        });
        if (!isOk(response) || !response.data) {
            setPreview(null);
            setLoadingPreview(false);
            toast(getBackendErrorMessage(response, 'Could not load invoice preview.'), { type: 'error' });
            return;
        }
        setPreview(mapPartnerInvoicePreviewFromApi(response.data, selectedCustomer));
        setLoadingPreview(false);
    };

    const fetchCustomer = async (id, selectedStation, month) => {
        if (!selectedStation?.value || !id) {
            setCustomer(null);
            setPreview(null);
            return;
        }
        setLoadingPreview(true);
        const response = await postAsync('partner-customer-details', {
            userId      : userDetails.user_id,
            email       : userDetails.email,
            customer_id : id,
        });
        if (!isOk(response) || !response.data?.customer_id) {
            setCustomer(null);
            setPreview(null);
            setLoadingPreview(false);
            toast(getBackendErrorMessage(response, 'Customer not found.'), { type: 'error' });
            return;
        }
        const details = response.data;
        if (details.station_id && String(details.station_id) !== String(selectedStation.value)) {
            setCustomer(null);
            setPreview(null);
            setLoadingPreview(false);
            toast('This customer is not assigned to the selected station.', { type: 'error' });
            return;
        }
        setCustomer(details);
        await loadPreview(details, month, selectedStation);
    };

    const handleStation = (option) => {
        setStation(option);
        setErrors((prev) => ({ ...prev, station: '' }));
        setCustomer(null);
        setPreview(null);
        const id = customerId.trim();
        if (option?.value && id) fetchCustomer(id, option, billingMonth);
    };

    const handleCustomerId = (event) => {
        setCustomerId(event.target.value);
        setErrors((prev) => ({ ...prev, customerId: '' }));
        setCustomer(null);
        setPreview(null);
    };

    const handleCustomerLookup = () => {
        const id = customerId.trim();
        if (!id || !station?.value) return;
        fetchCustomer(id, station, billingMonth);
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        const nextErrors = {};
        if (!station) nextErrors.station = 'Station is required.';
        if (!customerId.trim()) nextErrors.customerId = 'Customer ID is required.';
        if (!customer?.customer_name) nextErrors.customerName = 'Customer Name is required.';
        if (!billingMonth) nextErrors.billingMonth = 'Billing Month is required.';
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length) {
            toast.error('Some fields are missing');
            return;
        }
        if (!preview?.hasPaidUsage) {
            toast('No completed charging sessions found for this month.', { type: 'error' });
            return;
        }
        setSubmitting(true);
        postRequestWithToken('create-partner-charge-invoice', {
            userId        : userDetails.user_id,
            email         : userDetails.email,
            station_id    : station.value,
            customer_id   : customer.customer_id,
            invoice_month : moment(billingMonth).format('YYYY-MM-DD'),
        }, (response) => {
            if (isOk(response)) {
                toast(pickMessage(response, 'Invoice created'), { type: 'success' });
                setTimeout(() => navigate('/partners/invoice-list'), 800);
            } else {
                toast(getBackendErrorMessage(response), { type: 'error' });
                setSubmitting(false);
            }
        });
    };

    const usedKwh = preview ? formatMoney(preview.paidKwh) : '';
    const allocatedKwh = preview ? formatMoney(preview.kwhAllocation) : '';
    const energyKwh = preview ? formatMoney(preview.paidKwh) : '';
    const overtime = preview ? preview.overtimeMinutes : '';

    return (
        <div className={styles.addShopContainer}>
            <div className={styles.addHeading}>Create Invoice</div>
            <div className={styles.addShopFormSection}>
                <ToastContainer />
                <form className={styles.formSection} onSubmit={handleSubmit}>
                    <div className={styles.row}>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Station</label>
                            <Select
                                className={styles.addShopSelect}
                                options={stationOptions}
                                value={station}
                                onChange={handleStation}
                                placeholder="Select Station"
                                isClearable
                            />
                            {errors.station && !station && (
                                <p className="error" style={{ color: 'red' }}>{errors.station}</p>
                            )}
                        </div>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel} htmlFor="customerId">Customer ID</label>
                            <input
                                type="text"
                                autoComplete="off"
                                id="customerId"
                                placeholder="Enter customer ID..."
                                className={styles.inputField}
                                value={customerId}
                                onChange={handleCustomerId}
                                onBlur={handleCustomerLookup}
                            />
                            {errors.customerId && customerId.trim() === '' && (
                                <p className="error" style={{ color: 'red' }}>{errors.customerId}</p>
                            )}
                        </div>
                    </div>

                    <div className={styles.row}>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel} htmlFor="customerName">Customer Name</label>
                            <input
                                type="text"
                                id="customerName"
                                placeholder="Customer name"
                                className={styles.inputField}
                                value={customer?.customer_name || ''}
                                disabled
                            />
                            {errors.customerName && !customer?.customer_name && (
                                <p className="error" style={{ color: 'red' }}>{errors.customerName}</p>
                            )}
                        </div>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel} htmlFor="billingMonth">Billing Month</label>
                            <div className={styles.datePickerWrapper}>
                                <DatePicker
                                    className={styles.inputCharger}
                                    selected={billingMonth}
                                    onChange={(date) => {
                                        setBillingMonth(date);
                                        if (customer?.customer_id && station?.value) loadPreview(customer, date, station);
                                    }}
                                    minDate={minDate}
                                    maxDate={maxDate}
                                    dateFormat="MMMM yyyy"
                                    placeholderText="Select Start Date"
                                    showMonthYearPicker
                                />
                            </div>
                        </div>
                    </div>

                    <div className={invoiceStyles.invoiceMainContainer} style={{ height: 'auto', background: 'transparent', padding: 0 }}>
                        <div className={invoiceStyles.invoiceSection}>
                            <div className={invoiceStyles.container}>
                                <table className={invoiceStyles.table} style={{ width: '100%' }}>
                                    <tbody>
                                        <tr>
                                            <td colSpan="2">
                                                <table style={{ width: '100%', borderSpacing: 0, marginTop: '16px' }}>
                                                    <tbody>
                                                        <tr className={invoiceStyles.serviceItem}>
                                                            <td>Customer Name</td>
                                                            <td className={invoiceStyles.amountRightAlign}>{customer?.customer_name || ''}</td>
                                                        </tr>
                                                        <tr className={invoiceStyles.serviceItem}>
                                                            <td>Kwh Used/ Allocated</td>
                                                            <td className={invoiceStyles.amountRightAlign}>{usedKwh} / {allocatedKwh} kWh</td>
                                                        </tr>
                                                        <tr className={invoiceStyles.serviceItem}>
                                                            <td>Energy Charge ({energyKwh} kWh)</td>
                                                            <td className={invoiceStyles.amountRightAlign}>AED {preview ? formatMoney(preview.energyAmount) : ''}</td>
                                                        </tr>
                                                        <tr className={invoiceStyles.serviceItem}>
                                                            <td>Over Time ({overtime} Min)</td>
                                                            <td className={invoiceStyles.amountRightAlign}>AED {preview ? formatMoney(preview.extraCharge) : ''}</td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </td>
                                        </tr>
                                        <tr className={invoiceStyles.serviceItem}>
                                            <td style={{ width: '60%', textAlign: 'left' }}>
                                                <p className={invoiceStyles.totalAmountLabel}>Total Amount :</p>
                                            </td>
                                            <td className={invoiceStyles.amountRightAlign}>
                                                <p className={invoiceStyles.totalAmountValue}>
                                                    AED {preview ? formatMoney(preview.totalAmount) : ''}
                                                </p>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <div className={styles.editButton}>
                        <button className={styles.editCancelBtn} type="button" onClick={() => navigate('/partners/invoice-list')}>
                            Cancel
                        </button>
                        <button disabled={submitting || loadingPreview} type="submit" className={styles.editSubmitBtn}>
                            {submitting ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2"></span>
                                    Submit...
                                </>
                            ) : (
                                'Create Invoice'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateInvoice;