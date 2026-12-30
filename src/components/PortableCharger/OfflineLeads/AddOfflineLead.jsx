import React, { useState, useEffect, useRef } from "react";
import styles from './addOfflineLead.module.css';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { postRequestWithToken, postRequestWithTokenAndFile } from '../../../api/Requests';
import { toast, ToastContainer } from "react-toastify";
import 'react-toastify/dist/ReactToastify.css';
import Select from "react-select";
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import { AiOutlineClose } from 'react-icons/ai';
import UploadIcon from '../../../assets/images/uploadicon.svg';
import PdfIcon from '../../../assets/images/PdfIcon.svg';
import { applyBackendFieldErrors, getBackendErrorMessage, OFFLINE_RSA_ERROR_FIELDS } from '../../../utils/mapBackendErrorsToFields';
import { reasonForNonConversionOptions, shouldShowOfflineVanField } from './offlineLeadConstants';
import { sortSelectOptionsOtherLast, sortVehicleBrandList } from '../../../utils/sortVehicleBrandOptions';
import InputMask from 'react-input-mask';

const batteryLevelOption = [
    { value : '0',  label : '0%' },
    { value : '1',  label : 'More than 5%' },
];
const jumpStartOption = [
    { value : '1',  label : 'Yes' },
    { value : '0',  label : 'No' },
];
const bookingStatusOption = [
    { value : 'CNF', label : 'Confirmed' },
    { value : 'NC',  label : 'Not Converted' },
    { value : 'PU',  label : 'Completed' },
    { value : 'C',   label : 'Cancelled' },
];
const incompleteBookingStatusValues = ['NC'];
const defaultIncompleteBookingStatus =
    bookingStatusOption.find((option) => option.value === 'NC') || null;
const modeOfPaymentOption = [
    { value : 'Cash',   label : 'Cash' },
    { value : 'Online', label : 'Online' },
];
const emiratesOption = [
    { value : 'Abu Dhabi',      label : 'Abu Dhabi' },
    { value : 'Ajman',          label : 'Ajman' },
    { value : 'Dubai',          label : 'Dubai' },
    { value : 'Fujairah',       label : 'Fujairah' },
    { value : 'Ras Al Khaimah', label : 'Ras Al Khaimah' },
    { value : 'Sharjah',        label : 'Sharjah' },
    { value : 'Umm Al Quwain',  label : 'Umm Al Quwain' },
];
const ALLOWED_PROOF_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
const MIN_MOBILE_DIGITS = 8;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isValidLocationUrl = (value) => {
    try {
        const url = new URL(value.trim());
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
        return false;
    }
};

const isValidEmailFormat = (value) => EMAIL_REGEX.test(String(value || '').trim());

const AddOfflineLead = () => {
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate    = useNavigate();
    const [searchParams] = useSearchParams();
    const isBookingCompleted = searchParams.get('completed') !== 'no';

    const [errors, setErrors]   = useState({});
    const [loading, setLoading] = useState(false);

    const [packageData, setPackageData]         = useState(null);
    const [customerName, setCustomerName]       = useState('');
    const [phoneValue, setPhoneValue]           = useState('');
    const [phoneCountry, setPhoneCountry]       = useState({ dialCode: '971', countryCode: 'ae' });
    const [customerEmail, setCustomerEmail]     = useState('');
    const [emirates, setEmirates]               = useState(null);
    const [bookingDate, setBookingDate]         = useState('');
    const [customerAddress, setCustomerAddress] = useState('');
    const addressRef                            = useRef(null);

    useEffect(() => {
        const el = addressRef.current;
        if (el) {
            el.style.height = 'auto';
            el.style.height = `${el.scrollHeight}px`;
        }
    }, [customerAddress]);

    const [locationLink, setLocationLink] = useState('');
    const [price, setPrice]               = useState('');

    const [packageOption, setpPackageOption]          = useState([]);
    const [vehicleMakeOption, setVehicleMakeOption]   = useState([]);
    const [vehicleModelOption, setVehicleModelOption] = useState([]);
    const [vehicleMake, setVehicleMake]               = useState(null);
    const [vehicleModel, setVehicleModel]             = useState(null);
    const [batteryLevel, setBatteryLevel]             = useState(null);
    const [jumpStart, setJumpStart]                   = useState(null);

    const [modeOfPayment, setModeOfPayment]           = useState(null);
    const [proofOfTransaction, setProofOfTransaction] = useState(null);
    const [serviceTermsCondition, setServiceTermsCondition] = useState(null);

    const [rsaDriverOption, setRsaDriverOption]           = useState([]);
    const [bookingStatus, setBookingStatus]               = useState(
        isBookingCompleted ? null : defaultIncompleteBookingStatus
    );
    const [bookingCompletedDate, setBookingCompletedDate] = useState('');
    const [bookingCompletedTime, setBookingCompletedTime] = useState('');
    const [bookingCompletedBy, setBookingCompletedBy]     = useState(null);
    const [cancellationRemarks, setCancellationRemarks]   = useState('');
    const [reasonForNonConversion, setReasonForNonConversion] = useState(null);
    const [leadRemarks, setLeadRemarks]                     = useState('');

    const formValuesRef    = useRef({});
    const lastLookupKeyRef = useRef('');
    const lookupTimerRef   = useRef(null);

    const [rsaVanOption, setRsaVanOption] = useState([]);
    const [vanId, setVanId]               = useState(null);
    const showVanField = shouldShowOfflineVanField(isBookingCompleted, bookingStatus?.value);

    useEffect(() => {
        formValuesRef.current = { customerName, customerEmail, emirates, phoneValue, phoneCountry };
    }, [customerName, customerEmail, emirates, phoneValue, phoneCountry]);

    useEffect(() => () => {
        if (lookupTimerRef.current) clearTimeout(lookupTimerRef.current);
    }, []);

    const fetchMasterList = () => {
        const obj = {
            userId : userDetails?.user_id,
            email  : userDetails?.email,
            package_data : 1,
        };
        postRequestWithToken('offline-masters-list', obj, (response) => {
            if (response.code === 200) {
                setpPackageOption( response?.packageLists || [] );
                setVehicleMakeOption(sortVehicleBrandList(response?.vehicleList || []));
                const rsaOptions = (response?.rsaList || []).map((driver) => ({
                    value : driver.rsa_name,
                    label : driver.rsa_name,
                    rsa_id: driver.rsa_id,
                }));
                setRsaDriverOption(rsaOptions);
                const vanOptions = (response?.vanList || []).map((van) => {
                    const podId = van.pod_id ?? van.value;
                    const podName = van.pod_name ?? van.label;
                    return {
                        value : podId,
                        label : podName || podId,
                    };
                });
                setRsaVanOption(vanOptions);
            } else {
                console.log('error in vehicle-brand-list', response);
            }
        });
    };
    useEffect(() => {
        if (!userDetails || !userDetails.access_token) {
            navigate('/login');
            return;
        }
        fetchMasterList();
         
    }, []);

    const handleVehicleMakeChange = (selectedOption) => {
        setVehicleMake(selectedOption);
        setVehicleModel(null);
        setVehicleModelOption(sortSelectOptionsOtherLast(selectedOption?.models || []));
    };

    const handleCancel = () => {
        navigate('/portable-charger/offline-leads');
    };

    const handleBookingStatusChange = (selectedOption) => {
        setBookingStatus(selectedOption);
        setErrors((prev) => ({ ...prev, bookingStatus: '' }));
        if (selectedOption?.value !== 'PU') {
            setBookingCompletedDate('');
            setErrors((prev) => ({ ...prev, bookingCompletedDate: '' }));
        }
        if (selectedOption?.value !== 'NC') {
            setReasonForNonConversion(null);
            setLeadRemarks('');
            setErrors((prev) => ({ ...prev, reasonForNonConversion: '' }));
        }
        if (!shouldShowOfflineVanField(isBookingCompleted, selectedOption?.value)) {
            setVanId(null);
            setErrors((prev) => ({ ...prev, vanId: '' }));
        }
        if (selectedOption?.value === 'C') {
            setBookingCompletedBy(null);
            setModeOfPayment(null);
            setProofOfTransaction(null);
            setServiceTermsCondition(null);
            setErrors((prev) => ({
                ...prev,
                bookingCompletedBy: '',
                modeOfPayment: '',
                proofOfTransaction: '',
                serviceTermsCondition: '',
                bookingCompletedDate: '',
            }));
        } else {
            setCancellationRemarks('');
            setErrors((prev) => ({ ...prev, cancellationRemarks: '' }));
        }
    };

    const getLocalMobile = (phone = phoneValue, country = phoneCountry) => {
        if (!phone || !country?.dialCode) return '';
        return phone.startsWith(country.dialCode)
            ? phone.slice(country.dialCode.length)
            : phone;
    };

    const applyRiderLookupData = (rider) => {
        if (!rider) return;
        const current = formValuesRef.current;

        if (!String(current.customerName || '').trim() && rider.customer_name) {
            setCustomerName(rider.customer_name);
        }
        if (!current.emirates && rider.emirates) {
            const match = emiratesOption.find((option) => option.value === rider.emirates);
            if (match) setEmirates(match);
        }
        if (!String(current.customerEmail || '').trim() && rider.email_id) {
            setCustomerEmail(rider.email_id);
        }

        const localMobile = getLocalMobile(current.phoneValue, current.phoneCountry);
        if (!localMobile && rider.mobile_no) {
            const riderDial = String(rider.country_code || '+971').replace('+', '');
            setPhoneValue(`${riderDial}${rider.mobile_no}`);
            setPhoneCountry((prev) => ({ ...prev, dialCode: riderDial }));
        }

        setErrors((prev) => ({
            ...prev,
            customerName   : '',
            customerMobile : '',
            customerEmail  : '',
            emirates       : '',
        }));
    };

    const lookupRider = ({ mobile, email }) => {
        const mobileNo = String(mobile || '').trim();
        const emailId  = String(email || '').trim();
        if (!mobileNo && !emailId) return;
        if (emailId && !isValidEmailFormat(emailId) && !mobileNo) return;

        const key = `${mobileNo}|${emailId.toLowerCase()}`;
        if (key === lastLookupKeyRef.current) return;
        lastLookupKeyRef.current = key;

        const obj = {
            userId       : userDetails?.user_id,
            email        : userDetails?.email,
            country_code : phoneCountry?.dialCode ? `+${phoneCountry.dialCode}` : '+971',
        };
        if (mobileNo) obj.mobile_no = mobileNo;
        if (emailId && isValidEmailFormat(emailId)) obj.email_id = emailId;

        postRequestWithToken('portable-charging-offline-rider-lookup', obj, (response) => {
            if (response.code === 200 && Number(response.found) === 1 && response.data) {
                applyRiderLookupData(response.data);
            }
        });
    };

    const scheduleRiderLookup = (payload) => {
        if (lookupTimerRef.current) clearTimeout(lookupTimerRef.current);
        lookupTimerRef.current = setTimeout(() => lookupRider(payload), 400);
    };

    const handlePhoneChange = (phone, country) => {
        setPhoneValue(phone);
        setPhoneCountry(country);
        const localMobile = phone.startsWith(country.dialCode)
            ? phone.slice(country.dialCode.length)
            : phone;
        if (localMobile || customerEmail?.trim()) {
            setErrors((prev) => ({ ...prev, customerMobile: '', customerEmail: '' }));
        }
        if (localMobile.length >= MIN_MOBILE_DIGITS) {
            scheduleRiderLookup({ mobile: localMobile, email: customerEmail });
        } else {
            lastLookupKeyRef.current = '';
        }
    };

    const handlePhoneBlur = () => {
        const localMobile = getLocalMobile();
        if (localMobile.length >= MIN_MOBILE_DIGITS) {
            lookupRider({ mobile: localMobile, email: customerEmail });
        }
    };

    const handleEmailChange = (e) => {
        const value = e.target.value;
        setCustomerEmail(value);
        if (value.trim() || getLocalMobile()) {
            setErrors((prev) => ({ ...prev, customerEmail: '', customerMobile: '' }));
        }
        if (isValidEmailFormat(value)) {
            scheduleRiderLookup({ mobile: getLocalMobile(), email: value.trim() });
        } else {
            lastLookupKeyRef.current = '';
        }
    };

    const handleEmailBlur = () => {
        const email = customerEmail.trim();
        if (isValidEmailFormat(email)) {
            lookupRider({ mobile: getLocalMobile(), email });
        }
    };

    const handleProofChange = (event) => {
        const selectedFile = event.target.files[0];
        if (!selectedFile) return;

        if (!ALLOWED_PROOF_TYPES.includes(selectedFile.type)) {
            toast.error('Please upload a PDF, JPG, or PNG file.');
            event.target.value = '';
            return;
        }
        setProofOfTransaction(selectedFile);
        setErrors((prev) => ({ ...prev, proofOfTransaction: '' }));
    };

    const handleRemoveProof = () => {
        setProofOfTransaction(null);
    };

    const handleServiceTermsChange = (event) => {
        const selectedFile = event.target.files[0];
        if (!selectedFile) return;

        if (!ALLOWED_PROOF_TYPES.includes(selectedFile.type)) {
            toast.error('Please upload a PDF, JPG, or PNG file.');
            event.target.value = '';
            return;
        }
        setServiceTermsCondition(selectedFile);
        setErrors((prev) => ({ ...prev, serviceTermsCondition: '' }));
    };

    const handleRemoveServiceTerms = () => {
        setServiceTermsCondition(null);
    };

    const validateForm = () => {
        const localMobile = getLocalMobile();

        if (!isBookingCompleted) {
            const newErrors = {};
            const hasMobile = Boolean(localMobile);
            // const hasEmail  = Boolean(customerEmail?.trim());
            if (!hasMobile ) { //&& !hasEmail
                newErrors.customerMobile = "Please enter Phone Number ."; 
                // newErrors.customerEmail  = "Please enter Phone Number or Email ID.";
            }
            if (!bookingStatus) {
                newErrors.bookingStatus = "Lead Status is required.";
            }
            // if (bookingStatus?.value === 'NC' && !reasonForNonConversion) {
            //     newErrors.reasonForNonConversion = "Reason for Non-Conversion is required.";
            // }
            // if (locationLink.trim() && !isValidLocationUrl(locationLink)) {
            //     newErrors.locationLink = 'Please enter a valid URL.';
            // }
            setErrors(newErrors);
            return Object.keys(newErrors).length === 0;
        }
        const fields = [
            { name : "customerMobile", value : localMobile, errorMessage : "Phone Number is required." },
        ];
        if (isBookingCompleted) {
            fields.push(
            { name : "packageData",     value: packageData,      errorMessage : "Package is required.", },
            { name : "customerName",    value : customerName,    errorMessage : "Customer Name is required." },
            { name : "customerMobile",  value : localMobile,     errorMessage : "Phone Number is required." },
            { name : "customerEmail",   value : customerEmail,   errorMessage : "Email ID is required." },
            { name : "emirates",        value : emirates,        errorMessage : "Emirates is required." },
            { name : "bookingDate",     value : bookingDate,     errorMessage : "Booking Date is required." },
            { name : "customerAddress", value : customerAddress, errorMessage : "Address is required." },
            { name : "locationLink",    value : locationLink,    errorMessage : "Location Link is required." },
            { name : "price",           value : price,           errorMessage : "Price is required." },
            { name : "vehicleMake",     value : vehicleMake,     errorMessage : "Vehicle Make is required." },
            { name : "vehicleModel",    value : vehicleModel,    errorMessage : "Vehicle Model is required." },
            { name : "batteryLevel",    value : batteryLevel,    errorMessage : "Battery Level is required." },
            { name : "bookingStatus",   value : bookingStatus, errorMessage : "Booking Status is required." },
            { name : "jumpStart",       value : jumpStart, errorMessage : "Jump Start Required is required." }
        );
        }   
        if (bookingStatus?.value === 'C') {
            fields.push({
                name         : "cancellationRemarks",
                value        : cancellationRemarks,
                errorMessage : "Cancellation Remarks is required.",
            });
        }
        if (bookingStatus?.value !== 'C') {
            fields.push(
                { name : "modeOfPayment", value : modeOfPayment, errorMessage : "Mode of Payment is required." },
                { name : "bookingCompletedBy", value : bookingCompletedBy, errorMessage : "Booking Completed By is required." },
            );
        }
        if (bookingStatus?.value === 'PU') {
            fields.push(
                { 
                    name : "bookingCompletedDate", 
                    value : bookingCompletedDate, 
                    errorMessage : "Booking Completed Date is required.",
                }, { 
                    name         : "bookingCompletedTime", 
                    value        : bookingCompletedTime, 
                    errorMessage : "Booking Completed Time is required.",
                }
            ); 
        }
        if (bookingStatus?.value !== 'C' && modeOfPayment?.value === 'Online') {
            fields.push({
                name         : "proofOfTransaction",
                value        : proofOfTransaction,
                errorMessage : "Payment Proof is required for Online payment.",
            });
        }
        if (bookingStatus?.value !== 'C' && (isBookingCompleted || bookingStatus?.value === 'PU')) {
            fields.push({
                name         : "serviceTermsCondition",
                value        : serviceTermsCondition,
                errorMessage : "Service Terms & Condition is required.",
            });
        }
        if (shouldShowOfflineVanField(isBookingCompleted, bookingStatus?.value)) {
            fields.push({
                name         : "vanId",
                value        : vanId,
                errorMessage : "Select Van is required.",
            });
        }
        const newErrors = fields.reduce((errors, { name, value, errorMessage }) => {
            if (!value || (typeof value === 'string' && value.trim() === '')) {
                errors[name] = errorMessage;
            }
            return errors;
        }, {});

        if (locationLink.trim() && !isValidLocationUrl(locationLink)) {
            newErrors.locationLink = 'Please enter a valid URL.';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setLoading(true);

        if (validateForm()) {
            const formData = new FormData();
            const appendIfSet = (key, value) => {
                if (value !== undefined && value !== null && value !== '') {
                    formData.append(key, value);
                }
            };
            formData.append("userId", userDetails?.user_id);
            formData.append("email", userDetails?.email); 
            formData.append("is_booking_completed", isBookingCompleted ? 'Yes' : 'No');

            appendIfSet("customer_name", customerName);
            formData.append("mobile_no", getLocalMobile());
            appendIfSet("email_id", customerEmail);
            appendIfSet("emirates", emirates?.value);
            appendIfSet("booking_date", bookingDate);
            formData.append("country_code", phoneCountry?.dialCode ? `+${phoneCountry.dialCode}` : '+971');
            appendIfSet("location_link", locationLink);
            appendIfSet("address", customerAddress);
            appendIfSet("price", price);

            appendIfSet("vehicle_make", vehicleMake?.value);
            appendIfSet("vehicle_model", vehicleModel?.value);
            appendIfSet("battery_level", batteryLevel?.value);
            appendIfSet("jump_start_required", jumpStart?.value);

            appendIfSet("booking_status", bookingStatus?.value);

            if (!isBookingCompleted) {
                appendIfSet("reason_for_non_conversion", reasonForNonConversion?.value);
                if (reasonForNonConversion?.value === 'other') {
                    appendIfSet("lead_remarks", leadRemarks.trim());
                }
            }

            if (bookingStatus?.value === 'C') {
                formData.append("cancellation_remarks", cancellationRemarks);
            } else {
                appendIfSet("mode_of_payment", modeOfPayment?.value);
                if (modeOfPayment) {
                    formData.append("payment_status", 'Paid');
                }
                appendIfSet("booking_completed_by", bookingCompletedBy?.value);
                appendIfSet("driver_name", bookingCompletedBy?.value);
                appendIfSet("rsa_id", bookingCompletedBy?.rsa_id);

                if (bookingStatus?.value === 'PU' && bookingCompletedDate) {
                    formData.append("booking_completed_date", bookingCompletedDate);
                    formData.append("booking_completed_time", bookingCompletedTime);
                }

                if (proofOfTransaction) {
                    formData.append("proof_of_transaction", proofOfTransaction);
                }
            }
            if ((isBookingCompleted || bookingStatus?.value === 'PU') && serviceTermsCondition) {
                formData.append("service_terms_condition", serviceTermsCondition);
                formData.append("package_id", packageData?.value );
            }
            if (shouldShowOfflineVanField(isBookingCompleted, bookingStatus?.value)) {
                appendIfSet("podId", vanId?.value);
            }
            postRequestWithTokenAndFile('portable-charging-add-offline-booking', formData, async (response) => {
                if (response.code === 200 || response.status === 1) {
                    toast(response.message[0], { type : 'success' });
                    setTimeout(() => {
                        setLoading(false);
                        navigate('/portable-charger/offline-leads');
                    }, 1000);
                } else {
                    const applied = applyBackendFieldErrors(
                        response,
                        setErrors,
                        { email : 'customerEmail', contact : 'customerMobile' },
                        undefined,
                        OFFLINE_RSA_ERROR_FIELDS
                    );
                    if (!applied) {
                        toast(getBackendErrorMessage(response), { type : 'error' });
                    }
                    console.log('Error in add-rsa-offline-lead API:', response);
                    setLoading(false);
                }
            });
        } else {
            toast.error("Some fields are missing");
            setLoading(false);
        }
    };
    
    const handlePackage = (selectedPkg) =>{
        setPackageData(selectedPkg);
        setPrice(selectedPkg.price); // add VAt Amount 
    }
    return (
        <div className={styles.addShopContainer}>
            <div className={styles.addHeading}>Add New Booking</div>
            <div className={styles.addShopFormSection}>
                <ToastContainer />
                <form className={styles.formSection} onSubmit={handleSubmit}>
                    {!isBookingCompleted && (
                    <>
                        <div className={styles.addHeading} style={{ marginBottom: "0px" }}>Lead Details</div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Lead Status *</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={bookingStatusOption.filter((option) => incompleteBookingStatusValues.includes(option.value))}
                                    value={bookingStatus}
                                    onChange={handleBookingStatusChange}
                                    placeholder="Select Lead Status"
                                    isClearable={true}
                                />
                                {errors.bookingStatus && <p className={styles.error}>{errors.bookingStatus}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Reason for Non-Conversion *</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={reasonForNonConversionOptions}
                                    value={reasonForNonConversion}
                                    onChange={(selectedOption) => {
                                        setReasonForNonConversion(selectedOption);
                                        if (selectedOption?.value !== 'other') {
                                            setLeadRemarks('');
                                        }
                                        setErrors((prev) => ({ ...prev, reasonForNonConversion: '' }));
                                    }}
                                    placeholder="Select Reason"
                                    isClearable={true}
                                    isDisabled={bookingStatus?.value !== 'NC'}
                                />
                                {errors.reasonForNonConversion && (
                                    <p className={styles.error}>{errors.reasonForNonConversion}</p>
                                )}
                            </div>
                        </div>
                        {reasonForNonConversion?.value === 'other' && (
                            <div className={styles.row}>
                                <div className={styles.addShopInputContainer}>
                                    <label className={styles.addShopLabel}>Remarks / Notes</label>
                                    <textarea
                                        rows="2"
                                        placeholder="Enter additional details about the lead..."
                                        className={styles.textAreaField}
                                        value={leadRemarks}
                                        onChange={(e) => setLeadRemarks(e.target.value)}
                                    />
                                </div>
                                <div className={styles.addShopInputContainer}></div>
                            </div>
                        )}
                    </>
                    )}
                    {isBookingCompleted && (<>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Package List</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={packageOption}
                                    value={packageData}
                                    onChange={(selectedOption) => handlePackage(selectedOption)}
                                    placeholder="Select Package"
                                    isClearable={true}
                                />
                                {errors.packageData && <p className={styles.error}>{errors.packageData}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}></div>
                        </div> 
                    </>)}
                    <div className={styles.addHeading} style={{ marginBottom: "0px", marginTop: !isBookingCompleted ? "10px" : undefined }}>Customer Details</div>
                    <div className={styles.row}>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Customer Name</label>
                            <input
                                type="text"
                                autoComplete="off"
                                placeholder="Customer Name"
                                className={styles.inputField}
                                value={customerName}
                                onChange={(e) => setCustomerName(e.target.value)}
                            />
                            {errors.customerName && !customerName && <p className={styles.error}>{errors.customerName}</p>}
                        </div>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Phone Number</label>
                            <PhoneInput
                                country="ae"
                                value={phoneValue}
                                onChange={handlePhoneChange}
                                onBlur={handlePhoneBlur}
                                enableSearch={true}
                                countryCodeEditable={false}
                                containerClass={styles.phoneInputContainer}
                                inputClass={styles.phoneInputField}
                                buttonClass={styles.phoneInputButton}
                                dropdownClass={styles.phoneInputDropdown}
                                placeholder="Phone Number"
                            />
                            {errors.customerMobile && !getLocalMobile() && (
                                <p className={styles.error}>{errors.customerMobile}</p>
                            )}
                        </div>
                    </div>
                    <div className={styles.row}>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Email ID</label>
                            <input
                                type="email"
                                autoComplete="off"
                                placeholder="Email ID"
                                className={styles.inputField}
                                value={customerEmail}
                                onChange={handleEmailChange}
                                onBlur={handleEmailBlur}
                            />
                            {errors.customerEmail && <p className={styles.error}>{errors.customerEmail}</p>}
                        </div>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Emirates</label>
                            <Select
                                className={styles.addShopSelect}
                                options={emiratesOption}
                                value={emirates}
                                onChange={(selectedOption) => setEmirates(selectedOption)}
                                placeholder="Select Emirates"
                                isClearable={true}
                            />
                            {errors.emirates && !emirates && <p className={styles.error}>{errors.emirates}</p>}
                        </div>
                    </div>
                    <div className={styles.row}>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Booking Date</label>
                            <input
                                type="date"
                                className={styles.inputField}
                                value={bookingDate}
                                onChange={(e) => {
                                    setBookingDate(e.target.value);
                                    setErrors((prev) => ({ ...prev, bookingDate: '' }));
                                }}
                            />
                            {errors.bookingDate && <p className={styles.error}>{errors.bookingDate}</p>}
                        </div>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Location Link</label>
                            <input
                                type="text"
                                autoComplete="off"
                                placeholder="Location Link"
                                className={styles.inputField}
                                value={locationLink}
                                onChange={(e) => {
                                    setLocationLink(e.target.value);
                                    if (errors.locationLink) {
                                        setErrors((prev) => ({ ...prev, locationLink: '' }));
                                    }
                                }}
                            />
                            {errors.locationLink && <p className={styles.error}>{errors.locationLink}</p>}
                        </div>
                    </div>
                    <div className={styles.row}>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Address</label>
                            <textarea
                                rows="1"
                                ref={addressRef}
                                placeholder="Address"
                                className={styles.textAreaField}
                                value={customerAddress}
                                onChange={(e) => setCustomerAddress(e.target.value)}
                            />
                            {errors.customerAddress && !customerAddress && <p className={styles.error}>{errors.customerAddress}</p>}
                        </div>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Price (AED) </label>
                            {/* including VAT */}
                            <input
                                type="text"
                                autoComplete="off"
                                placeholder="Price (AED)"
                                className={styles.inputField}
                                value={price}
                                onChange={(e) => {
                                    const value = e.target.value.replace(/[^0-9.]/g, '');
                                    setPrice(value);
                                }}
                            />
                            {errors.price && !price && <p className={styles.error}>{errors.price}</p>}
                        </div>
                    </div>

                    <div className={styles.addHeading} style={{ marginBottom: "0px", marginTop: "10px" }}>Vehicle Details</div>
                    <div className={styles.row}>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Vehicle Make</label>
                            <Select
                                className={styles.addShopSelect}
                                options={vehicleMakeOption}
                                value={vehicleMake}
                                onChange={handleVehicleMakeChange}
                                placeholder="Select Vehicle Make"
                                isClearable={true}
                            />
                            {errors.vehicleMake && !vehicleMake && <p className={styles.error}>{errors.vehicleMake}</p>}
                        </div>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Vehicle Model</label>
                            <Select
                                className={styles.addShopSelect}
                                options={vehicleModelOption}
                                value={vehicleModel}
                                onChange={(selectedOption) => setVehicleModel(selectedOption)}
                                placeholder="Select Vehicle Model"
                                isClearable={true}
                                isDisabled={!vehicleMake}
                            />
                            {errors.vehicleModel && !vehicleModel && <p className={styles.error}>{errors.vehicleModel}</p>}
                        </div>
                    </div>
                    <div className={styles.row}>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Battery Level</label>
                            <Select
                                className={styles.addShopSelect}
                                options={batteryLevelOption}
                                value={batteryLevel}
                                onChange={(selectedOption) => setBatteryLevel(selectedOption)}
                                placeholder="Select Battery Level"
                                isClearable={true}
                            />
                            {errors.batteryLevel && !batteryLevel && <p className={styles.error}>{errors.batteryLevel}</p>}
                        </div>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Jump Start Required</label>
                            <Select
                                className={styles.addShopSelect}
                                options={jumpStartOption}
                                value={jumpStart}
                                onChange={(selectedOption) => setJumpStart(selectedOption)}
                                placeholder="Select Jump Start Required"
                                isClearable={true}
                            />
                            {errors.jumpStart && !jumpStart && <p className={styles.error}>{errors.jumpStart}</p>}
                        </div>
                    </div>

                    {bookingStatus?.value !== 'C' && (
                    <>
                    <div className={styles.addHeading} style={{ marginBottom: "0px", marginTop: "10px" }}>Payment Information</div>
                    <div className={styles.row} style={{ alignItems: 'flex-start' }}>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Mode of Payment</label>
                            <Select
                                className={styles.addShopSelect}
                                options={modeOfPaymentOption}
                                value={modeOfPayment}
                                onChange={(selectedOption) => {
                                    setModeOfPayment(selectedOption);
                                    if (selectedOption?.value !== 'Online') {
                                        setProofOfTransaction(null);
                                        setErrors((prev) => ({ ...prev, proofOfTransaction: '' }));
                                    }
                                }}
                                placeholder="Select Mode of Payment"
                                isClearable={true}
                            />
                            {errors.modeOfPayment && !modeOfPayment && <p className={styles.error}>{errors.modeOfPayment}</p>}
                        </div>
                        <div className={styles.addShopInputContainer}>
                            {modeOfPayment?.value === 'Online' ? (
                                <div className={styles.fileUploadColumn}>
                                    <label className={styles.fileLabel}>Payment Proof</label>
                                    <div className={styles.fileDropZone}>
                                        <input
                                            type="file"
                                            id="proofOfTransaction"
                                            accept=".pdf,.jpg,.jpeg,.png"
                                            onChange={handleProofChange}
                                            style={{ display: 'none' }}
                                        />
                                        {!proofOfTransaction ? (
                                            <label htmlFor="proofOfTransaction" className={styles.fileUploadLabel}>
                                                <img src={UploadIcon} alt="Upload Icon" className={styles.uploadIcon} />
                                                <p>Select File to Upload <br /> or Drag & Drop, Copy & Paste Files</p>
                                            </label>
                                        ) : (
                                            <div className={styles.imageContainer}>
                                                {proofOfTransaction.type === 'application/pdf' ? (
                                                    <img src={PdfIcon} alt="PDF Preview" className={styles.previewImage} style={{ height: '80px' }} />
                                                ) : (
                                                    <img
                                                        src={URL.createObjectURL(proofOfTransaction)}
                                                        alt="Preview"
                                                        className={styles.previewImage}
                                                    />
                                                )}
                                                <button type="button" className={styles.removeButton} onClick={handleRemoveProof}>
                                                    <AiOutlineClose size={20} />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    {errors.proofOfTransaction && !proofOfTransaction && (
                                        <p className={styles.error}>{errors.proofOfTransaction}</p>
                                    )}
                                </div>
                            ) : null}
                        </div>
                    </div>
                    </>
                    )}


                    {(isBookingCompleted || bookingStatus?.value === 'PU') && bookingStatus?.value !== 'C' && (
                    <>
                    <div className={styles.addHeading} style={{ marginBottom: "0px", marginTop: "10px" }}>Service Terms and Conditions</div>
                    <div className={styles.row} style={{ alignItems: 'flex-start' }}>
                        <div className={styles.addShopInputContainer}>
                            <div className={styles.fileUploadColumn}>
                                {/* <label className={styles.fileLabel}>Service Terms & Condition</label> */}
                                <div className={styles.fileDropZone}>
                                    <input
                                        type="file"
                                        id="serviceTermsCondition"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        onChange={handleServiceTermsChange}
                                        style={{ display: 'none' }}
                                    />
                                    {!serviceTermsCondition ? (
                                        <label htmlFor="serviceTermsCondition" className={styles.fileUploadLabel}>
                                            <img src={UploadIcon} alt="Upload Icon" className={styles.uploadIcon} />
                                            <p>Select File to Upload <br /> or Drag & Drop, Copy & Paste Files</p>
                                        </label>
                                    ) : (
                                        <div className={styles.imageContainer}>
                                            {serviceTermsCondition.type === 'application/pdf' ? (
                                                <img src={PdfIcon} alt="PDF Preview" className={styles.previewImage} style={{ height: '80px' }} />
                                            ) : (
                                                <img
                                                    src={URL.createObjectURL(serviceTermsCondition)}
                                                    alt="Preview"
                                                    className={styles.previewImage}
                                                />
                                            )}
                                            <button type="button" className={styles.removeButton} onClick={handleRemoveServiceTerms}>
                                                <AiOutlineClose size={20} />
                                            </button>
                                        </div>
                                    )}
                                </div>
                                {errors.serviceTermsCondition && !serviceTermsCondition && (
                                    <p className={styles.error}>{errors.serviceTermsCondition}</p>
                                )}
                            </div>
                        </div>
                        <div className={styles.addShopInputContainer}></div>
                    </div>
                    </>
                    )}

                    <div className={styles.addHeading} style={{ marginBottom: "0px", marginTop: "10px" }}>Booking Details</div>
                    <div className={styles.row}>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Booking Status</label>
                            <Select
                                className={styles.addShopSelect}
                                options={isBookingCompleted
                                    ? bookingStatusOption
                                    : bookingStatusOption.filter((option) => incompleteBookingStatusValues.includes(option.value))}
                                value={bookingStatus}
                                onChange={handleBookingStatusChange}
                                placeholder="Select Booking Status"
                                isClearable={true}
                            />
                            {errors.bookingStatus && <p className={styles.error}>{errors.bookingStatus}</p>}
                        </div>
                        {bookingStatus?.value === 'C' ? (
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Cancellation Remarks</label>
                                <textarea
                                    rows="2"
                                    placeholder="Enter Cancellation Remarks"
                                    className={styles.textAreaField}
                                    value={cancellationRemarks}
                                    onChange={(e) => setCancellationRemarks(e.target.value)}
                                />
                                {errors.cancellationRemarks && !cancellationRemarks && (
                                    <p className={styles.error}>{errors.cancellationRemarks}</p>
                                )}
                            </div>
                        ) : (<>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Booking Completed Date</label>
                                <input
                                    type="date"
                                    className={styles.inputField}
                                    value={bookingCompletedDate}
                                    onChange={(e) => {
                                        setBookingCompletedDate(e.target.value);
                                        setErrors((prev) => ({ ...prev, bookingCompletedDate: '' }));
                                    }}
                                    disabled={bookingStatus?.value !== 'PU'}
                                />
                                {errors.bookingCompletedDate && (
                                    <p className={styles.error}>{errors.bookingCompletedDate}</p>
                                )}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Booking Completed Time</label>
                                <InputMask
                                    mask="99:99"
                                    className={styles.inputField}
                                    value={bookingCompletedTime}
                                    onChange={(e) => setBookingCompletedTime(e.target.value)}
                                    placeholder="HH:MM"
                                    disabled={bookingStatus?.value !== 'PU'}
                                />
                                {errors.bookingCompletedTime && (
                                    <p className={styles.error}>{errors.bookingCompletedTime}</p>
                                )}
                            </div>
                        </>)}
                    </div>
                    {bookingStatus?.value !== 'C' && (
                    <div className={styles.row}>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Booking Completed By</label>
                            <Select
                                className={styles.addShopSelect}
                                options={rsaDriverOption}
                                value={bookingCompletedBy}
                                onChange={(selectedOption) => {
                                    setBookingCompletedBy(selectedOption);
                                    setErrors((prev) => ({ ...prev, bookingCompletedBy: '' }));
                                }}
                                placeholder="Select RSA Driver"
                                isClearable={true}
                            />
                            {errors.bookingCompletedBy && <p className={styles.error}>{errors.bookingCompletedBy}</p>}
                        </div>
                        {showVanField ? (
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Select Van</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={rsaVanOption}
                                    value={vanId}
                                    onChange={(selectedOption) => {
                                        setVanId(selectedOption);
                                        setErrors((prev) => ({ ...prev, vanId: '' }));
                                    }}
                                    placeholder="Select RSA Van"
                                    isClearable={true}
                                />
                                {errors.vanId && <p className={styles.error}>{errors.vanId}</p>}
                            </div>
                        ) : (
                            <div className={styles.addShopInputContainer}></div>
                        )}
                    </div>
                    )}
                    

                    <div className={styles.editButton}>
                        <button type="button" className={styles.editCancelBtn} onClick={handleCancel}>Cancel</button>
                        <button disabled={loading} type="submit" className={styles.editSubmitBtn}>
                            {loading ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2"></span>
                                    Save Booking...
                                </>
                            ) : (
                                "Save Booking"
                            )}
                        </button>
                    </div>

                </form>
            </div>
        </div>
    );
};

export default AddOfflineLead;
