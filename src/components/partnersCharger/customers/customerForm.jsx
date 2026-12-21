import { useEffect, useRef, useState } from 'react';
import Select from 'react-select';
import { MultiSelect } from 'react-multi-select-component';
import { AiOutlineClose } from 'react-icons/ai';
import { useNavigate, useParams } from 'react-router-dom';
import PhoneInput from 'react-phone-input-2';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import 'react-phone-input-2/lib/style.css';
import styles from '../stations/addPartnerStation.module.css';
import Add from '../../../assets/images/Add.svg';
import Loader from '../../SharedComponent/Loader/Loader';
import { postRequestWithToken } from '../../../api/Requests';
import { applyBackendFieldErrors, getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
import { mapStationListToOptions } from '../../../utils/partnerChargerFormHelpers';
import { sortSelectOptionsOtherLast, sortVehicleBrandList } from '../../../utils/sortVehicleBrandOptions';

const emiratesOptions = [
    { value: 'Abu Dhabi',      label: 'Abu Dhabi' },
    { value: 'Ajman',          label: 'Ajman' },
    { value: 'Dubai',          label: 'Dubai' },
    { value: 'Fujairah',       label: 'Fujairah' },
    { value: 'Ras Al Khaimah', label: 'Ras Al Khaimah' },
    { value: 'Sharjah',        label: 'Sharjah' },
    { value: 'Umm Al Quwain',  label: 'Umm Al Quwain' },
];

const vehicleTypeOptions = [
    { value: 'Car',  label: 'Car' },
    { value: 'Bike', label: 'Bike' },
];

const vehicleSpecificationOptions = [
    { value: 'GCC',     label: 'GCC' },
    { value: 'Non-GCC', label: 'Non-GCC' },
];

const MIN_MOBILE_DIGITS = 9;
const EMAIL_REGEX = /\S+@\S+\.\S+/;

const selectMenuStyles = {
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
    menu: (base) => ({
        ...base,
        backgroundColor: '#242424',
        border: '1px solid #3a3a3a',
        zIndex: 9999,
    }),
    menuList: (base) => ({
        ...base,
        backgroundColor: '#242424',
        padding: 0,
    }),
    option: (base, state) => ({
        ...base,
        backgroundColor: state.isSelected ? '#00ffc3' : state.isFocused ? '#333333' : '#242424',
        color: state.isSelected ? '#000000' : '#ffffff',
        cursor: 'pointer',
    }),
    multiValue: (base) => ({ ...base, backgroundColor: '#333333' }),
    multiValueLabel: (base) => ({ ...base, color: '#ffffff' }),
    multiValueRemove: (base) => ({ ...base, color: '#ffffff' }),
};

const createEmptyVehicle = () => ({
    vehicleType          : null,
    vehicleMake          : null,
    vehicleModel         : null,
    vehicleSpecification : null,
    plateEmirates        : null,
    plateCode            : '',
    plateNumber          : '',
    vehicleMakeOption    : [],
    vehicleModelOption   : [],
});

const isVehicleRowPartial = (vehicle) => (
    vehicle.vehicleType
    || vehicle.vehicleMake
    || vehicle.vehicleModel
    || vehicle.vehicleSpecification
    || vehicle.plateEmirates
    || String(vehicle.plateCode || '').trim()
    || String(vehicle.plateNumber || '').trim()
);

const isVehicleRowComplete = (vehicle) => (
    vehicle.vehicleType
    && vehicle.vehicleMake
    && vehicle.vehicleModel
    && vehicle.vehicleSpecification
    && vehicle.plateEmirates
    && String(vehicle.plateCode || '').trim()
    && String(vehicle.plateNumber || '').trim()
);

const matchSelectOption = (options, candidate) => {
    if (candidate == null || candidate === '' || !Array.isArray(options)) return null;
    const normalized = String(candidate).trim().toLowerCase();
    return options.find((option) => (
        String(option.value ?? '').trim().toLowerCase() === normalized
        || String(option.label ?? '').trim().toLowerCase() === normalized
        || String(option.name ?? '').trim().toLowerCase() === normalized
        || String(option.code ?? '').trim().toLowerCase() === normalized
    )) || null;
};

const parseList = (value) => {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string' && value.trim()) {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    return [];
};

const handleDecimalInput = (value, setter) => {
    if (/^\d*\.?\d*$/.test(value)) setter(value);
};

const ChargerOption = ({ checked, option, onClick, disabled }) => (
    <label className={`item-renderer ${disabled ? 'disabled' : ''}`}>
        <input
            type="checkbox"
            onChange={onClick}
            checked={checked}
            tabIndex={-1}
            disabled={disabled}
        />
        <span>{option.label}</span>
    </label>
);

const PartnerCustomerForm = ({ mode = 'add' }) => {
    const isEdit = mode === 'edit';
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const { customerId: routeCustomerId } = useParams();
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [detailsLoading, setDetailsLoading] = useState(isEdit);

    const [customerName, setCustomerName] = useState('');
    const [contactNumber, setContactNumber] = useState('');
    const [phoneCountry, setPhoneCountry] = useState({ dialCode: '971', countryCode: 'ae' });
    const [email, setEmail] = useState('');
    const [emirates, setEmirates] = useState(null);
    const [address, setAddress] = useState('');
    const [station, setStation] = useState(null);
    const [stationOptions, setStationOptions] = useState([]);
    const [chargerOptions, setChargerOptions] = useState([]);
    const [chargers, setChargers] = useState([]);
    const [vehicles, setVehicles] = useState([createEmptyVehicle()]);
    const [plateEmiratesOptions, setPlateEmiratesOptions] = useState([]);
    const [sessionAllocation, setSessionAllocation] = useState('');
    const [allocatedTime, setAllocatedTime] = useState('');
    const [kwhAllocated, setKwhAllocated] = useState('');
    // const [extraCharge, setExtraCharge] = useState('');
    const formValuesRef = useRef({});
    const lastLookupKeyRef = useRef('');
    const lookupTimerRef = useRef(null);
    const lookupSeqRef = useRef(0);
    const autoFilledRef = useRef({
        customerName : false,
        email        : false,
        emirates     : false,
        address      : false,
        contactNumber: false,
        vehicles     : false,
    });
    const lastLookupVehiclesRef = useRef(null);

    const getLocalMobile = (phone = contactNumber, country = phoneCountry) => {
        if (!phone || !country?.dialCode) return '';
        return phone.startsWith(country.dialCode) ? phone.slice(country.dialCode.length) : phone;
    };

    const updateVehicleAt = (index, updates) => {
        setVehicles((prev) => {
            const next = [...prev];
            next[index] = { ...next[index], ...updates };
            return next;
        });
    };

    const handleVehicleFieldChange = (index, updates, errorFields = []) => {
        markFieldEdited('vehicles');
        updateVehicleAt(index, updates);
        if (errorFields.length) clearVehicleFieldErrors(index, errorFields);
    };

    const clearVehicleFieldErrors = (index, fields = []) => {
        setErrors((prev) => {
            const next = { ...prev };
            fields.forEach((field) => {
                delete next[`${field}_${index}`];
            });
            delete next.vehicles;
            return next;
        });
    };

    const fetchVehicleList = (type, index, selectedMake = null, selectedModel = null) => {
        if (!type) return;
        const apiEndpoint = type === 'Bike' ? 'vehicle-bike-brand-list' : 'vehicle-brand-list';
        postRequestWithToken(apiEndpoint, {
            userId : userDetails?.user_id,
            email  : userDetails?.email,
        }, (response) => {
            if (response.code === 200 || Number(response.status) === 1) {
                const options = sortVehicleBrandList(response?.data || []);
                const makeOption = selectedMake ? matchSelectOption(options, selectedMake) : null;
                const modelOptions = sortSelectOptionsOtherLast(makeOption?.models || []);
                updateVehicleAt(index, {
                    vehicleMakeOption  : options,
                    vehicleMake        : makeOption,
                    vehicleModelOption : modelOptions,
                    vehicleModel       : selectedModel ? matchSelectOption(modelOptions, selectedModel) : null,
                });
            }
        });
    };

    const handleVehicleTypeChange = (index, selectedOption) => {
        markFieldEdited('vehicles');
        updateVehicleAt(index, {
            vehicleType        : selectedOption,
            vehicleMake        : null,
            vehicleModel       : null,
            vehicleMakeOption  : [],
            vehicleModelOption : [],
        });
        clearVehicleFieldErrors(index, ['vehicleType', 'vehicleMake', 'vehicleModel']);
        if (selectedOption?.value) fetchVehicleList(selectedOption.value, index);
    };

    const handleVehicleMakeChange = (index, selectedOption) => {
        markFieldEdited('vehicles');
        updateVehicleAt(index, {
            vehicleMake        : selectedOption,
            vehicleModel       : null,
            vehicleModelOption : sortSelectOptionsOtherLast(selectedOption?.models || []),
        });
        clearVehicleFieldErrors(index, ['vehicleMake', 'vehicleModel']);
    };

    const addVehicle = () => {
        markFieldEdited('vehicles');
        setVehicles((prev) => [...prev, createEmptyVehicle()]);
    };

    const handleRemoveVehicle = (index) => {
        markFieldEdited('vehicles');
        setVehicles((prev) => prev.filter((_, i) => i !== index));
    };

    const mapChargerOptions = (rows = []) => rows.map((row) => ({
        value : row.charger_id ?? row.id ?? '',
        label : row.charger_id ?? row.charger_name ?? row.id ?? '',
    })).filter((option) => option.value);

    const fetchChargersForStation = (stationId, selectedIds = []) => {
        if (!stationId) {
            setChargerOptions([]);
            setChargers([]);
            return;
        }
        const collected = [];
        const loadPage = (page) => {
            postRequestWithToken('partner-charger-list', {
                userId     : userDetails?.user_id,
                email      : userDetails?.email,
                station_id : stationId,
                page_no    : page,
            }, (response) => {
                const ok = response.code === 200 || Number(response.status) === 1;
                if (!ok) {
                    setChargerOptions([]);
                    setChargers([]);
                    return;
                }
                const rows = Array.isArray(response.data) ? response.data : [];
                collected.push(...rows);
                const total = Number(response.total_page || response.total_pages || 1);
                if (page < total) {
                    loadPage(page + 1);
                    return;
                }
                const options = mapChargerOptions(collected);
                setChargerOptions(options);
                const wanted = selectedIds.map((id) => String(id));
                setChargers(options.filter((option) => wanted.includes(String(option.value))));
            });
        };
        loadPage(1);
    };

    const handleStationChange = (selectedOption) => {
        setStation(selectedOption);
        setErrors((prev) => ({ ...prev, station: '' }));
        fetchChargersForStation(selectedOption?.value || '');
    };

    const validateForm = () => {
        const newErrors = {};
        const localMobile = getLocalMobile();
        if (!String(customerName).trim()) newErrors.customerName = 'Customer Name is required.';
        if (!localMobile) newErrors.contactNumber = 'Mobile Number is required.';
        else if (localMobile.length < MIN_MOBILE_DIGITS) newErrors.contactNumber = 'Please enter a valid mobile number.';
        if (email && !EMAIL_REGEX.test(email)) newErrors.email = 'Please enter a valid Email Address.';

        let hasCompleteVehicle = false;
        vehicles.forEach((vehicle, index) => {
            if (!isVehicleRowPartial(vehicle)) return;
            if (!vehicle.vehicleType) newErrors[`vehicleType_${index}`] = 'Vehicle Type is required.';
            if (!vehicle.vehicleMake) newErrors[`vehicleMake_${index}`] = 'Vehicle Make is required.';
            if (!vehicle.vehicleModel) newErrors[`vehicleModel_${index}`] = 'Vehicle Model is required.';
            if (!vehicle.vehicleSpecification) newErrors[`vehicleSpecification_${index}`] = 'Vehicle Specification is required.';
            if (!vehicle.plateEmirates) newErrors[`plateEmirates_${index}`] = 'Emirates is required.';
            if (!String(vehicle.plateCode || '').trim()) newErrors[`plateCode_${index}`] = 'Plate Code is required.';
            if (!String(vehicle.plateNumber || '').trim()) newErrors[`plateNumber_${index}`] = 'Plate Number is required.';
            if (isVehicleRowComplete(vehicle)) hasCompleteVehicle = true;
        });
        if (!hasCompleteVehicle) newErrors.vehicles = 'At least one complete vehicle is required.';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        setLoading(true);
        if (!validateForm()) {
            toast.error('Some fields are missing');
            setLoading(false);
            return;
        }

        const completeVehicles = vehicles.filter(isVehicleRowComplete).map((vehicle) => ({
            vehicle_type          : vehicle.vehicleType?.value,
            vehicle_make          : vehicle.vehicleMake?.value,
            vehicle_model         : vehicle.vehicleModel?.value,
            vehicle_specification : vehicle.vehicleSpecification?.value,
            vehicle_emirates      : vehicle.plateEmirates?.value,
            vehicle_code          : String(vehicle.plateCode || '').trim(),
            vehicle_number        : String(vehicle.plateNumber || '').trim(),
        }));

        const payload = {
            userId                     : userDetails?.user_id,
            email                      : userDetails?.email,
            customer_name              : String(customerName).trim(),
            mobile_number              : getLocalMobile(),
            country_code               : phoneCountry?.dialCode ? `+${phoneCountry.dialCode}` : '+971',
            customer_email             : String(email).trim(),
            emirates                   : emirates?.value || '',
            address                    : String(address).trim(),
            station_id                 : station?.value || '',
            charger_ids                : chargers.map((item) => item.value),
            vehicles                   : JSON.stringify(completeVehicles),
            monthly_session_allocation : sessionAllocation,
            allocated_time_minutes     : allocatedTime,
            kwh_allocation_per_month   : kwhAllocated,
            // extra_charge_per_min_aed   : extraCharge,
        };
        if (isEdit) payload.customer_id = String(routeCustomerId).trim();

        postRequestWithToken(isEdit ? 'partner-customer-edit' : 'partner-customer-add', payload, (response) => {
            const ok = response.status === 1 || response.code === 200;
            if (ok) {
                toast(getBackendErrorMessage(response, isEdit ? 'Customer updated successfully!' : 'Customer added successfully!'), { type: 'success' });
                setTimeout(() => {
                    setLoading(false);
                    navigate('/partners/customer-list');
                }, 1000);
            } else {
                const applied = applyBackendFieldErrors(response, setErrors, {
                    email   : 'email',
                    contact : 'contactNumber',
                });
                if (!applied) toast(getBackendErrorMessage(response), { type: 'error' });
                setLoading(false);
            }
        });
    };

    const hydrateVehicles = (data, plateOptions) => {
        const rawList = parseList(data.vehicles || data.vehicle_list);
        if (!rawList.length) {
            setVehicles([createEmptyVehicle()]);
            return;
        }
        setVehicles(rawList.map(() => createEmptyVehicle()));
        rawList.forEach((raw, index) => {
            const vehicleType = String(raw.vehicle_type || '').trim();
            updateVehicleAt(index, {
                vehicleType          : matchSelectOption(vehicleTypeOptions, vehicleType),
                vehicleSpecification : matchSelectOption(vehicleSpecificationOptions, raw.vehicle_specification),
                plateEmirates        : matchSelectOption(plateOptions, raw.vehicle_emirates || raw.emirates),
                plateCode            : raw.vehicle_code || raw.plate_code || '',
                plateNumber          : raw.vehicle_number || raw.plate_number || '',
            });
            if (vehicleType && vehicleType.toLowerCase() !== 'none') {
                fetchVehicleList(vehicleType, index, raw.vehicle_make, raw.vehicle_model);
            }
        });
    };

    const hydrateForm = (data, stations, plateOptions) => {
        setCustomerName(data.customer_name || data.name || '');
        setEmail(data.email || data.customer_email || '');
        setAddress(data.address || '');
        setEmirates(matchSelectOption(emiratesOptions, data.emirates || data.state_emirate));
        const dialCode = String(data.country_code || '+971').replace(/\D/g, '') || '971';
        const rawContact = String(data.mobile_number || data.contact_number || '').replace(/\D/g, '');
        setContactNumber(rawContact ? (rawContact.startsWith(dialCode) ? rawContact : `${dialCode}${rawContact}`) : '');
        setPhoneCountry((prev) => ({ ...prev, dialCode }));
        const stationOption = matchSelectOption(stations, data.station_id) || (
            data.station_id ? { value: data.station_id, label: data.station_name || data.station_id } : null
        );
        setStation(stationOption);
        const selectedIds = parseList(data.charger_ids || data.chargers).map((item) => (
            typeof item === 'string' ? item : (item.charger_id || item.value || '')
        )).filter(Boolean);
        fetchChargersForStation(stationOption?.value || '', selectedIds);
        const asFieldValue = (value) => {
            if (value == null || value === '') return '';
            const numberValue = Number(value);
            return Number.isFinite(numberValue) ? String(numberValue) : String(value);
        };
        setSessionAllocation(asFieldValue(data.monthly_session_allocation));
        setAllocatedTime(asFieldValue(data.allocated_time_minutes ?? data.allocated_time_in_minute ?? data.alloted_time ?? data.allocated_time));
        setKwhAllocated(asFieldValue(data.kwh_allocation_per_month ?? data.kwh_allocation_month ?? data.kwh_allocated));
        // setExtraCharge(asFieldValue(data.extra_charge_per_min_aed ?? data.extra_charge_per_min ?? data.extra_charge));
        hydrateVehicles(data, plateOptions);
    };

    const vehiclesAreEmpty = (rows = []) => (
        !rows.length || rows.every((vehicle) => !isVehicleRowPartial(vehicle))
    );

    const markFieldEdited = (field) => {
        autoFilledRef.current[field] = false;
    };

    const applyRiderLookupData = (rider) => {
        if (!rider) return;
        const current = formValuesRef.current;
        const filled = autoFilledRef.current;
        const cleared = {};

        const riderName = String(rider.customer_name || '').trim();
        if (riderName && (!String(current.customerName || '').trim() || filled.customerName)) {
            setCustomerName(riderName);
            filled.customerName = true;
            cleared.customerName = '';
        }

        const riderEmail = String(rider.email || rider.customer_email || '').trim();
        if (riderEmail && (!String(current.email || '').trim() || filled.email)) {
            setEmail(riderEmail.slice(0, 50));
            filled.email = true;
            cleared.email = '';
        }

        const riderAddress = String(rider.address || '').trim();
        if (riderAddress && (!String(current.address || '').trim() || filled.address)) {
            setAddress(riderAddress);
            filled.address = true;
        }

        const riderEmirates = String(rider.emirates || '').trim();
        if (riderEmirates && (!current.emirates || filled.emirates)) {
            const match = matchSelectOption(emiratesOptions, riderEmirates);
            if (match) {
                setEmirates(match);
                filled.emirates = true;
            }
        }

        const localMobile = getLocalMobile(current.contactNumber, current.phoneCountry);
        const riderMobile = String(rider.mobile_number || '').replace(/\D/g, '');
        if (riderMobile && (!localMobile || filled.contactNumber)) {
            const riderDial = String(rider.country_code || '+971').replace(/\D/g, '') || '971';
            setContactNumber(`${riderDial}${riderMobile}`);
            setPhoneCountry((prev) => ({ ...prev, dialCode: riderDial }));
            filled.contactNumber = true;
            cleared.contactNumber = '';
        }

        const riderVehicles = parseList(rider.vehicles);
        if (riderVehicles.length && (vehiclesAreEmpty(current.vehicles) || filled.vehicles)) {
            lastLookupVehiclesRef.current = riderVehicles;
            hydrateVehicles({ vehicles: riderVehicles }, current.plateEmiratesOptions || plateEmiratesOptions);
            filled.vehicles = true;
            cleared.vehicles = '';
        }

        if (Object.keys(cleared).length > 0) {
            setErrors((prev) => ({ ...prev, ...cleared }));
        }
    };

    const lookupRider = ({ mobile, customerEmail }) => {
        if (isEdit) return;
        const mobileNo = String(mobile || '').trim();
        const emailId  = String(customerEmail || '').trim();
        const hasMobile = mobileNo.length >= MIN_MOBILE_DIGITS;
        const hasEmail  = EMAIL_REGEX.test(emailId);
        if (!hasMobile && !hasEmail) return;

        const key = `${hasMobile ? mobileNo : ''}|${hasEmail ? emailId.toLowerCase() : ''}`;
        if (key === lastLookupKeyRef.current) return;
        lastLookupKeyRef.current = key;

        const seq = ++lookupSeqRef.current;
        const payload = {
            userId : userDetails?.user_id,
            email  : userDetails?.email,
        };
        if (hasMobile) payload.mobile_number = mobileNo;
        if (hasEmail) payload.customer_email = emailId;

        postRequestWithToken('partner-customer-rider-lookup', payload, (response) => {
            if (seq !== lookupSeqRef.current) return;
            if (response.code === 200 && Number(response.found) === 1 && response.data) {
                applyRiderLookupData(response.data);
            }
        });
    };

    const scheduleRiderLookup = (payload) => {
        if (isEdit) return;
        if (lookupTimerRef.current) clearTimeout(lookupTimerRef.current);
        lookupTimerRef.current = setTimeout(() => lookupRider(payload), 400);
    };

    const handlePhoneChange = (phone, country) => {
        setContactNumber(phone);
        setPhoneCountry(country);
        markFieldEdited('contactNumber');
        setErrors((prev) => ({ ...prev, contactNumber: '' }));
        const localMobile = phone.startsWith(country.dialCode)
            ? phone.slice(country.dialCode.length)
            : phone;
        if (localMobile.length >= MIN_MOBILE_DIGITS || EMAIL_REGEX.test(email)) {
            scheduleRiderLookup({ mobile: localMobile, customerEmail: email });
        } else {
            lastLookupKeyRef.current = '';
            lookupSeqRef.current += 1;
        }
    };

    const handlePhoneBlur = () => {
        lookupRider({ mobile: getLocalMobile(), customerEmail: email });
    };

    const handleEmailChange = (e) => {
        const value = e.target.value.slice(0, 50);
        setEmail(value);
        markFieldEdited('email');
        setErrors((prev) => ({ ...prev, email: '' }));
        if (EMAIL_REGEX.test(value) || getLocalMobile().length >= MIN_MOBILE_DIGITS) {
            scheduleRiderLookup({ mobile: getLocalMobile(), customerEmail: value });
        } else {
            lastLookupKeyRef.current = '';
        }
    };

    const handleEmailBlur = () => {
        lookupRider({ mobile: getLocalMobile(), customerEmail: email });
    };

    useEffect(() => {
        formValuesRef.current = {
            customerName,
            email,
            emirates,
            address,
            contactNumber,
            phoneCountry,
            vehicles,
            plateEmiratesOptions,
        };
    }, [customerName, email, emirates, address, contactNumber, phoneCountry, vehicles, plateEmiratesOptions]);

    useEffect(() => () => {
        if (lookupTimerRef.current) clearTimeout(lookupTimerRef.current);
    }, []);

    useEffect(() => {
        if (isEdit || !autoFilledRef.current.vehicles || !lastLookupVehiclesRef.current || !plateEmiratesOptions.length) {
            return;
        }
        hydrateVehicles({ vehicles: lastLookupVehiclesRef.current }, plateEmiratesOptions);
    }, [plateEmiratesOptions]);

    useEffect(() => {
        if (!userDetails || !userDetails.access_token) {
            navigate('/login');
            return;
        }
        postRequestWithToken('all-partner-station-list', {
            userId : userDetails?.user_id,
            email  : userDetails?.email,
        }, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok) setStationOptions(mapStationListToOptions(response.data));
        });
        postRequestWithToken('location-list', {
            userId : userDetails?.user_id,
            email  : userDetails?.email,
        }, (response) => {
            if (response.code === 200 || Number(response.status) === 1) {
                setPlateEmiratesOptions((response?.data || []).map((item) => ({
                    ...item,
                    value : item.code || item.value,
                    label : item.code || item.label,
                    name  : item.label || item.location_name || '',
                })));
            }
        });
    }, []);

    useEffect(() => {
        if (!isEdit || !userDetails?.access_token) return;
        if (!routeCustomerId) {
            navigate('/partners/customer-list');
            return;
        }
        setDetailsLoading(true);
        postRequestWithToken('partner-customer-details', {
            userId      : userDetails?.user_id,
            email       : userDetails?.email,
            customer_id : routeCustomerId,
        }, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok && response.data) {
                hydrateForm(response.data, stationOptions, plateEmiratesOptions);
            } else {
                toast(getBackendErrorMessage(response, 'Failed to load customer.'), { type: 'error' });
            }
            setDetailsLoading(false);
        });
    }, [isEdit, routeCustomerId, stationOptions, plateEmiratesOptions]);

    if (detailsLoading) {
        return (
            <div className={styles.addShopContainer}>
                <Loader />
            </div>
        );
    }

    return (
        <div className={styles.addShopContainer}>
            <div className={styles.addHeading}>{isEdit ? 'Edit Customer' : 'Add Customer'}</div>
            <div className={styles.addShopFormSection}>
                <ToastContainer />
                <form className={styles.formSection} onSubmit={handleSubmit}>
                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Customer Details</div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="customerName">Customer Name</label>
                                <input
                                    id="customerName"
                                    type="text"
                                    autoComplete="off"
                                    placeholder="Customer Name"
                                    className={styles.inputField}
                                    value={customerName}
                                    onChange={(e) => {
                                        setCustomerName(e.target.value);
                                        markFieldEdited('customerName');
                                    }}
                                />
                                {errors.customerName && !customerName && <p className={styles.error} style={{ color: 'red' }}>{errors.customerName}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="contactNumber">Mobile Number</label>
                                <PhoneInput
                                    country="ae"
                                    value={contactNumber}
                                    onChange={handlePhoneChange}
                                    onBlur={handlePhoneBlur}
                                    enableSearch
                                    countryCodeEditable={false}
                                    containerClass={styles.phoneInputContainer}
                                    inputClass={styles.phoneInputField}
                                    buttonClass={styles.phoneInputButton}
                                    dropdownClass={styles.phoneInputDropdown}
                                    placeholder="Mobile Number"
                                />
                                {errors.contactNumber && <p className={styles.error} style={{ color: 'red' }}>{errors.contactNumber}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Email Address</label>
                                <input
                                    type="email"
                                    autoComplete="off"
                                    placeholder="Email Address"
                                    className={styles.inputField}
                                    value={email}
                                    onChange={handleEmailChange}
                                    onBlur={handleEmailBlur}
                                />
                                {errors.email && <p className={styles.error} style={{ color: 'red' }}>{errors.email}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Emirates</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={emiratesOptions}
                                    value={emirates}
                                    onChange={(selected) => {
                                        setEmirates(selected);
                                        markFieldEdited('emirates');
                                    }}
                                    placeholder="Select Emirates"
                                    isClearable
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="address">Address</label>
                                <input
                                    id="address"
                                    type="text"
                                    autoComplete="off"
                                    placeholder="Address"
                                    className={styles.inputField}
                                    value={address}
                                    onChange={(e) => {
                                        setAddress(e.target.value);
                                        markFieldEdited('address');
                                    }}
                                />
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Select Station</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={stationOptions}
                                    value={station}
                                    onChange={handleStationChange}
                                    placeholder="Select Station"
                                    isClearable
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={`${styles.addShopInputContainer} ${styles.fieldHalfWidth}`}>
                                <label className={styles.addShopLabel}>Select Chargers</label>
                                <div className={styles.chargerMultiSelect}>
                                    <MultiSelect
                                        options={chargerOptions}
                                        value={chargers}
                                        onChange={(selected) => setChargers(selected || [])}
                                        labelledBy="Select Chargers"
                                        hasSelectAll
                                        disableSearch={!chargerOptions.length}
                                        disabled={!station}
                                        closeOnChangedValue={false}
                                        ItemRenderer={ChargerOption}
                                        overrideStrings={{
                                            allItemsAreSelected : 'All chargers selected',
                                            selectSomeItems     : station ? 'Select Chargers' : 'Select a Station First',
                                            selectAll           : 'Select All',
                                            search              : 'Search',
                                            noOptions           : 'No chargers for this station',
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className={styles.formSectionBlock}>
                        <div className={styles.sectionHeadingRow}>
                            <div className={styles.formSectionHeading}>Vehicle Details</div>
                            <button type="button" onClick={addVehicle} className={styles.featureButton}>
                                <img src={Add} alt="Add" className={styles.addImg} />
                                <span>Add</span>
                            </button>
                        </div>
                        {vehicles.map((vehicle, index) => (
                            <div key={index} className={styles.vehicleEntryBlock}>
                                {index > 0 && (
                                    <div className={styles.vehicleEntryHeader}>
                                        <button
                                            type="button"
                                            className={styles.removeButton}
                                            style={{ position: 'static' }}
                                            onClick={() => handleRemoveVehicle(index)}
                                        >
                                            <AiOutlineClose size={20} style={{ padding: '2px' }} />
                                        </button>
                                    </div>
                                )}
                                <div className={styles.row}>
                                    <div className={styles.addShopInputContainer}>
                                        <label className={styles.addShopLabel}>Vehicle Type</label>
                                        <Select
                                            className={styles.addShopSelect}
                                            options={vehicleTypeOptions}
                                            value={vehicle.vehicleType}
                                            onChange={(selectedOption) => handleVehicleTypeChange(index, selectedOption)}
                                            placeholder="Select Vehicle Type"
                                            isClearable
                                            menuPortalTarget={document.body}
                                            menuPosition="fixed"
                                            styles={selectMenuStyles}
                                        />
                                        {errors[`vehicleType_${index}`] && <p className={styles.error} style={{ color: 'red' }}>{errors[`vehicleType_${index}`]}</p>}
                                    </div>
                                    <div className={styles.addShopInputContainer}>
                                        <label className={styles.addShopLabel}>Vehicle Make</label>
                                        <Select
                                            className={styles.addShopSelect}
                                            options={vehicle.vehicleMakeOption}
                                            value={vehicle.vehicleMake}
                                            onChange={(selectedOption) => handleVehicleMakeChange(index, selectedOption)}
                                            placeholder="Select Vehicle Make"
                                            isClearable
                                            isDisabled={!vehicle.vehicleType}
                                            menuPortalTarget={document.body}
                                            menuPosition="fixed"
                                            styles={selectMenuStyles}
                                        />
                                        {errors[`vehicleMake_${index}`] && <p className={styles.error} style={{ color: 'red' }}>{errors[`vehicleMake_${index}`]}</p>}
                                    </div>
                                </div>
                                <div className={styles.row}>
                                    <div className={styles.addShopInputContainer}>
                                        <label className={styles.addShopLabel}>Vehicle Model</label>
                                        <Select
                                            className={styles.addShopSelect}
                                            options={vehicle.vehicleModelOption}
                                            value={vehicle.vehicleModel}
                                            onChange={(selectedOption) => {
                                                handleVehicleFieldChange(index, { vehicleModel: selectedOption }, ['vehicleModel']);
                                            }}
                                            placeholder="Select Vehicle Model"
                                            isClearable
                                            isDisabled={!vehicle.vehicleMake}
                                            menuPortalTarget={document.body}
                                            menuPosition="fixed"
                                            styles={selectMenuStyles}
                                        />
                                        {errors[`vehicleModel_${index}`] && <p className={styles.error} style={{ color: 'red' }}>{errors[`vehicleModel_${index}`]}</p>}
                                    </div>
                                    <div className={styles.addShopInputContainer}>
                                        <label className={styles.addShopLabel}>Vehicle Details</label>
                                        <div className={styles.vehicleSpecField}>
                                            <div className={styles.vehicleSpecEmirates}>
                                                <Select
                                                    className={styles.addShopSelect}
                                                    options={plateEmiratesOptions}
                                                    value={vehicle.plateEmirates}
                                                    onChange={(selectedOption) => {
                                                        handleVehicleFieldChange(index, { plateEmirates: selectedOption }, ['plateEmirates']);
                                                    }}
                                                    placeholder="Emirates"
                                                    isClearable
                                                    menuPortalTarget={document.body}
                                                    menuPosition="fixed"
                                                    styles={selectMenuStyles}
                                                />
                                            </div>
                                            <div className={styles.vehicleSpecPlate}>
                                                <input
                                                    type="text"
                                                    autoComplete="off"
                                                    placeholder="Plate Code"
                                                    className={styles.vehicleSpecInput}
                                                    value={vehicle.plateCode}
                                                    onChange={(e) => {
                                                        handleVehicleFieldChange(index, { plateCode: e.target.value }, ['plateCode']);
                                                    }}
                                                />
                                                <input
                                                    type="text"
                                                    autoComplete="off"
                                                    placeholder="Plate Number"
                                                    className={styles.vehicleSpecInput}
                                                    value={vehicle.plateNumber}
                                                    onChange={(e) => {
                                                        handleVehicleFieldChange(index, { plateNumber: e.target.value }, ['plateNumber']);
                                                    }}
                                                />
                                            </div>
                                        </div>
                                        {(errors[`plateEmirates_${index}`] || errors[`plateCode_${index}`] || errors[`plateNumber_${index}`]) && (
                                            <p className={styles.error} style={{ color: 'red' }}>
                                                {errors[`plateEmirates_${index}`] || errors[`plateCode_${index}`] || errors[`plateNumber_${index}`]}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <div className={styles.row}>
                                    <div className={`${styles.addShopInputContainer} ${styles.fieldHalfWidth}`}>
                                        <label className={styles.addShopLabel}>Vehicle Specification</label>
                                        <Select
                                            className={styles.addShopSelect}
                                            options={vehicleSpecificationOptions}
                                            value={vehicle.vehicleSpecification}
                                            onChange={(selectedOption) => {
                                                handleVehicleFieldChange(index, { vehicleSpecification: selectedOption }, ['vehicleSpecification']);
                                            }}
                                            placeholder="Select Vehicle Specification"
                                            isClearable
                                            menuPortalTarget={document.body}
                                            menuPosition="fixed"
                                            styles={selectMenuStyles}
                                        />
                                        {errors[`vehicleSpecification_${index}`] && <p className={styles.error} style={{ color: 'red' }}>{errors[`vehicleSpecification_${index}`]}</p>}
                                    </div>
                                </div>
                            </div>
                        ))}
                        {errors.vehicles && <p className={styles.error} style={{ color: 'red' }}>{errors.vehicles}</p>}
                    </div>

                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Session Allocation</div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="sessionAllocation">Monthly Session Allocation</label>
                                <input
                                    id="sessionAllocation"
                                    type="text"
                                    autoComplete="off"
                                    placeholder="Monthly Session Allocation"
                                    className={styles.inputField}
                                    value={sessionAllocation}
                                    onChange={(e) => handleDecimalInput(e.target.value, setSessionAllocation)}
                                />
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="allocatedTime">Allocated Time In Minute</label>
                                <input
                                    id="allocatedTime"
                                    type="text"
                                    autoComplete="off"
                                    placeholder="Allocated Time In Minute"
                                    className={styles.inputField}
                                    value={allocatedTime}
                                    onChange={(e) => handleDecimalInput(e.target.value, setAllocatedTime)}
                                />
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={`${styles.addShopInputContainer} ${styles.fieldHalfWidth}`}>
                                <label className={styles.addShopLabel} htmlFor="kwhAllocated">kWh Allocation/Month</label>
                                <input
                                    id="kwhAllocated"
                                    type="text"
                                    autoComplete="off"
                                    placeholder="kWh Allocation/Month"
                                    className={styles.inputField}
                                    value={kwhAllocated}
                                    onChange={(e) => handleDecimalInput(e.target.value, setKwhAllocated)}
                                />
                            </div>
                            {/* <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="extraCharge">Extra Charge/Min Over Allocated Time (AED)</label>
                                <input
                                    id="extraCharge"
                                    type="text"
                                    autoComplete="off"
                                    placeholder="Extra Charge/Min Over Allocated Time (AED)"
                                    className={styles.inputField}
                                    value={extraCharge}
                                    onChange={(e) => handleDecimalInput(e.target.value, setExtraCharge)}
                                />
                            </div> */}
                        </div>
                    </div>

                    <div className={styles.editButton}>
                        <button type="button" className={styles.editCancelBtn} onClick={() => navigate('/partners/customer-list')}>Cancel</button>
                        <button disabled={loading} type="submit" className={styles.editSubmitBtn}>
                            {loading ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2"></span>
                                    Submit...
                                </>
                            ) : (
                                isEdit ? 'Edit Customer' : 'Add Customer'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default PartnerCustomerForm;
