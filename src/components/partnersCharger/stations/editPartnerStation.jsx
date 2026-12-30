import { useState, useEffect } from "react";
import Select from "react-select";
import styles from './addPartnerStation.module.css';
import { useNavigate, useParams } from 'react-router-dom';
import Loader from '../../SharedComponent/Loader/Loader';
import { postRequestWithToken, postRequestWithTokenAndFile } from '../../../api/Requests';
import { PARTNER_STATION_IMAGE_BASE, submitPartnerStationRequest } from '../../../utils/partnerChargerFormHelpers';
import { toast, ToastContainer } from "react-toastify";
import 'react-toastify/dist/ReactToastify.css';
import ReactInputMask from "react-input-mask";
import { getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
import UploadIcon from '../../../assets/images/uploadicon.svg';
import PdfIcon from "../../../assets/images/PdfIcon.svg";
import { AiOutlineClose } from 'react-icons/ai';
import Add from '../../../assets/images/Add.svg';

const countryOptions = [
    { value: 'United Arab Emirates',      label: 'United Arab Emirates' },
    { value: 'Saudi Arabia',          label: 'Saudi Arabia' },
    { value: 'Oman',          label: 'Oman' },
    { value: 'India',       label: 'India' },
];
const stateOptions = [
    { value: 'Abu Dhabi',      label: 'Abu Dhabi' },
    { value: 'Dubai',          label: 'Dubai' },
    { value: 'Riyadh ',          label: 'Riyadh ' },
    { value: 'Maharashtra',       label: 'Maharashtra' },
    { value: 'Karnataka', label: 'Karnataka' },
];
const cityOptions = [
    { value: 'Mumbai',      label: 'Mumbai' },
    { value: 'Bengaluru',          label: 'Bengaluru' },
    { value: 'Muscat',          label: 'Muscat' },
    { value: 'Riyadh',       label: 'Riyadh' },
];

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

const valatChargingOptions = [
    { value: 'Yes', label: 'Yes' },
    { value: 'No',  label: 'No' },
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

const showOnPublicListOptions = [
    { value: 'Yes', label: 'Yes' },
    { value: 'No',  label: 'No' },
];

const availableForOptions = [
    { value: 'Open for all',    label: 'Open for all' },
    { value: 'Residents only',  label: 'Residents only' },
];

const parkingFreeOptions = [
    { value: 'Yes', label: 'Yes' },
    { value: 'No',  label: 'No' },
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

const emptyDriver = () => ({ id: `${Date.now()}-${Math.random()}`, name: '', contact: '', email: '' });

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
    const [coverImage, setCoverImage]                       = useState(null);
    const [galleryFiles, setGalleryFiles]                   = useState([]);
    const [loadedGalleryIds, setLoadedGalleryIds]           = useState([]);
    const [plusxRevenue, setPlusxRevenue]                   = useState('');
    const [custRevenue, setCustRevenue]                     = useState('');
    const [address, setAddress]                             = useState('');
    const [country, setCountry]                             = useState(null);
    const [state, setState]                                 = useState(null);
    const [city, setCity]                                   = useState(null);
    const [postalCode, setPostalCode]                       = useState(null);
    const [emirates, setEmirates]                           = useState(null);
    const [latitude, setLatitude]                           = useState('');
    const [longitude, setLongitude]                         = useState('');
    const [stationStatus, setStationStatus]                 = useState(null);
    const [valetCharging, setValetCharging]                 = useState(null);
    const [vcPrice, setVcPrice]                             = useState('');
    const [showOnPublicList, setShowOnPublicList]           = useState({ value: 'No', label: 'No' });
    const [operatedBy, setOperatedBy]                       = useState('');
    const [amenities, setAmenities]                         = useState('');
    const [description, setDescription]                     = useState('');
    const [availableFor, setAvailableFor]                   = useState(null);
    const [parkingFree, setParkingFree]                     = useState(null);
    const [parkingFee, setParkingFee]                       = useState('');
    const [isAlwaysOpen, setIsAlwaysOpen]                   = useState(false);
    const [timeSlots, setTimeSlots]                         = useState(emptyTimeSlots);
    const [drivers, setDrivers]                             = useState(() => [emptyDriver()]);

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
            { name: "country",             value: country,              errorMessage: "Country is required." },
            { name: "city",                value: city,                 errorMessage: "City is required." },
            { name: "state",               value: state,                errorMessage: "State is required." },
            { name: "emirates",            value: emirates,             errorMessage: "Emirates is required." },
            { name: "address",             value: address,              errorMessage: "Address is required." },
            { name: "postalCode",          value: postalCode,           errorMessage: "Postal Code is required." },
            { name: "latitude",            value: latitude,             errorMessage: "Latitude is required." },
            { name: "longitude",           value: longitude,            errorMessage: "Longitude is required." },
            { name: "stationStatus",       value: stationStatus,        errorMessage: "Station Status is required." },
            { name: "showOnPublicList",    value: showOnPublicList,     errorMessage: "Show on Public Charging Station List is required." },
            { name: "operatedBy",          value: operatedBy,           errorMessage: "Operated By is required." },
            { name: "amenities",           value: amenities,            errorMessage: "Amenities is required." },
            { name: "description",         value: description,          errorMessage: "Description is required." },
            { name: "availableFor",        value: availableFor,         errorMessage: "Available For is required." },
            { name: "parkingFree",         value: parkingFree,          errorMessage: "Parking Free is required." },
        ];

        const newErrors = fields.reduce((formErrors, { name, value, errorMessage }) => {
            if (!value) {
                formErrors[name] = errorMessage;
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

        if (parkingFree?.value === 'No' && String(parkingFee).trim() === '') {
            newErrors.parkingFee = "Parking Fee per Hour is required.";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setLoading(true);
        if (validateForm()) {
            const hours = buildOperatingHoursPayload(isAlwaysOpen, timeSlots);
            const parkingIsFree = parkingFree?.value === 'Yes';
            const obj = {
                userId              : userDetails?.user_id,
                email               : userDetails?.email,
                station_id          : String(routeStationId).trim(),
                station_name        : String(stationName).trim(),
                station_type        : stationType?.value || '',
                operated_by         : String(operatedBy).trim(),
                operator_name       : String(operatedBy).trim(),
                amenities           : String(amenities).trim(),
                description         : String(description).trim(),
                available_for       : availableFor?.value || '',
                parking_free        : parkingIsFree ? 1 : 0,
                parking_fee_per_hour : parkingIsFree || parkingFee === '' ? null : Number(parkingFee),
                address             : String(address).trim(),
                state_emirate       : emirates?.value || '',
                latitude            : String(latitude).trim() || null,
                longitude           : String(longitude).trim() || null,
                admin_status        : stationStatus?.value || 'Active',
                show_on_public_list : showOnPublicList?.value === 'Yes' ? 1 : 0,
                invested_by         : investedBy?.value || '',
                invested_by_name    : String(name).trim(),
                remarks             : String(remarks).trim(),
                plusx_revenue_share : plusxRevenue === '' ? null : Number(plusxRevenue),
                customer_revenue_share : custRevenue === '' ? null : Number(custRevenue),
                agreement_document  : agreementDocs instanceof File ? '' : (agreementDocs || ''),
                cover_image         : coverImage instanceof File ? '' : (typeof coverImage === 'string' ? coverImage : (coverImage?.name || '')),
                remove_cover_image  : coverImage ? 0 : 1,
                gallery_images      : galleryFiles
                    .filter((item) => !(item instanceof File))
                    .map((item) => (typeof item === 'string' ? item : item?.name))
                    .filter(Boolean),
                deleted_gallery_ids : loadedGalleryIds.filter((id) => !galleryFiles.some((item) => (
                    !(item instanceof File) && String(item?.id || '') === String(id)
                ))),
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

            submitPartnerStationRequest({
                url: 'partner-station-edit',
                body: obj,
                agreementFile: agreementDocs,
                coverImage,
                galleryFiles,
                postJson: postRequestWithToken,
                postFile: postRequestWithTokenAndFile,
                callback: async (response) => {
                    if (response.status === 1 || response.code === 200) {
                        toast(getBackendErrorMessage(response, 'Station updated successfully!'), { type: 'success' });
                        setTimeout(() => {
                            setLoading(false);
                            navigate('/partners/stations-list');
                        }, 1000);
                    } else {
                        toast(getBackendErrorMessage(response), { type: 'error' });
                        setLoading(false);
                    }
                },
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
        setInvestedBy(findSelectOption(investedByOptions, data.invested_by));
        setName(data.invested_by_name ?? '');
        setRemarks(data.remarks ?? '');
        setPlusxRevenue(data.plusx_revenue_share != null ? String(data.plusx_revenue_share) : '');
        setCustRevenue(data.customer_revenue_share != null ? String(data.customer_revenue_share) : '');
        setAgreementDocs(data.agreement_document || '');
        setStationType(findSelectOption(stationTypeOptions, normalizeStationTypeValue(data.station_type)));
        setAddress(data.address ?? '');
        setEmirates(findSelectOption(emiratesOptions, data.state_emirate ?? data.emirates));
        setLatitude(data.latitude != null ? String(data.latitude) : '');
        setLongitude(data.longitude != null ? String(data.longitude) : '');
        setStationStatus(
            findSelectOption(
                stationStatusOptions,
                normalizeStationStatusValue(data.admin_status ?? data.administrative_status ?? data.station_status)
            )
        );
        const showPublic = data.show_on_public_list === 1
            || data.show_on_public_list === '1'
            || String(data.show_on_public_list ?? '').toLowerCase() === 'yes';
        setShowOnPublicList(showPublic ? { value: 'Yes', label: 'Yes' } : { value: 'No', label: 'No' });
        setOperatedBy(data.operated_by ?? data.operator_name ?? '');
        const amenitiesValue = data.amenities ?? data.station_amenities ?? '';
        setAmenities(Array.isArray(amenitiesValue) ? amenitiesValue.filter(Boolean).join(', ') : String(amenitiesValue ?? ''));
        setDescription(data.description ?? data.station_description ?? '');
        const availableKey = String(data.available_for ?? '').trim().toLowerCase();
        const availableValue = availableKey === 'residents only' || availableKey === 'resident only'
            ? 'Residents only'
            : availableKey === 'open for all'
                ? 'Open for all'
                : String(data.available_for ?? '').trim();
        setAvailableFor(availableValue ? findSelectOption(availableForOptions, availableValue) : null);
        const parkingRaw = data.parking_free ?? data.is_parking_free;
        const parkingIsFree = parkingRaw === true || parkingRaw === 1 || parkingRaw === '1'
            || String(parkingRaw ?? '').toLowerCase() === 'yes'
            || String(parkingRaw ?? '').toLowerCase() === 'true';
        const parkingIsPaid = parkingRaw === false || parkingRaw === 0 || parkingRaw === '0'
            || String(parkingRaw ?? '').toLowerCase() === 'no'
            || String(parkingRaw ?? '').toLowerCase() === 'false';
        if (parkingIsFree) {
            setParkingFree({ value: 'Yes', label: 'Yes' });
        } else if (parkingIsPaid) {
            setParkingFree({ value: 'No', label: 'No' });
        } else {
            setParkingFree(null);
        }
        const fee = data.parking_fee_per_hour ?? data.parking_fee ?? '';
        setParkingFee(parkingIsPaid && fee != null && fee !== '' ? String(fee) : '');
        setCoverImage(data.cover_image || data.station_image || null);
        const galleryNames = Array.isArray(data.gallery_data) ? data.gallery_data : [];
        const galleryIds = Array.isArray(data.gallery_id) ? data.gallery_id : [];
        setLoadedGalleryIds(galleryIds.map((id) => String(id)).filter(Boolean));
        setGalleryFiles(galleryNames.map((name, index) => ({
            id: galleryIds[index] != null ? String(galleryIds[index]) : null,
            name: typeof name === 'string' ? name : (name?.name || name?.image_name || ''),
        })));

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
                hydrateFormFromDetails({
                    ...response.data,
                    gallery_data: response.data.gallery_data || response.gallery_data || [],
                    gallery_id: response.data.gallery_id || response.gallery_id || [],
                    base_url: response.data.base_url || response.base_url || PARTNER_STATION_IMAGE_BASE,
                });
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

    const stationImageUrl = (file) => {
        if (file instanceof File) return URL.createObjectURL(file);
        const name = typeof file === 'string' ? file : (file?.name || '');
        return name ? `${PARTNER_STATION_IMAGE_BASE}${name}` : '';
    };

    const handleCoverChange = (event) => {
        const selectedFile = event.target.files[0];
        if (selectedFile && selectedFile.type.startsWith('image/')) {
            setCoverImage(selectedFile);
        } else {
            toast('Please upload a valid image file.', { type: 'error' });
        }
        event.target.value = '';
    };

    const handleGalleryChange = (event) => {
        const selectedFiles = Array.from(event.target.files || []);
        const validFiles = selectedFiles.filter((item) => item.type.startsWith('image/'));
        if (validFiles.length !== selectedFiles.length) {
            toast('Please upload only valid image files.', { type: 'error' });
            event.target.value = '';
            return;
        }
        setGalleryFiles((prevFiles) => [...prevFiles, ...validFiles]);
        event.target.value = '';
    };

    const handleImagesChange = (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (!files.length) return;

        const list = [...files];
        if (!coverImage) {
            setCoverImage(list.shift());
        }
        setGalleryFiles((prev) => [...prev, ...list]);
    };

    const handleSelectCover = (galleryIndex) => {
        const newCover = galleryFiles[galleryIndex];
        setGalleryFiles((prev) => {
            const copy = [...prev];
            copy[galleryIndex] = coverImage;
            return copy;
        });
        setCoverImage(newCover);
    };

    const handleRemoveCover = () => {
        if (galleryFiles.length) {
            setCoverImage(galleryFiles[0]);
            setGalleryFiles((prev) => prev.slice(1));
        } else {
            setCoverImage(null);
        }
    };

    const handleRemoveGalleryImage = (index) => {
        setGalleryFiles((prevFiles) => prevFiles.filter((_, i) => i !== index));
    };

    // const emptyDriver = () => ({ id: `${Date.now()}-${Math.random()}`, name: '', contact: '', email: '' });
    // const [drivers, setDrivers]                             = useState([emptyDriver()]);
    
    // const isValetAvailable = valetCharging?.label === 'Yes';

    // const addDriver = () => setDrivers((prev) => [...prev, emptyDriver()]);

    // const removeDriver = (id) => {
    //     setDrivers((prev) => prev.filter((d) => d.id !== id));
    //     setErrors((prev) => {
    //         const next = { ...prev };
    //         ['name', 'contact', 'email'].forEach((f) => delete next[`${f}-${id}`]);
    //         return next;
    //     });
    // };

    // const updateDriver = (id, field, value) => {
    //     setDrivers((prev) => prev.map((d) => (d.id === id ? { ...d, [field]: value } : d)));
    //     setErrors((prev) => ({ ...prev, [`${field}-${id}`]: '' }));
    // };

    // // Digits with up to 2 decimals
    // const handlePriceChange = (e) => {
    //     const value = e.target.value;
    //     if (/^\d*(\.\d{0,2})?$/.test(value)) {
    //         setVcPrice(value);
    //         setErrors((prev) => ({ ...prev, vcPrice: '' }));
    //     }
    // };

    // // Merge the result into your existing form validation
    // const validateValet = () => {
    //     const errs = {};
    //     if (!valetCharging) errs.valetCharging = 'Please select valet charging';
    //     if (!isValetAvailable) return errs;

    //     if (!(Number(vcPrice) > 0)) errs.vcPrice = 'Enter a valid price';
    //     drivers.forEach(({ id, name, contact, email }) => {
    //         if (!name.trim()) errs[`name-${id}`] = 'Driver name is required';
    //         if (!/^\+?\d{7,15}$/.test(contact)) errs[`contact-${id}`] = 'Enter a valid contact number';
    //         if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs[`email-${id}`] = 'Enter a valid email ID';
    //     });
    //     return errs;
    // };

    const isValetAvailable = valetCharging?.label === 'Yes';

    const addDriver = () => setDrivers((prev) => [...prev, emptyDriver()]);

    const removeDriver = (id) => {
        setDrivers((prev) => prev.filter((d) => d.id !== id));
        setErrors((prev) => {
            const next = { ...prev };
            ['name', 'contact', 'email'].forEach((f) => delete next[`${f}-${id}`]);
            return next;
        });
    };

    const updateDriver = (id, field, value) => {
        setDrivers((prev) => prev.map((d) => (d.id === id ? { ...d, [field]: value } : d)));
        setErrors((prev) => ({ ...prev, [`${field}-${id}`]: '' }));
    };

    // Digits with up to 2 decimals
    const handlePriceChange = (e) => {
        const value = e.target.value;
        if (/^\d*(\.\d{0,2})?$/.test(value)) {
            setVcPrice(value);
            setErrors((prev) => ({ ...prev, vcPrice: '' }));
        }
    };

    // Merge the result into your existing form validation
    const validateValet = () => {
        const errs = {};
        if (!valetCharging) errs.valetCharging = 'Please select valet charging';
        if (!isValetAvailable) return errs;

        if (!(Number(vcPrice) > 0)) errs.vcPrice = 'Enter a valid price';
        drivers.forEach(({ id, name, contact, email }) => {
            if (!name.trim()) errs[`name-${id}`] = 'Driver name is required';
            if (!/^\+?\d{7,15}$/.test(contact)) errs[`contact-${id}`] = 'Enter a valid contact number';
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs[`email-${id}`] = 'Enter a valid email ID';
        });
        return errs;
    };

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
                                <label className={styles.addShopLabel}>Show on Public Charging Station List</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={showOnPublicListOptions}
                                    value={showOnPublicList}
                                    onChange={(selectedOption) => {
                                        setShowOnPublicList(selectedOption);
                                        setErrors((prev) => ({ ...prev, showOnPublicList: '' }));
                                    }}
                                    placeholder="Select Yes or No"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.showOnPublicList && !showOnPublicList && <p className={styles.error} style={{ color: 'red' }}>{errors.showOnPublicList}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Available For</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={availableForOptions}
                                    value={availableFor}
                                    onChange={(selectedOption) => {
                                        setAvailableFor(selectedOption);
                                        setErrors((prev) => ({ ...prev, availableFor: '' }));
                                    }}
                                    placeholder="Select Available For"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.availableFor && !availableFor && <p className={styles.error} style={{ color: 'red' }}>{errors.availableFor}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="operatedBy">Operated By</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="operatedBy"
                                    placeholder="Operated By"
                                    className={styles.inputField}
                                    value={operatedBy}
                                    onChange={(e) => setOperatedBy(e.target.value)}
                                />
                                {errors.operatedBy && operatedBy === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.operatedBy}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="amenities">Amenities</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="amenities"
                                    placeholder="Enter amenities"
                                    className={styles.inputField}
                                    value={amenities}
                                    onChange={(e) => setAmenities(e.target.value)}
                                />
                                {errors.amenities && amenities === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.amenities}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Parking Free</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={parkingFreeOptions}
                                    value={parkingFree}
                                    onChange={(selectedOption) => {
                                        setParkingFree(selectedOption);
                                        if (selectedOption?.value !== 'No') {
                                            setParkingFee('');
                                        }
                                        setErrors((prev) => ({ ...prev, parkingFree: '', parkingFee: '' }));
                                    }}
                                    placeholder="Select Yes or No"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.parkingFree && !parkingFree && <p className={styles.error} style={{ color: 'red' }}>{errors.parkingFree}</p>}
                            </div>
                            {parkingFree?.value === 'No' ? (
                                <div className={styles.addShopInputContainer}>
                                    <label className={styles.addShopLabel} htmlFor="parkingFee">Parking Fee per Hour</label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        id="parkingFee"
                                        placeholder="Parking Fee per Hour"
                                        className={styles.inputField}
                                        value={parkingFee}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            if (/^\d*\.?\d{0,2}$/.test(value)) {
                                                setParkingFee(value);
                                            }
                                        }}
                                    />
                                    {errors.parkingFee && parkingFee === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.parkingFee}</p>}
                                </div>
                            ) : (
                                <div className={styles.addShopInputContainer} />
                            )}
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="description">Description</label>
                                <textarea
                                    id="description"
                                    placeholder="Enter description"
                                    className={styles.inputField}
                                    rows="4"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                />
                                {errors.description && description === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.description}</p>}
                            </div>
                        </div>
                    </div>

                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Investment Details</div>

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
                                {investedBy && (
                                    <>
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
                    </div>

                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Revenue Model</div>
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
                            {/* <div className={styles.addShopInputContainer}>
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
                            </div> */}
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Country</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={countryOptions}
                                    value={country}
                                    onChange={(selectedOption) => {
                                        setCountry(selectedOption);
                                        setErrors((prev) => ({ ...prev, country: '' }));
                                    }}
                                    placeholder="Select Country"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.country && !country && <p className={styles.error} style={{ color: 'red' }}>{errors.country}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>State</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={stateOptions}
                                    value={state}
                                    onChange={(selectedOption) => {
                                        setState(selectedOption);
                                        setErrors((prev) => ({ ...prev, state: '' }));
                                    }}
                                    placeholder="Select State"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.state && !state && <p className={styles.error} style={{ color: 'red' }}>{errors.state}</p>}
                            </div>
                            {/* <div className={styles.addShopInputContainer}>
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
                            </div> */}
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>City</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={cityOptions}
                                    value={city}
                                    onChange={(selectedOption) => {
                                        setCity(selectedOption);
                                        setErrors((prev) => ({ ...prev, city: '' }));
                                    }}
                                    placeholder="Select City"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.city && !city && <p className={styles.error} style={{ color: 'red' }}>{errors.city}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="postalCode">Postal Code</label>
                                <input
                                    className={styles.inputField}
                                    type="text"
                                    autoComplete='off'
                                    id="postalCode"
                                    placeholder="Enter Postal Code"
                                    value={postalCode}
                                    // onChange={(e) => setPostalCode(e.target.value)}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        if (/^-?\d*\.?\d{0,8}$/.test(value)) {
                                            setPostalCode(value);
                                        }
                                    }}
                                    onBlur={(e) => handleOnBlur(e.target.value)}
                                />
                                {errors.postalCode && postalCode === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.postalCode}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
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
                        </div>
                        <div className={styles.row}>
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
                            <div className={styles.addShopInputContainer}></div>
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

                    {investedBy && (
                        <div className={styles.formSectionBlock}>
                            <div className={styles.formSectionHeading}>Agreement & Additional Information</div>
                            <div className={styles.row}>
                                <div className={styles.addShopInputContainer}>
                                    <label className={styles.addShopLabel} htmlFor="remarks">Remarks</label>
                                    <textarea
                                        id="remarks"
                                        placeholder="Enter Remarks"
                                        className={styles.inputField}
                                        rows="4"
                                        value={remarks}
                                        onChange={(e) => setRemarks(e.target.value)}
                                    />
                                    {errors.remarks && remarks === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.remarks}</p>}
                                </div>
                                <div className={styles.addShopInputContainer}>
                                    <label className={styles.addShopLabel}>Agreement Document</label>
                                    {/* <div className={styles.fileUpload}> */}
                                        {/* <div className={styles.fileDropZone}> */}
                                        <div className={`${styles.fileDropZone} ${agreementDocs ? styles.fileSelected : ''}`}>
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
                                    {/* </div> */}
                                </div>
                            </div>
                            {/* <div className={styles.row}>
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
                            </div> */}
                        </div>
                    )}

                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Valet Charging</div>
                        <div className={styles.row}>
                            <div className={`${styles.addShopInputContainer} ${styles.fieldHalfWidth}`}>
                                <label className={styles.addShopLabel}>Valet Charging Available</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={valatChargingOptions}
                                    value={valetCharging}
                                    onChange={(selectedOption) => {
                                        setValetCharging(selectedOption);
                                        setErrors((prev) => ({ ...prev, valetCharging: '' }));
                                    }}
                                    placeholder="Select Valet Charging"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.valetCharging && !valetCharging && <p className={styles.error} style={{ color: 'red' }}>{errors.valetCharging}</p>}
                            </div>

                            {isValetAvailable && (
                                <div className={`${styles.addShopInputContainer} ${styles.fieldHalfWidth}`}>
                                    <label className={styles.addShopLabel} htmlFor="vcPrice">Valet Service Price</label>
                                    <div style={{ position: 'relative' }}>
                                        <input
                                            type="text"
                                            inputMode="decimal"
                                            autoComplete="off"
                                            id="vcPrice"
                                            placeholder="Valet Service Price"
                                            className={styles.inputField}
                                            // style={{ width: '100%', paddingRight: 56, boxSizing: 'border-box' }}
                                            value={vcPrice}
                                            onChange={handlePriceChange}
                                        />
                                        {/* <span style={{ position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)', opacity: 0.7, pointerEvents: 'none' }}>
                                            AED
                                        </span> */}
                                    </div>
                                    {errors.vcPrice && <p className={styles.error} style={{ color: 'red' }}>{errors.vcPrice}</p>}
                                </div>
                            )}
                        </div>

                        {isValetAvailable && (
                            <>
                                <div className={styles.sectionHeadingRow}>
                                    <div className={styles.formSectionHeading}>Valet Drivers</div>
                                    <button type="button" onClick={addDriver} className={styles.featureButton}>
                                        <img src={Add} alt="" className={styles.addImg} />
                                        <span>Add Driver</span>
                                    </button>
                                </div>

                                {drivers.map((driver, index) => (
                                    <div key={driver.id} className={styles.vehicleEntryBlock}>
                                        {index > 0 && (
                                            <div className={styles.vehicleEntryHeader}>
                                                <button
                                                    type="button"
                                                    aria-label="Remove driver"
                                                    className={styles.removeButton}
                                                    style={{ position: 'static' }}
                                                    onClick={() => removeDriver(driver.id)}
                                                >
                                                    <AiOutlineClose size={20} style={{ padding: '2px' }} />
                                                </button>
                                            </div>
                                        )}
                                        <div className={styles.row}>
                                            {[
                                                { field: 'name', label: 'Driver Name', type: 'text' },
                                                { field: 'contact', label: 'Contact Number', type: 'tel' },
                                                { field: 'email', label: 'Email ID', type: 'email' },
                                            ].map(({ field, label, type }) => {
                                                const key = `${field}-${driver.id}`;
                                                return (
                                                    <div key={field} className={styles.addShopInputContainer}>
                                                        <label className={styles.addShopLabel} htmlFor={key}>{label}</label>
                                                        <input
                                                            type={type}
                                                            autoComplete="off"
                                                            id={key}
                                                            placeholder={label}
                                                            className={styles.inputField}
                                                            value={driver[field]}
                                                            onChange={(e) => updateDriver(driver.id, field, e.target.value)}
                                                        />
                                                        {errors[key] && <p className={styles.error} style={{ color: 'red' }}>{errors[key]}</p>}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </>
                        )}
                    </div>

                    <div className={styles.fileUpload}>
                        <label className={styles.fileLabel}>Cover &amp; Station Gallery</label>
                        <input type="file" id="imagesUpload" accept=".jpeg,.jpg" multiple onChange={handleImagesChange} style={{ display: 'none' }} />

                        {!coverImage ? (
                            <div className={styles.fileDropZone}>
                                <label htmlFor="imagesUpload" className={styles.fileUploadLabel}>
                                    <img src={UploadIcon} alt="Upload Icon" className={styles.uploadIcon} />
                                    <p>Select Files to Upload <br /> or Drag & Drop, Copy & Paste Files</p>
                                </label>
                            </div>
                        ) : (
                            <div className={styles.gallerySection}>
                                <p className={styles.galleryHint}>
                                    Upload images ( jpg/jpeg/png format) and choose one as the cover.
                                </p>

                                <div className={styles.galleryGrid}>
                                    <div className={styles.card}>
                                        <div className={`${styles.slot} ${styles.coverSlot}`}>
                                            <img src={stationImageUrl(coverImage)} alt="Cover" className={styles.slotImage} />
                                            <span className={styles.coverBadge}>Cover</span>
                                            <button type="button" className={styles.removeButton} onClick={handleRemoveCover}>
                                                <AiOutlineClose size={20} style={{ padding: '2px' }} />
                                            </button>
                                        </div>
                                        <label className={styles.radioLabel}>
                                            <input type="radio" name="coverImage" checked readOnly />
                                            Use as cover
                                        </label>
                                    </div>

                                    {galleryFiles.map((image, index) => (
                                        <div className={styles.card} key={index}>
                                            <div className={`${styles.slot} ${styles.gallerySlot}`}>
                                                <img src={stationImageUrl(image)} alt={`Gallery ${index + 1}`} className={styles.slotImage} />
                                                <button type="button" className={styles.removeButton} onClick={() => handleRemoveGalleryImage(index)}>
                                                    <AiOutlineClose size={20} style={{ padding: '2px' }} />
                                                </button>
                                            </div>
                                            <label className={styles.radioLabel}>
                                                <input
                                                    type="radio"
                                                    name="coverImage"
                                                    checked={false}
                                                    onChange={() => handleSelectCover(index)}
                                                />
                                                Use as cover Image
                                            </label>
                                        </div>
                                    ))}
                                </div>

                                <label htmlFor="imagesUpload" className={styles.uploadButton}>
                                    <img src={UploadIcon} alt="" className={styles.uploadBtnIcon} />
                                    Upload image
                                </label>
                            </div>
                        )}
                    </div>

                    {/* <div className={styles.fileUpload}>
                        <label className={styles.fileLabel}>Cover Image</label>
                        <div className={styles.fileDropZone}>
                            <input
                                type="file"
                                id="coverFileUpload"
                                accept=".jpeg,.jpg"
                                onChange={handleCoverChange}
                                style={{ display: 'none' }}
                            />
                            {!coverImage ? (
                                <label htmlFor="coverFileUpload" className={styles.fileUploadLabel}>
                                    <img src={UploadIcon} alt="Upload Icon" className={styles.uploadIcon} />
                                    <p>Select File to Upload <br /> or Drag & Drop, Copy & Paste Files</p>
                                </label>
                            ) : (
                                <div className={styles.imageContainer}>
                                    <img src={stationImageUrl(coverImage)} alt="Preview" className={styles.previewImage} />
                                    <button type="button" className={styles.removeButton} onClick={() => setCoverImage(null)}>
                                        <AiOutlineClose size={20} style={{ padding: '2px' }} />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className={styles.fileUpload}>
                        <label className={styles.fileLabel}>Station Gallery</label>
                        <div className={styles.fileDropZone}>
                            <input
                                type="file"
                                id="galleryFileUpload"
                                accept=".jpeg,.jpg"
                                multiple
                                onChange={handleGalleryChange}
                                style={{ display: 'none' }}
                            />
                            <label htmlFor="galleryFileUpload" className={styles.fileUploadLabel}>
                                <img src={UploadIcon} alt="Upload Icon" className={styles.uploadIcon} />
                                <p>Select Files to Upload <br /> or Drag & Drop, Copy & Paste Files</p>
                            </label>
                        </div>
                        {galleryFiles.length > 0 && (
                            <div className={styles.galleryContainer}>
                                {galleryFiles.map((image, index) => (
                                    <div className={styles.imageContainer} key={index}>
                                        <img src={stationImageUrl(image)} alt={`Preview ${index + 1}`} className={styles.previewImage} />
                                        <button type="button" className={styles.removeButton} onClick={() => handleRemoveGalleryImage(index)}>
                                            <AiOutlineClose size={20} style={{ padding: '2px' }} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div> */}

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
