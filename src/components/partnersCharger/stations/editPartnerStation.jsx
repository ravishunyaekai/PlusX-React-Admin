import { useState, useEffect } from "react";
import Select from "react-select";
import styles from './addPartnerStation.module.css';
import { useNavigate, useParams } from 'react-router-dom';
import Loader from '../../SharedComponent/Loader/Loader';
import { postRequestWithToken } from '../../../api/Requests';
import { toast, ToastContainer } from "react-toastify";
import 'react-toastify/dist/ReactToastify.css';
import PhoneInput from 'react-phone-input-2';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import 'react-phone-input-2/lib/style.css';
import ReactInputMask from "react-input-mask";
import { applyBackendFieldErrors, getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
import UploadIcon from '../../../assets/images/uploadicon.svg';
import PdfIcon from "../../../assets/images/PdfIcon.svg";
import { AiOutlineClose } from 'react-icons/ai';

const emiratesOptions = [
    { value: 'Abu Dhabi',      label: 'Abu Dhabi' },
    { value: 'Ajman',          label: 'Ajman' },
    { value: 'Dubai',          label: 'Dubai' },
    { value: 'Fujairah',       label: 'Fujairah' },
    { value: 'Ras Al Khaimah', label: 'Ras Al Khaimah' },
    { value: 'Sharjah',        label: 'Sharjah' },
    { value: 'Umm Al Quwain',  label: 'Umm Al Quwain' },
];

const stationTypeOptions = [
    { value: 'Public Station',   label: 'Public Station' },
    { value: 'Private Stations', label: 'Private Stations' },
];

const investedByOptions = [
    { value: 'Client',          label: 'Client' },
    { value: 'PlusX Electric',  label: 'PlusX Electric' },
];

const stationStatusOptions = [
    { value: 'Active',             label: 'Active' },
    { value: 'Inactive',           label: 'Inactive' },
    { value: 'Under maintenance',  label: 'Under Maintenance' },
];

const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const emptyTimeSlots = () => WEEK_DAYS.reduce((slots, day) => {
    slots[day] = { open: '', close: '', openMandatory: false, closeMandatory: false };
    return slots;
}, {});

const normalizeStationTypeValue = (value) => {
    const key = String(value ?? '').trim().toLowerCase();
    if (key === 'public station' || key === 'public stations') return 'Public Station';
    if (key === 'private station' || key === 'private stations') return 'Private Stations';
    return String(value ?? '').trim();
};

const normalizeStationStatusValue = (value) => {
    const key = String(value ?? '').trim().toLowerCase();
    const aliases = {
        active: 'Active',
        inactive: 'Inactive',
        'in-active': 'Inactive',
        'under maintenance': 'Under maintenance',
    };
    return aliases[key] || String(value ?? '').trim();
};

const MIN_MOBILE_DIGITS = 9;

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
        backgroundColor: state.isSelected
            ? '#00ffc3'
            : state.isFocused
                ? '#333333'
                : '#242424',
        color: state.isSelected ? '#000000' : '#ffffff',
        cursor: 'pointer',
    }),
};

const findSelectOption = (options, value) => {
    const v = String(value ?? '').trim();
    if (!v) return null;
    return options.find(
        (o) => o.value.toLowerCase() === v.toLowerCase() || o.label.toLowerCase() === v.toLowerCase()
    ) || { value: v, label: v };
};

const buildOperatingHoursPayload = (isAlwaysOpen, timeSlots) => {
    if (isAlwaysOpen) {
        return {
            always_open: 1,
            days: [],
            operating_hours: 'Always Open',
        };
    }

    const payload = { always_open: 0, days: [] };
    const parts = [];
    Object.entries(timeSlots).forEach(([day, times]) => {
        if (times.open && times.close) {
            const key = day.toLowerCase();
            payload.days.push(key);
            payload[`${key}_open_time`] = times.open;
            payload[`${key}_close_time`] = times.close;
            parts.push(`${key} ${times.open}-${times.close}`);
        }
    });
    payload.operating_hours = parts.join(', ');
    return payload;
};

const isAlwaysOpenFlag = (value) => value === true || value === 1 || value === '1' || value === 'true';

const readOperatingHours = (data = {}) => {
    const hours = data.operating_hours;
    const hoursObject = hours && typeof hours === 'object' ? hours : null;
    const hoursText = typeof hours === 'string'
        ? hours.trim().toLowerCase()
        : String(data.operating_hour ?? '').trim().toLowerCase();
    const alwaysOpen = isAlwaysOpenFlag(hoursObject?.always_open)
        || isAlwaysOpenFlag(data.always_open)
        || hoursText === 'always open'
        || hoursText === '24 x 7'
        || hoursText === '24x7';

    const slots = emptyTimeSlots();
    if (alwaysOpen) {
        return { isAlwaysOpen: true, timeSlots: slots };
    }

    const schedule = hoursObject?.schedule;
    if (schedule && typeof schedule === 'object') {
        WEEK_DAYS.forEach((day) => {
            const entry = schedule[day.toLowerCase()];
            if (!entry || entry.closed || !entry.open || !entry.close) return;
            slots[day].open = String(entry.open);
            slots[day].close = String(entry.close);
            slots[day].openMandatory = true;
            slots[day].closeMandatory = true;
        });
    }

    if (data.open_days && data.open_timing) {
        const openDays = String(data.open_days).split('_').map((day) => {
            const trimmedDay = day.trim();
            return trimmedDay.charAt(0).toUpperCase() + trimmedDay.slice(1).toLowerCase();
        });
        const openTimings = String(data.open_timing).split('_');
        openDays.forEach((day, index) => {
            if (slots[day] && openTimings[index] && openTimings[index] !== 'Closed') {
                const [openTime, closeTime] = openTimings[index].split('-');
                if (openTime && closeTime) {
                    slots[day].open = openTime;
                    slots[day].close = closeTime;
                    slots[day].openMandatory = true;
                    slots[day].closeMandatory = true;
                }
            }
        });
    }

    WEEK_DAYS.forEach((day) => {
        const key = day.toLowerCase();
        const open = data[`${key}_open_time`] ?? data[`${key}_open`];
        const close = data[`${key}_close_time`] ?? data[`${key}_close`];
        if (open && close) {
            slots[day].open = String(open);
            slots[day].close = String(close);
            slots[day].openMandatory = true;
            slots[day].closeMandatory = true;
        }
    });

    const summary = typeof hours === 'string' ? hours : String(data.operating_hour ?? '');
    summary.split(',').forEach((part) => {
        const match = part.trim().match(/^([a-zA-Z]+)\s+(\d{2}:\d{2})-(\d{2}:\d{2})$/);
        if (!match) return;
        const day = match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase();
        if (!slots[day] || slots[day].open) return;
        slots[day].open = match[2];
        slots[day].close = match[3];
        slots[day].openMandatory = true;
        slots[day].closeMandatory = true;
    });

    return { isAlwaysOpen: false, timeSlots: slots };
};

const EditPartnerStation = () => {
    const userDetails           = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate              = useNavigate();
    const { stationId: routeStationId } = useParams();
    const [errors, setErrors]   = useState({});
    const [loading, setLoading] = useState(false);
    const [detailsLoading, setDetailsLoading] = useState(true);

    const [stationName, setStationName]                     = useState('');
    const [stationType, setStationType]                     = useState(null);
    const [investedBy, setInvestedBy]                       = useState(null);
    const [name, setName]                                   = useState('');
    const [remarks, setRemarks]                             = useState('');
    const [agreementDocs, setAgreementDocs]                 = useState('');
    const [plusxRevenue, setPlusxRevenue]                   = useState('');
    const [custRevenue, setCustRevenue]                     = useState('');
    const [address, setAddress]                             = useState('');
    const [emirates, setEmirates]                           = useState(null);
    const [latitude, setLatitude]                           = useState('');
    const [longitude, setLongitude]                         = useState('');
    const [managerName, setManagerName]                     = useState('');
    const [contactNumber, setContactNumber]                 = useState("");
    const [phoneCountry, setPhoneCountry]                   = useState({ dialCode: '971', countryCode: 'ae' });
    const [email, setEmail]                                 = useState("");
    const [password, setPassword]                           = useState("");
    const [confirmPassword, setConfirmPassword]             = useState('');
    const [showPassword, setShowPassword]                   = useState(false);
    const [showConfirmPassword, setShowConfirmPassword]     = useState(false);
    const [stationStatus, setStationStatus]                 = useState(null);
    const [isAlwaysOpen, setIsAlwaysOpen]                   = useState(false);
    const [timeSlots, setTimeSlots]                         = useState(emptyTimeSlots);

    const getLocalMobile = (phone = contactNumber, country = phoneCountry) => {
        if (!phone || !country?.dialCode) return '';
        return phone.startsWith(country.dialCode)
            ? phone.slice(country.dialCode.length)
            : phone;
    };

    const handlePhoneChange = (phone, country) => {
        setContactNumber(phone);
        setPhoneCountry(country);
        setErrors((prev) => ({ ...prev, contactNumber: '' }));
    };

    const handleTimeChange = (day, timeType) => (event) => {
        const value = event.target.value.replace(/[^0-9:-]/g, '');

        setTimeSlots((prev) => {
            const updatedTimeSlots = {
                ...prev,
                [day]: {
                    ...prev[day],
                    [timeType]: value,
                },
            };
            if (timeType === 'open') {
                updatedTimeSlots[day].closeMandatory = Boolean(value);
            } else if (timeType === 'close') {
                if (value) {
                    updatedTimeSlots[day].openMandatory = true;
                } else if (!updatedTimeSlots[day].open) {
                    updatedTimeSlots[day].openMandatory = false;
                }
            }
            return updatedTimeSlots;
        });
        setErrors((prev) => ({ ...prev, timeSlots: '', [`${day}OpenTime`]: '', [`${day}CloseTime`]: '' }));
    };

    const handleAlwaysOpenChange = (event) => {
        setIsAlwaysOpen(event.target.checked);
        setErrors((prev) => ({ ...prev, timeSlots: '' }));
    };

    const handleCancel = () => {
        navigate('/partners/stations-list');
    };

    const validateForm = () => {
        const fields = [
            { name: "stationName",         value: stationName,          errorMessage: "Station Name is required." },
            { name: "stationType",         value: stationType,          errorMessage: "Station Type is required." },
            { name: "investedBy",          value: investedBy,           errorMessage: "Invested By is required." },
            { name: "name",                value: name,                 errorMessage: "Name is required." },
            { name: "remarks",             value: remarks,              errorMessage: "Remarks is required." },
            { name: "plusxRevenue",        value: plusxRevenue,         errorMessage: "Plusx Revenue is required." },
            { name: "custRevenue",         value: custRevenue,          errorMessage: "Customer Revenue is required." },
            { name: "emirates",            value: emirates,             errorMessage: "Emirates is required." },
            { name: "address",             value: address,              errorMessage: "Address is required." },
            { name: "latitude",            value: latitude,             errorMessage: "Latitude is required." },
            { name: "longitude",           value: longitude,            errorMessage: "Longitude is required." },
            { name: "managerName",         value: managerName,          errorMessage: "Manager Name is required." },
            { name: "email",               value: email,                errorMessage: "Please enter a valid Email ID.", isEmail: true },
            { name: "contactNumber",       value: contactNumber,        errorMessage: "Please enter a valid contact number.", isMobile: true, optional: true },
            { name: "stationStatus",       value: stationStatus,        errorMessage: "Station Status is required." },
        ];

        if (password || confirmPassword) {
            if (!password) {
                fields.push({ name: "password", value: password, errorMessage: "Password is required." });
            }
            if (!confirmPassword) {
                fields.push({ name: "confirmPassword", value: confirmPassword, errorMessage: "Confirm Password is required." });
            }
            if (password && confirmPassword && password !== confirmPassword) {
                fields.push({ name: "confirmPassword", value: confirmPassword, errorMessage: "Passwords do not match.", isPasswordMatch: true });
            }
        }

        const newErrors = fields.reduce((formErrors, { name, value, errorMessage, isEmail, isMobile, isPasswordMatch, optional }) => {
            if (isMobile && optional) {
                const local = getLocalMobile(value);
                if (local && local.length < MIN_MOBILE_DIGITS) {
                    formErrors[name] = errorMessage;
                }
                return formErrors;
            }
            if (!value) {
                formErrors[name] = errorMessage;
            } else if (isEmail && !/\S+@\S+\.\S+/.test(value)) {
                formErrors[name] = errorMessage;
            } else if (isPasswordMatch && value !== password) {
                formErrors[name] = "Passwords do not match.";
            } else if (name === 'password' && value.length < 6) {
                formErrors[name] = "Password should be at least 6 characters long.";
            }
            return formErrors;
        }, {});

        const hasValidTimeSlot = Object.values(timeSlots).some(
            (times) => times.open && times.close
        );

        if (!isAlwaysOpen && !hasValidTimeSlot) {
            newErrors.timeSlots = "Either select 'Always Open' or fill at least one time slot.";
        }

        if (!isAlwaysOpen) {
            Object.entries(timeSlots).forEach(([day, times]) => {
                if (times.open && !times.close) {
                    newErrors[`${day}CloseTime`] = `${day} Close Time is required`;
                }
                if (times.close && !times.open) {
                    newErrors[`${day}OpenTime`] = `${day} Open Time is required`;
                }
            });
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setLoading(true);
        if (validateForm()) {
            const localContact = getLocalMobile().trim();
            const hours = buildOperatingHoursPayload(isAlwaysOpen, timeSlots);
            const obj = {
                userId              : userDetails?.user_id,
                email               : userDetails?.email,
                station_id          : String(routeStationId).trim(),
                station_name        : String(stationName).trim(),
                station_type        : stationType?.value || '',
                address             : String(address).trim(),
                state_emirate       : emirates?.value || '',
                latitude            : String(latitude).trim() || null,
                longitude           : String(longitude).trim() || null,
                manager_name        : String(managerName).trim(),
                contact_person      : String(managerName).trim(),
                contact_number      : localContact || null,
                master_email        : String(email).trim(),
                admin_status        : stationStatus?.value || 'Active',
                always_open         : hours.always_open,
                days                : hours.days,
                operating_hours     : hours.operating_hours,
            };

            WEEK_DAYS.forEach((day) => {
                const key = day.toLowerCase();
                if (hours[`${key}_open_time`]) {
                    obj[`${key}_open_time`] = hours[`${key}_open_time`];
                    obj[`${key}_close_time`] = hours[`${key}_close_time`];
                }
            });

            if (password) {
                obj.master_password = String(password).trim();
                obj.confirm_password = confirmPassword;
            }

            postRequestWithToken('partner-station-edit', obj, async (response) => {
                if (response.status === 1 || response.code === 200) {
                    toast(getBackendErrorMessage(response, 'Station updated successfully!'), { type: 'success' });
                    setTimeout(() => {
                        setLoading(false);
                        navigate('/partners/stations-list');
                    }, 1000);
                } else {
                    const applied = applyBackendFieldErrors(
                        response,
                        setErrors,
                        { email: 'email', contact: 'contactNumber' },
                        {
                            email: 'Station master email already exists',
                            contact: 'Contact number already exist',
                        },
                        [
                            { match: /confirm password/i, key: 'confirmPassword' },
                            { match: 'confirm_password', key: 'confirmPassword', label: 'Confirm Password' },
                        ]
                    );
                    if (!applied) {
                        toast(getBackendErrorMessage(response), { type: 'error' });
                    }
                    setLoading(false);
                }
            });
        } else {
            toast.error("Some fields are missing");
            setLoading(false);
        }
    };

    const handleOnBlur = (value) => {
        const currentAddress = value;
        const geocoder       = new window.google.maps.Geocoder();
        geocoder.geocode({ address: currentAddress }, (results, status) => {
            if (status === 'OK' && results[0]) {
                const lat = results[0].geometry.location.lat();
                const lng = results[0].geometry.location.lng();

                setLatitude(lat);
                setLongitude(lng);
            }
        });
    };

    const hydrateFormFromDetails = (data = {}) => {
        setStationName(data.station_name ?? '');
        setStationType(findSelectOption(stationTypeOptions, normalizeStationTypeValue(data.station_type)));
        setAddress(data.address ?? '');
        setEmirates(findSelectOption(emiratesOptions, data.state_emirate ?? data.emirates));
        setLatitude(data.latitude != null ? String(data.latitude) : '');
        setLongitude(data.longitude != null ? String(data.longitude) : '');
        setManagerName(data.manager_name ?? data.contact_person ?? '');

        const dialCode = String(data.country_code || '+971').replace(/\D/g, '') || '971';
        const rawContact = String(data.manager_contact_no ?? data.contact_number ?? '').replace(/\D/g, '');
        if (rawContact) {
            setContactNumber(rawContact.startsWith(dialCode) ? rawContact : `${dialCode}${rawContact}`);
        } else {
            setContactNumber('');
        }
        setPhoneCountry((prev) => ({ ...prev, dialCode }));

        setEmail(data.manager_email ?? data.master_email ?? data.contact_email ?? '');
        setStationStatus(
            findSelectOption(
                stationStatusOptions,
                normalizeStationStatusValue(data.admin_status ?? data.administrative_status ?? data.station_status)
            )
        );

        const hours = readOperatingHours(data);
        setIsAlwaysOpen(hours.isAlwaysOpen);
        setTimeSlots(hours.timeSlots);
    };

    const fetchStationDetails = () => {
        if (!routeStationId) {
            toast.error('Invalid station.');
            navigate('/partners/stations-list');
            return;
        }
        setDetailsLoading(true);
        const obj = {
            userId     : userDetails?.user_id,
            email      : userDetails?.email,
            station_id : routeStationId,
        };
        postRequestWithToken('partner-station-details', obj, (response) => {
            const isSuccess = response.code === 200 || Number(response.status) === 1;
            if (isSuccess && response.data) {
                hydrateFormFromDetails(response.data);
            } else {
                toast(getBackendErrorMessage(response, 'Failed to load station.'), { type: 'error' });
                console.log('error in partner-station-details API', response);
            }
            setDetailsLoading(false);
        });
    };

    useEffect(() => {
        if (!userDetails || !userDetails.access_token) {
            navigate('/login');
            return;
        }
        fetchStationDetails();
    }, [routeStationId]);

    if (detailsLoading) {
        return (
            <div className={styles.addShopContainer}>
                <Loader />
            </div>
        );
    }

    const handleAgreementDocs = (event) => {
        const selectedFile = event.target.files[0];
        if (selectedFile && selectedFile.type.startsWith('application/')) {  //application/pdf
            setAgreementDocs(selectedFile);
            setErrors((prev) => ({ ...prev, agreementDocs: "" }));
        } else {
            toast('Please upload a valid pdf file.', {type:'error'})
        }
    };
    const handleRemoveAgreementDocs = () => setAgreementDocs(null);

    return (
        <div className={styles.addShopContainer}>
            <div className={styles.addHeading}>Edit Station</div>
            <div className={styles.addShopFormSection}>
                <ToastContainer />
                <form className={styles.formSection} onSubmit={handleSubmit}>
                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Station Information</div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="stationName">Station Name</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="stationName"
                                    placeholder="Station Name"
                                    className={styles.inputField}
                                    value={stationName}
                                    onChange={(e) => setStationName(e.target.value)}
                                />
                                {errors.stationName && stationName === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.stationName}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Station Type</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={stationTypeOptions}
                                    value={stationType}
                                    onChange={(selectedOption) => {
                                        setStationType(selectedOption);
                                        setErrors((prev) => ({ ...prev, stationType: '' }));
                                    }}
                                    placeholder="Select Station Type"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.stationType && !stationType && <p className={styles.error} style={{ color: 'red' }}>{errors.stationType}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Invested By</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={investedByOptions}
                                    value={investedBy}
                                    onChange={(selectedOption) => {
                                        setInvestedBy(selectedOption);
                                        setErrors((prev) => ({ ...prev, investedBy: '' }));
                                    }}
                                    placeholder="Select Invested By"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.investedBy && !investedBy && <p className={styles.error} style={{ color: 'red' }}>{errors.investedBy}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                {investedBy && (<>
                                    <label className={styles.addShopLabel} htmlFor="name">Name</label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        id="name"
                                        placeholder="Name"
                                        className={styles.inputField}
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                    />
                                    {errors.name && name === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.name}</p>}
                                    </>
                                )}
                                
                            </div>
                        </div>

                        {investedBy && (
                            <>
                                <div className={styles.row}>
                                    <div className={styles.addShopInputContainer}>
                                        <label className={styles.addShopLabel} htmlFor="remarks">Remarks</label>
                                        <textarea
                                            id="remarks"
                                            placeholder="Enter Remarks"
                                            className={styles.inputField}
                                            rows="2"
                                            value={remarks}
                                            onChange={(e) => setRemarks(e.target.value)}
                                        />
                                        {errors.remarks && remarks === '' && <p classremarks={styles.error} style={{ color: 'red' }}>{errors.remarks}</p>}
                                    </div>
                                </div>
                                <div className={styles.row}>
                                    <div className={styles.addShopInputContainer}>
                                        <div className={styles.fileUpload}>
                                            <label className={styles.fileLabel}>Upload Agreement Document</label>
                                            <div className={styles.fileDropZone}>
                                                <input
                                                    type="file"
                                                    id="agreementDocs"
                                                    accept=".pdf"
                                                    onChange={handleAgreementDocs}
                                                    style={{ display: 'none' }}
                                                />
                                                {!agreementDocs ? (
                                                    <label htmlFor="agreementDocs" className={styles.fileUploadLabel}>
                                                        <img src={UploadIcon} alt="Upload Icon" className={styles.uploadIcon} />
                                                        <p>Select File to Upload <br /> or Drag & Drop, Copy & Paste Files</p>
                                                    </label>
                                                ) : (
                                                    <div className={styles.imageContainer}>
                                                        <img src={PdfIcon} alt="Preview" className={styles.previewImage} 
                                                        style={{ height : '100px' }}/>
                                                        <button type="button" className={styles.removeButton} onClick={handleRemoveAgreementDocs}>
                                                            <AiOutlineClose size={15} style={{ padding: '2px' }} />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Revenue model</div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="plusxRevenue">PlusX Electric Revenue Share</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="plusxRevenue"
                                    placeholder="PlusX Electric Revenue Share"
                                    className={styles.inputField}
                                    value={plusxRevenue}
                                    onChange={(e) => setPlusxRevenue(e.target.value)}
                                />
                                {errors.plusxRevenue && plusxRevenue === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.plusxRevenue}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="custRevenue">Customer Revenue Share</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="custRevenue"
                                    placeholder="Customer Revenue Share"
                                    className={styles.inputField}
                                    value={custRevenue}
                                    onChange={(e) => setCustRevenue(e.target.value)}
                                />
                                {errors.custRevenue && custRevenue === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.custRevenue}</p>}
                            </div>
                        </div>
                    </div>

                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Location Details</div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Emirates</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={emiratesOptions}
                                    value={emirates}
                                    onChange={(selectedOption) => {
                                        setEmirates(selectedOption);
                                        setErrors((prev) => ({ ...prev, emirates: '' }));
                                    }}
                                    placeholder="Select Emirates"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.emirates && !emirates && <p className={styles.error} style={{ color: 'red' }}>{errors.emirates}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="address">Address</label>
                                <input
                                    className={styles.inputField}
                                    type="text"
                                    autoComplete='off'
                                    id="address"
                                    placeholder="Enter Address"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    onBlur={(e) => handleOnBlur(e.target.value)}
                                />
                                {errors.address && address === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.address}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="latitude">Latitude</label>
                                <input
                                    type="text"
                                    id="latitude"
                                    autoComplete="off"
                                    placeholder="Latitude"
                                    className={styles.inputField}
                                    value={latitude}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        if (/^-?\d*\.?\d{0,8}$/.test(value)) {
                                            setLatitude(value);
                                        }
                                    }}
                                />
                                {errors.latitude && latitude === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.latitude}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="longitude">Longitude</label>
                                <input
                                    type="text"
                                    id="longitude"
                                    autoComplete="off"
                                    placeholder="Longitude"
                                    className={styles.inputField}
                                    value={longitude}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        if (/^-?\d*\.?\d{0,8}$/.test(value)) {
                                            setLongitude(value);
                                        }
                                    }}
                                />
                                {errors.longitude && longitude === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.longitude}</p>}
                            </div>
                        </div>
                    </div>

                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Manager Details</div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="managerName">Manager Name</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="managerName"
                                    placeholder="Manager Name"
                                    className={styles.inputField}
                                    value={managerName}
                                    onChange={(e) => setManagerName(e.target.value)}
                                />
                                {errors.managerName && managerName === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.managerName}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Email ID</label>
                                <input
                                    className={styles.inputField}
                                    type="email"
                                    autoComplete='off'
                                    placeholder="Email ID"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value.slice(0, 50));
                                        setErrors((prev) => ({ ...prev, email: '' }));
                                    }}
                                />
                                {errors.email && <p className="error">{errors.email}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="contactNumber">Contact No (optional)</label>
                                <PhoneInput
                                    country="ae"
                                    value={contactNumber}
                                    onChange={handlePhoneChange}
                                    enableSearch={true}
                                    countryCodeEditable={false}
                                    containerClass={styles.phoneInputContainer}
                                    inputClass={styles.phoneInputField}
                                    buttonClass={styles.phoneInputButton}
                                    dropdownClass={styles.phoneInputDropdown}
                                    placeholder="Contact No"
                                />
                                {errors.contactNumber && <p className="error" style={{ color: 'red' }}>{errors.contactNumber}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Password</label>
                                <div className={styles.passwordContainer}>
                                    <input
                                        className={styles.inputField}
                                        type={showPassword ? "text" : "password"}
                                        autoComplete='off'
                                        placeholder="Leave blank to keep current password"
                                        value={password}
                                        maxLength="20"
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                    <div
                                        className={styles.eyeIcon}
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        style={{ color: showPassword ? '#00ffc3' : '#fff' }}
                                    >
                                        {showPassword ? <FaEye /> : <FaEyeSlash />}
                                    </div>
                                </div>
                                {errors.password && password.length < 6 && <p className="error">{errors.password}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={`${styles.addShopInputContainer} ${styles.fieldHalfWidth}`}>
                                <label className={styles.addShopLabel}>Confirm Password</label>
                                <div className={styles.passwordContainer}>
                                    <input
                                        className={styles.inputField}
                                        type={showConfirmPassword ? "text" : "password"}
                                        autoComplete='off'
                                        placeholder="Confirm new password"
                                        value={confirmPassword}
                                        maxLength="20"
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                    />
                                    <div
                                        className={styles.eyeIcon}
                                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                                        style={{ color: showConfirmPassword ? '#00ffc3' : '#fff' }}
                                    >
                                        {showConfirmPassword ? <FaEye /> : <FaEyeSlash />}
                                    </div>
                                </div>
                                {errors.confirmPassword && <p className="error">{errors.confirmPassword}</p>}
                            </div>
                        </div>
                    </div>

                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Operations Details</div>
                        <div className={styles.addShopInputContainer}>
                            <label className={styles.addShopLabel}>Operating Hours</label>
                            <div className={styles.scheduleSection}>
                                <div className={styles.alwaysOpen}>
                                    <label className={styles.checkboxLabel}>
                                        <input
                                            className={styles.checkboxInput}
                                            autoComplete="off"
                                            type="checkbox"
                                            id="alwaysOpen"
                                            checked={isAlwaysOpen}
                                            onChange={handleAlwaysOpenChange}
                                        />
                                        <span className={styles.checkmark}></span>
                                        <div className={styles.checkboxText}>Always Open</div>
                                    </label>
                                </div>
                                {!isAlwaysOpen && (
                                    <div className={styles.timeSlotContainer}>
                                        {WEEK_DAYS.map((day) => (
                                            <div className={styles.dayRow} key={day}>
                                                <span className={styles.dayLabel}>{day}</span>
                                                <label htmlFor={`${day}OpenTime`} className={styles.inputLabel}>
                                                    <span className={styles.openSection}> Open Time</span>
                                                    <ReactInputMask
                                                        mask="99:99"
                                                        id={`${day}OpenTime`}
                                                        placeholder="Enter time"
                                                        className={styles.timeField}
                                                        value={timeSlots[day].open}
                                                        onChange={handleTimeChange(day, 'open')}
                                                    />
                                                    {errors[`${day}OpenTime`] && <p className={styles.error} style={{ color: 'red' }}>{errors[`${day}OpenTime`]}</p>}
                                                </label>
                                                <label htmlFor={`${day}CloseTime`} className={styles.inputLabel}>
                                                    <span className={styles.openSection}> Close Time</span>
                                                    <ReactInputMask
                                                        mask="99:99"
                                                        id={`${day}CloseTime`}
                                                        placeholder="Enter time"
                                                        className={styles.timeField}
                                                        value={timeSlots[day].close}
                                                        onChange={handleTimeChange(day, 'close')}
                                                    />
                                                    {errors[`${day}CloseTime`] && <p className={styles.error} style={{ color: 'red' }}>{errors[`${day}CloseTime`]}</p>}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {errors.timeSlots && <p className={styles.error} style={{ color: 'red' }}>{errors.timeSlots}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={`${styles.addShopInputContainer} ${styles.fieldHalfWidth}`}>
                                <label className={styles.addShopLabel}>Station Status</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={stationStatusOptions}
                                    value={stationStatus}
                                    onChange={(selectedOption) => {
                                        setStationStatus(selectedOption);
                                        setErrors((prev) => ({ ...prev, stationStatus: '' }));
                                    }}
                                    placeholder="Select Station Status"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.stationStatus && !stationStatus && <p className={styles.error} style={{ color: 'red' }}>{errors.stationStatus}</p>}
                            </div>
                        </div>
                    </div>

                    <div className={styles.editButton}>
                        <button type="button" className={styles.editCancelBtn} onClick={() => handleCancel()}>Cancel</button>
                        <button disabled={loading} type="submit" className={styles.editSubmitBtn}>
                            {loading ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2"></span>
                                    Submit...
                                </>
                            ) : (
                                "Edit Station"
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditPartnerStation;
