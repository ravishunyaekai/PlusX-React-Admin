import { useState, useRef, useEffect } from "react";
import Select from "react-select";
// import { GoogleMap, useJsApiLoader, useLoadScript, Marker } from "@react-google-maps/api";
import UploadIcon from '../../../assets/images/uploadicon.svg';
import { AiOutlineClose } from 'react-icons/ai';
import styles from './addPartnerCharger.module.css';
import { MultiSelect } from "react-multi-select-component";
import { useNavigate, useParams } from 'react-router-dom';
import Loader from '../../SharedComponent/Loader/Loader';
import { postRequestWithTokenAndFile, postRequestWithToken } from '../../../api/Requests';
import { toast, ToastContainer } from "react-toastify";
import 'react-toastify/dist/ReactToastify.css';
import ReactInputMask from "react-input-mask"
import Add from '../../../assets/images/Add.svg';
import PhoneInput from 'react-phone-input-2';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import 'react-phone-input-2/lib/style.css';
import { applyBackendFieldErrors, getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
import {
    buildPartnerChargerPayload,
    chargingModeSelectOption,
    findSelectOption,
    installationDateFromApi,
    mapStationListToOptions,
    readPartnerChargerDetails,
    stationSelectOption,
} from '../../../utils/partnerChargerFormHelpers';
import InputMask from 'react-input-mask';

const chargerTypeOptions = [
    { value: 'AC',   label: 'AC' },
    { value: 'DC',   label: 'DC' },
];

const connectorTypeOptions = [
    { value: 'Type 2',          label: 'Type 2' },
    { value: 'CCS2',            label: 'CCS2' },
    { value: 'CHAdeMO',         label: 'CHAdeMO' },
    { value: 'GB/T',            label: 'GB/T' },
    { value: 'Type 1',          label: 'Type 1' },
    { value: 'NACS',            label: 'NACS' },
];

const chargingTypeOptions = [
    { value: 'Free', label: 'Free' },
    { value: 'Paid', label: 'Paid' },
];

const chargingModeOptions = [
    { value: 'auto',   label: 'Open' },
    { value: 'manual', label: 'User-Based' },
];

const inputSupplyOption = [
    { value: 'Single Phase',    label: 'Single Phase' },
    { value: 'Three Phase',     label: 'Three Phase' },
    { value: 'Industrial',      label: 'Industrial' },
];

const initialAdministrativeStatusOption = [
    { value: 'Active',              label: 'Active' },
    { value: 'Pending Connection',  label: 'Pending Connection' },
    { value: 'Available',            label: 'Available' },
    { value: 'Charging',            label: 'Charging' },
    { value: 'Faulty',              label: 'Faulty' },
    { value: 'Inactive',            label: 'Inactive' },
];

const iotTypeOptions = [
    { value: 'Occupancy Sensor', label: 'Occupancy Sensor' },
    { value: 'Metering Sensor', label: 'Metering Sensor' },
];

const connectionTypeOptions = [
    { value: 'WiFi',     label: 'WiFi' },
    { value: 'Sim',      label: 'Sim' },
    { value: 'Ethernet', label: 'Ethernet' },
];

const simProviderOptions = [
    { value: 'e& (Etisalat)', label: 'e& (Etisalat)' },
    { value: 'du',    label: 'du' },
    { value: 'Other',     label: 'Other' },
];

const emptyConnection = {
    connectionType: null, wifiId: '', wifiProvide: '', macAddress: '',
    simProvider: null, simNumber: '', sim: '', imei: '',
};

const createSensor = () => ({
    id: Date.now() + Math.random(), iotType: null, deviceId: '', iotInstDate: '', ...emptyConnection,
});
// const MIN_MOBILE_DIGITS = 9;
// const EMAIL_REGEX = /\S+@\S+\.\S+/;

// const isValidEmailFormat = (value) => EMAIL_REGEX.test(String(value || '').trim());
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

const EditPartnerCharger = () => {
    const userDetails           = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate              = useNavigate();
    const { chargerId: routeChargerId } = useParams();
    const [errors, setErrors]   = useState({});
    const [loading, setLoading] = useState(false);
    const [detailsLoading, setDetailsLoading] = useState(true);

    const [chargerId, setChargerId]                   = useState(routeChargerId || '');
    const [ratedPower, setRatedPower]                 = useState('');
    const [chargingType, setChargingType]             = useState(null);
    const [unitPrice, setUnitPrice]                   = useState('');
    const [overstayCharges , setOverstayCharges]      = useState('');
    const [overstayStart, setOverstayStart]           = useState('');
    const [kwhLimit, setKwhLimit]                     = useState('');
    const [timeLimit, setTimeLimit]                   = useState('');
    const [chargingMode, setChargingMode]             = useState(null);
    const [latitude, setLatitude]                     = useState('');
    const [longitude, setLongitude]                   = useState('');
    const [station, setStation]                       = useState(null);
    const [manufacturer, setManufacturer]             = useState('');
    const [model, setModel]                           = useState('');
    const [serialNumber, setSerialNumber]             = useState('');
    const [chargerType, setChargerType]               = useState(null);
    const [connectorType, setConnectorType]           = useState(null);
    const [noOfConnector, setNoOfConnector]           = useState('');
    const [inputSupply, setInputSupply]               = useState(null);
    const [outputVoltage, setOutputVoltage]           = useState('');
    const [installationDate, setInstallationDate]     = useState('');
    const [adminStatus, setAdminStatus]               = useState(null);
    const [sim, setSim]                               = useState('');
    const [imei, setImei]                             = useState('');
    const [simProvider, setSimProvider]               = useState(null);
    const [simNumber, setSimNumber]                   = useState('');
    const [stationOptions, setStationOptions]         = useState([]);
    const [chargerDetailsCache, setChargerDetailsCache] = useState(null);

    const [sensors, setSensors]                       = useState(() => [createSensor()]);
    
    const [connectionType, setConnectionType]         = useState(null);
    const [wifiId, setWifiId]                         = useState('');
    const [wifiProvide, setWifiProvide]               = useState('');
    const [macAddress, setMacAddress]                 = useState('');

    const [installedBy, setInstalledBy]               = useState('');


    const addSensor = () => {
        setSensors((prev) => [...prev, createSensor()]);
    };

    const removeSensor = (id) => {
        setSensors((prev) => prev.filter((s) => s.id !== id));
    };

    const updateSensor = (id, changes) => {
        setSensors((prev) => prev.map((s) => (s.id === id ? { ...s, ...changes } : s)));
        setErrors((prev) => ({ ...prev, sensors: '' }));
    };

    const filledSensors = sensors.filter((s) => s.iotType || s.deviceId || s.iotInstDate || s.connectionType);

    const fetchStationOptions = () => {
        postRequestWithToken('all-partner-station-list', {
            userId : userDetails?.user_id,
            email  : userDetails?.email,
        }, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok) {
                setStationOptions(mapStationListToOptions(response.data));
            }
        });
    };

    const hydrateForm = (data = {}) => {
        const fields = readPartnerChargerDetails(data);
        const statusValue = String(fields.adminStatus ?? '').trim().toLowerCase() === 'connection pending'
            ? 'Pending Connection'
            : fields.adminStatus;
        setChargerId(fields.chargerId || routeChargerId || '');
        setRatedPower(fields.ratedPower !== '' && fields.ratedPower != null ? String(fields.ratedPower) : '');
        setChargingType(findSelectOption(chargingTypeOptions, fields.chargingType));
        setUnitPrice(fields.unitPrice !== '' && fields.unitPrice != null ? String(fields.unitPrice) : '');
        setChargingMode(chargingModeSelectOption(chargingModeOptions, fields.chargingMode));
        setStation(stationSelectOption(fields.stationId, fields.stationName, stationOptions));
        setLatitude(fields.latitude !== '' && fields.latitude != null ? String(fields.latitude) : '');
        setLongitude(fields.longitude !== '' && fields.longitude != null ? String(fields.longitude) : '');
        setManufacturer(fields.manufacturer);
        setModel(fields.model);
        setSerialNumber(fields.serialNumber);
        setChargerType(findSelectOption(chargerTypeOptions, fields.chargerType));
        setConnectorType(findSelectOption(connectorTypeOptions, fields.connectorType));
        setNoOfConnector(fields.noOfConnector !== '' && fields.noOfConnector != null ? String(fields.noOfConnector) : '');
        setInputSupply(findSelectOption(inputSupplyOption, fields.inputSupply));
        setOutputVoltage(fields.outputVoltage !== '' && fields.outputVoltage != null ? String(fields.outputVoltage) : '');
        setInstallationDate(installationDateFromApi(fields.installationDate));
        setAdminStatus(findSelectOption(initialAdministrativeStatusOption, statusValue));
        setSim(fields.sim);
        setImei(fields.imei);
        // overstay values apply only to Free chargers
        const savedPaid = String(fields.chargingType || '').toLowerCase() === 'paid';
        setOverstayCharges(!savedPaid && fields.overstayCharges != null ? String(fields.overstayCharges) : '');
        setOverstayStart(!savedPaid && fields.overstayStart != null ? String(fields.overstayStart) : '');
        setKwhLimit(data.per_session_kwh_limit != null ? String(data.per_session_kwh_limit) : '');
        setTimeLimit(data.per_session_time_limit != null ? String(data.per_session_time_limit) : '');
        setSimProvider(findSelectOption(simProviderOptions, data.sim_provider));
        setSimNumber(data.sim_number || '');
        if (Array.isArray(data.iot_sensors) && data.iot_sensors.length) {
            setSensors(data.iot_sensors.map((item) => ({
                ...createSensor(),
                iotType        : findSelectOption(iotTypeOptions, item.iot_type),
                deviceId       : item.device_id || '',
                iotInstDate    : item.installation_date || '',
                connectionType : findSelectOption(connectionTypeOptions, item.connection_type),
                wifiId         : item.wifi_id || '',
                wifiProvide    : item.wifi_provider || '',
                macAddress     : item.mac_address || '',
                simProvider    : findSelectOption(simProviderOptions, item.sim_provider),
                simNumber      : item.sim_number || '',
                sim            : item.sim_iccid || '',
                imei           : item.imei || '',
            })));
        } else if (fields.iotType || fields.deviceId) {
            // older records have a single sensor
            setSensors([{
                ...createSensor(),
                iotType     : findSelectOption(iotTypeOptions, fields.iotType),
                deviceId    : fields.deviceId || '',
                iotInstDate : fields.iotInstDate || '',
            }]);
        } else {
            setSensors([]);
        }
        setConnectionType(findSelectOption(connectionTypeOptions, fields.connectionType));
        setWifiId(fields.wifiId || '');
        setWifiProvide(fields.wifiProvide || '');
        setMacAddress(fields.macAddress || '');
        setInstalledBy(fields.installedBy || '');
    };

    const fetchChargerDetails = () => {
        if (!routeChargerId) {
            toast.error('Invalid charger.');
            navigate('/partners/charger-list');
            return;
        }
        setDetailsLoading(true);
        postRequestWithToken('partner-charger-details', {
            userId     : userDetails?.user_id,
            email      : userDetails?.email,
            charger_id : routeChargerId,
        }, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok && response.data) {
                setChargerDetailsCache(response.data);
                hydrateForm(response.data);
            } else {
                toast(getBackendErrorMessage(response, 'Failed to load charger.'), { type: 'error' });
            }
            setDetailsLoading(false);
        });
    };

    const stationDetailsPath = (stationId) => {
        const id = String(stationId ?? '').trim();
        if (!id) return '/partners/charger-list';
        return `/partners/stations-details/${encodeURIComponent(id)}?tab=chargers`;
    };

    const handleCancel = () => {
        navigate(stationDetailsPath(station?.value))
    }
    
    const validateForm = () => {
        // const mobileNo = getLocalMobile();
        const isPaid = String(chargingType?.value || '').toLowerCase() === 'paid';
        const isFree = String(chargingType?.value || '').toLowerCase() === 'free';
        const fields = [
            { name: "chargerId",           value: chargerId,            errorMessage: "Charger ID is required." },
            { name: "ratedPower",          value: ratedPower,           errorMessage: "Rated Power is required." },
            { name: "chargingType",        value: chargingType,         errorMessage: "Charging Type is required." },
            { name: "chargingMode",        value: chargingMode,         errorMessage: "Charging Mode is required." },
            { name: "station",             value: station,              errorMessage: "Station is required." },
            { name: "latitude",            value: latitude,             errorMessage: "Latitude is required." },
            { name: "longitude",           value: longitude,            errorMessage: "Longitude is required." },
            { name: "manufacturer",        value: manufacturer,         errorMessage: "Manufacturer is required." },
            { name: "model",               value: model,                errorMessage: "Model is required." },
            { name: "serialNumber",        value: serialNumber,         errorMessage: "Serial Number is required." },
            { name: "chargerType",         value: chargerType,          errorMessage: "Charger Type is required." },
            { name: "connectorType",       value: connectorType,        errorMessage: "Connector Type is required." },
            { name: "noOfConnector",       value: noOfConnector,        errorMessage: "Number of Connectors is required." },
            { name: "inputSupply",         value: inputSupply,          errorMessage: "Input Supply is required." },
            { name: "outputVoltage",       value: outputVoltage,        errorMessage: "Maximum Output Voltage is required." },
            { name: "installationDate",    value: installationDate,     errorMessage: "Installation Date is required." },
            { name: "adminStatus",         value: adminStatus,          errorMessage: "Charger Status is required." },
        ];
        if (isPaid) {
            fields.push({ name: "unitPrice", value: unitPrice, errorMessage: "Unit Price per kW is required." });
            fields.push({ name: "kwhLimit",  value: kwhLimit,  errorMessage: "Per Session kWh Limit is required." });
            fields.push({ name: "timeLimit", value: timeLimit, errorMessage: "Per Session Time Limit is required." });
        }
        if (isFree) {
            fields.push({ name: "overstayStart",   value: overstayStart,   errorMessage: "Overstay Starts In is required." });
            fields.push({ name: "overstayCharges", value: overstayCharges, errorMessage: "Overstay Charge per Min is required." });
        }

        const newErrors = fields.reduce((errors, { name, value, errorMessage, isEmail, isMobile, isPasswordMatch, isArray }) => {
            if (!value) {
                errors[name] = errorMessage;
            } else if (isEmail && !/\S+@\S+\.\S+/.test(value)) {
                errors[name] = errorMessage;
            } else if (isMobile && (isNaN(value) || value.length < 9)) {
                errors[name] = errorMessage;
                
            } 
            // else if (isPasswordMatch && value !== password) {
            //     errors[name] = errorMessage;
               
            // } else if (name === 'password' && value.length < 6) {
            //     errors[name] = "Password should be at least 6 characters long.";
            // }
            return errors;
        }, {});

        if (filledSensors.some((s) => !s.iotType || !s.deviceId)) {
            newErrors.sensors = "Sensor Type and Device ID are required for each sensor you fill in.";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    
    const handleSubmit = (e) => {
        e.preventDefault();
        setLoading(true);
        if (validateForm()) {
            const obj = buildPartnerChargerPayload({
                chargerId: chargerId || routeChargerId,
                ratedPower,
                chargingType,
                unitPrice,
                overstayCharges,
                overstayStart,
                chargingMode,
                station,
                latitude,
                longitude,
                manufacturer,
                model,
                serialNumber,
                chargerType,
                connectorType,
                noOfConnector,
                inputSupply,
                outputVoltage,
                installationDate,
                adminStatus,
                sim,
                imei,
                // the existing helper takes one sensor, so it gets the first one
                iotType     : filledSensors[0]?.iotType || null,
                deviceId    : filledSensors[0]?.deviceId || '',
                iotInstDate : filledSensors[0]?.iotInstDate || '',
                connectionType,
                wifiId,
                wifiProvide,
                macAddress,
                installedBy,
            }, userDetails);

            // Confirm these new key names with your backend
            obj.per_session_kwh_limit  = kwhLimit;
            obj.per_session_time_limit = timeLimit;
            obj.sim_provider           = simProvider?.value || '';
            obj.sim_number             = simNumber;
            obj.iot_sensors            = filledSensors.map((s) => ({
                iot_type          : s.iotType?.value || '',
                device_id         : s.deviceId,
                installation_date : s.iotInstDate,
                connection_type   : s.connectionType?.value || '',
                wifi_id           : s.wifiId,
                wifi_provider     : s.wifiProvide,
                mac_address       : s.macAddress,
                sim_provider      : s.simProvider?.value || '',
                sim_number        : s.simNumber,
                sim_iccid         : s.sim,
                imei              : s.imei,
            }));

            postRequestWithToken('partner-charger-edit', obj, async (response) => {
                if (response.status === 1 || response.code === 200) {
                    toast(getBackendErrorMessage(response, 'Charger updated successfully!'), { type: 'success' });
                    setTimeout(() => {
                        setLoading(false);
                        navigate(stationDetailsPath(station?.value));
                    }, 1000);
                } else {
                    const applied = applyBackendFieldErrors(
                        response,
                        setErrors,
                        {},
                        {},
                        [{ match: 'charger_id', key: 'chargerId', label: 'Charger ID' }]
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

    // const fetchDetails = () => {
    //     const obj = {
    //         userId: userDetails?.user_id,
    //         email: userDetails?.email,
    //     };
    //     postRequestWithToken('all-community-list', obj, (response) => {
    //         if (response.code === 200) {
    //             // SINGLE-SELECT COMMUNITY (old):
    //             // setCommunityOptions(response.data)
    //             // MULTI-SELECT COMMUNITY (new):
    //             // setCommunityOptions(response.data || []);
    //         } else {
    //             // SINGLE-SELECT COMMUNITY (old):
    //             // console.log('error in rider-details API', response);
    //             // MULTI-SELECT COMMUNITY (new):
    //             console.log('error in all-community-list API', response);
    //         }
    //     });
    // };

    useEffect(() => {
        if (!userDetails || !userDetails.access_token) {
            navigate('/login');
            return;
        }
        fetchStationOptions();
    }, []);

    useEffect(() => {
        if (!userDetails?.access_token) return;
        fetchChargerDetails();
    }, [routeChargerId]);

    useEffect(() => {
        if (!chargerDetailsCache) return;
        hydrateForm(chargerDetailsCache);
    }, [stationOptions, chargerDetailsCache]);

    if (detailsLoading) {
        return (
            <div className={styles.addShopContainer}>
                <Loader />
            </div>
        );
    }

    return (
        <div className={styles.addShopContainer}>
            
            <div className={styles.addHeading}>Edit Charger</div>
            <div className={styles.addShopFormSection}>
                <ToastContainer />
                <form className={styles.formSection} onSubmit={handleSubmit}>
                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>General Information</div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="chargerId">Charger ID</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="chargerId"
                                    placeholder="Charger ID"
                                    className={styles.inputField}
                                    value={chargerId}
                                    onChange={(e) => {
                                        setChargerId(e.target.value);
                                        setErrors((prev) => ({ ...prev, chargerId: '' }));
                                    }}
                                />
                                {errors.chargerId && chargerId === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.chargerId}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="ratedPower">Rated Power (kW)</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="ratedPower"
                                    placeholder="Rated Power (kW)"
                                    className={styles.inputField}
                                    value={ratedPower}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        if (/^\d*\.?\d*$/.test(value)) {
                                            setRatedPower(value);
                                        }
                                    }}
                                />
                                {errors.ratedPower && ratedPower === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.ratedPower}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Charging Type</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={chargingTypeOptions}
                                    value={chargingType}
                                    onChange={(selectedOption) => {
                                        setChargingType(selectedOption);
                                        setUnitPrice('');
                                        setKwhLimit('');
                                        setTimeLimit('');
                                        setOverstayStart('');
                                        setOverstayCharges('');
                                        setErrors((prev) => ({ ...prev, chargingType: '', unitPrice: '' }));
                                    }}
                                    placeholder="Select Charging Type"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.chargingType && !chargingType && <p className={styles.error} style={{ color: 'red' }}>{errors.chargingType}</p>}
                            </div>
                            {chargingType?.value === 'Free' && (
                                <div className={styles.addShopInputContainer}>
                                    <label className={styles.addShopLabel} htmlFor="overstayStart">Overstay Starts In</label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        id="overstayStart"
                                        placeholder="Overstay Starts In (minutes)"
                                        className={styles.inputField}
                                        value={overstayStart}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            if (/^\d*\.?\d*$/.test(value)) {
                                                setOverstayStart(value);
                                            }
                                        }}
                                    />
                                    {errors.overstayStart && overstayStart === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.overstayStart}</p>}
                                </div>
                            )}
                            {chargingType?.value === 'Paid' && (
                                <div className={styles.addShopInputContainer}>
                                    <label className={styles.addShopLabel} htmlFor="unitPrice">Unit Price per kW</label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        id="unitPrice"
                                        placeholder="Unit Price per kW"
                                        className={styles.inputField}
                                        value={unitPrice}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            if (/^\d*\.?\d*$/.test(value)) {
                                                setUnitPrice(value);
                                            }
                                        }}
                                    />
                                    {errors.unitPrice && unitPrice === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.unitPrice}</p>}
                                </div>
                            )}
                        </div>

                        {chargingType?.value === 'Free' && (
                            <div className={styles.row}>
                                <div className={styles.addShopInputContainer}>
                                    <label className={styles.addShopLabel} htmlFor="overstayCharges">Overstay Charge per Min</label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        id="overstayCharges"
                                        placeholder="Overstay Charge per Min"
                                        className={styles.inputField}
                                        value={overstayCharges}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            if (/^\d*\.?\d*$/.test(value)) {
                                                setOverstayCharges(value);
                                            }
                                        }}
                                    />
                                    {errors.overstayCharges && overstayCharges === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.overstayCharges}</p>}
                                </div>
                                <div className={styles.addShopInputContainer}></div>
                            </div>
                        )}

                        {chargingType?.value === 'Paid' && (
                            <div className={styles.row}>
                                <div className={styles.addShopInputContainer}>
                                    <label className={styles.addShopLabel} htmlFor="kwhLimit">Per Session kWh Limit</label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        id="kwhLimit"
                                        placeholder="Per Session kWh Limit"
                                        className={styles.inputField}
                                        value={kwhLimit}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            if (/^\d*\.?\d*$/.test(value)) {
                                                setKwhLimit(value);
                                            }
                                        }}
                                    />
                                    {errors.kwhLimit && kwhLimit === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.kwhLimit}</p>}
                                </div>
                                <div className={styles.addShopInputContainer}>
                                    <label className={styles.addShopLabel} htmlFor="timeLimit">Per Session Time Limit</label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                            id="timeLimit"
                                            placeholder="Per Session Time Limit"
                                            className={styles.inputField}
                                            value={timeLimit}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                if (/^\d*\.?\d*$/.test(value)) {
                                                    setTimeLimit(value);
                                                }
                                            }}
                                        />
                                        {errors.timeLimit && timeLimit === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.timeLimit}</p>}
                                </div>
                            </div>
                        )}

                        
                        
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Charging Mode</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={chargingModeOptions}
                                    value={chargingMode}
                                    onChange={(selectedOption) => {
                                        setChargingMode(selectedOption);
                                        setErrors((prev) => ({ ...prev, chargingMode: '' }));
                                    }}
                                    placeholder="Select Charging Mode"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.chargingMode && !chargingMode && <p className={styles.error} style={{ color: 'red' }}>{errors.chargingMode}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}></div>
                        </div>
                    </div>

                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Free Access User Details</div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="overstayStart">Overstay Starts In</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="overstayStart"
                                    placeholder="Overstay Starts In (minutes)"
                                    className={styles.inputField}
                                    value={overstayStart}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        if (/^\d*\.?\d*$/.test(value)) {
                                            setOverstayStart(value);
                                        }
                                    }}
                                />
                                {errors.overstayStart && overstayStart === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.overstayStart}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="overstayCharges">Overstay Charge per Min</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="overstayCharges"
                                    placeholder="Overstay Charge per Min"
                                    className={styles.inputField}
                                    value={overstayCharges}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        if (/^\d*\.?\d*$/.test(value)) {
                                            setOverstayCharges(value);
                                        }
                                    }}
                                />
                                {errors.overstayCharges && overstayCharges === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.overstayCharges}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="overstayStart">Per Session kWh Limit</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="overstayStart"
                                    placeholder="Per Session kWh Limit"
                                    className={styles.inputField}
                                    value={overstayStart}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        if (/^\d*\.?\d*$/.test(value)) {
                                            setOverstayStart(value);
                                        }
                                    }}
                                />
                                {errors.overstayStart && overstayStart === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.overstayStart}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="overstayCharges">Per Session Time Limit</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="overstayCharges"
                                    placeholder="Per Session Time Limit"
                                    className={styles.inputField}
                                    value={overstayCharges}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        if (/^\d*\.?\d*$/.test(value)) {
                                            setOverstayCharges(value);
                                        }
                                    }}
                                />
                                {errors.overstayCharges && overstayCharges === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.overstayCharges}</p>}
                            </div>
                        </div>
                    </div>

                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Charger Details</div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Station</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={stationOptions}
                                    value={station}
                                    onChange={(selectedOption) => {
                                        setStation(selectedOption);
                                        setErrors((prev) => ({ ...prev, station: '' }));
                                    }}
                                    placeholder="Select Station"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.station && !station && <p className={styles.error} style={{ color: 'red' }}>{errors.station}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="manufacturer">Manufacturer</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="manufacturer"
                                    placeholder="Manufacturer"
                                    className={styles.inputField}
                                    value={manufacturer}
                                    onChange={(e) => setManufacturer(e.target.value)}
                                />
                                {errors.manufacturer && manufacturer === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.manufacturer}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="model">Model</label>
                                <input
                                    className={styles.inputField}
                                    type="text"
                                    autoComplete='off'
                                    placeholder="Model"
                                    value={model}
                                    onChange={(e) => setModel(e.target.value)}
                                />
                                {errors.model && model === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.model}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="serialNumber">Serial Number</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="serialNumber"
                                    placeholder="Serial Number"
                                    className={styles.inputField}
                                    value={serialNumber}
                                    onChange={(e) => setSerialNumber(e.target.value)}
                                />
                                {errors.serialNumber && serialNumber === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.serialNumber}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Charger Type</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={chargerTypeOptions}
                                    value={chargerType}
                                    onChange={(selectedOption) => {
                                        setChargerType(selectedOption);
                                        setErrors((prev) => ({ ...prev, chargerType: '' }));
                                    }}
                                    placeholder="Select Charger Type"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.chargerType && !chargerType && <p className={styles.error} style={{ color: 'red' }}>{errors.chargerType}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Connector Type</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={connectorTypeOptions}
                                    value={connectorType}
                                    onChange={(selectedOption) => {
                                        setConnectorType(selectedOption);
                                        setErrors((prev) => ({ ...prev, connectorType: '' }));
                                    }}
                                    placeholder="Select Connector Type"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.connectorType && !connectorType && <p className={styles.error} style={{ color: 'red' }}>{errors.connectorType}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="noOfConnectors">Number of Guns</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="noOfConnector"
                                    placeholder="Number of Guns"
                                    className={styles.inputField}
                                    value={noOfConnector}
                                    onChange={(e) => {
                                    const value = e.target.value;
                                        if (/^\d*\.?\d*$/.test(value)) {
                                            setNoOfConnector(value);
                                        }
                                    }}
                                />
                                {errors.noOfConnector && noOfConnector === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.noOfConnector}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Input Supply</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={inputSupplyOption}
                                    value={inputSupply}
                                    onChange={(selectedOption) => {
                                        setInputSupply(selectedOption);
                                        setErrors((prev) => ({ ...prev, inputSupply: '' }));
                                    }}
                                    placeholder="Select Input Supply"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.inputSupply && !inputSupply && <p className={styles.error} style={{ color: 'red' }}>{errors.inputSupply}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="outputVoltage">Maximum Output Voltage (V)</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="outputVoltage"
                                    placeholder="Maximum Output Voltage (V)"
                                    className={styles.inputField}
                                    value={outputVoltage}
                                    onChange={(e) => {
                                    const value = e.target.value;
                                        if (/^\d*\.?\d*$/.test(value)) {
                                            setOutputVoltage(value);
                                        }
                                    }}
                                />
                                {errors.outputVoltage && outputVoltage === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.outputVoltage}</p>}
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
                            <div className={`${styles.addShopInputContainer} ${styles.fieldHalfWidth}`}>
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
                        <div className={styles.formSectionHeading}>Charger Connectivity</div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Connection</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={connectionTypeOptions}
                                    value={connectionType}
                                    onChange={(selectedOption) => {
                                        setConnectionType(selectedOption);
                                        setWifiId('');
                                        setWifiProvide('');
                                        setMacAddress('');
                                        setSimProvider(null);
                                        setSimNumber('');
                                        setSim('');
                                        setImei('');
                                        setErrors((prev) => ({ ...prev, connectionType: '' }));
                                    }}
                                    placeholder="Select Connection Type"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.connectionType && !connectionType && <p className={styles.error} style={{ color: 'red' }}>{errors.connectionType}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                {connectionType?.value === 'WiFi' ? (
                                    <>
                                        <label className={styles.addShopLabel} htmlFor="wifiId">WiFi ID</label>
                                        <input
                                            type="text"
                                            autoComplete="off"
                                            id="wifiId"
                                            placeholder="Charger ID"
                                            className={styles.inputField}
                                            value={wifiId}
                                            onChange={(e) => {
                                                setWifiId(e.target.value);
                                                setErrors((prev) => ({ ...prev, wifiId: '' }));
                                            }}
                                        />
                                        {errors.wifiId && wifiId === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.wifiId}</p>}
                                    </>
                                ) : (<></>)}
                                {connectionType?.value === 'Sim' ? (
                                    <>
                                        <label className={styles.addShopLabel}>SIM Provider</label>
                                        <Select
                                            className={styles.addShopSelect}
                                            options={simProviderOptions}
                                            value={simProvider}
                                            onChange={(selectedOption) => setSimProvider(selectedOption)}
                                            placeholder="Select SIM Provider"
                                            isClearable={true}
                                            menuPortalTarget={document.body}
                                            menuPosition="fixed"
                                            styles={selectMenuStyles}
                                        />
                                    </>
                                ) : (<></>)}
                                {connectionType?.value === 'Ethernet' ? (
                                    <>
                                        <label className={styles.addShopLabel} htmlFor="macAddress">MAC Address</label>
                                        <input
                                            type="text"
                                            autoComplete="off"
                                            id="macAddress"
                                            placeholder="MAC Address"
                                            className={styles.inputField}
                                            value={macAddress}
                                            onChange={(e) => setMacAddress(e.target.value)}
                                        />
                                        {errors.macAddress && macAddress === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.macAddress}</p>}
                                    </>
                                ) : (<></>)}
                            </div>
                        </div>
                                
                        {connectionType?.value === 'WiFi' && (
                            <div className={styles.row}>
                                <div className={styles.addShopInputContainer}>
                                    <label className={styles.addShopLabel} htmlFor="wifiProvide">WiFi Provider</label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        id="wifiProvide"
                                        placeholder="Wifi Provider"
                                        className={styles.inputField}
                                        value={wifiProvide}
                                        onChange={(e) => setWifiProvide(e.target.value)}
                                    />
                                    {errors.wifiProvide && wifiProvide === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.wifiProvide}</p>}
                                </div>
                                <div className={styles.addShopInputContainer}>
                                    <label className={styles.addShopLabel} htmlFor="macAddress">MAC Address</label>
                                    <input
                                        type="text"
                                        autoComplete="off"
                                        id="macAddress"
                                        placeholder="MAC Address"
                                        className={styles.inputField}
                                        value={macAddress}
                                        onChange={(e) => setMacAddress(e.target.value)}
                                    />
                                    {errors.macAddress && macAddress === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.macAddress}</p>}
                                </div>
                            </div>
                        )}

                        {connectionType?.value === 'Sim' && (
                            <>
                                <div className={styles.row}>
                                    <div className={styles.addShopInputContainer}>
                                        <label className={styles.addShopLabel} htmlFor="simNumber">SIM Number</label>
                                        <input
                                            type="text"
                                            autoComplete="off"
                                            id="simNumber"
                                            placeholder="SIM Number"
                                            className={styles.inputField}
                                            value={simNumber}
                                            onChange={(e) => setSimNumber(e.target.value)}
                                        />
                                        {errors.simNumber && simNumber === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.simNumber}</p>}
                                    </div>
                                    <div className={styles.addShopInputContainer}>
                                        <label className={styles.addShopLabel} htmlFor="sim">SIM ICCID</label>
                                        <input
                                            type="text"
                                            autoComplete="off"
                                            id="sim"
                                            placeholder="SIM ICCID"
                                            className={styles.inputField}
                                            value={sim}
                                            onChange={(e) => setSim(e.target.value)}
                                        />
                                        {errors.sim && sim === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.sim}</p>}
                                    </div>
                                </div>
                                <div className={styles.row}>
                                    <div className={styles.addShopInputContainer}>
                                        <label className={styles.addShopLabel} htmlFor="imei">IMEI</label>
                                        <input
                                            type="text"
                                            autoComplete="off"
                                            id="imei"
                                            placeholder="IMEI"
                                            className={styles.inputField}
                                            value={imei}
                                            onChange={(e) => setImei(e.target.value)}
                                        />
                                        {errors.imei && imei === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.imei}</p>}
                                    </div>
                                    <div className={styles.addShopInputContainer}></div>
                                </div>
                            </>
                        )}
                    </div>

                    <div className={styles.formSectionBlock}>
                        {/* <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div className={styles.formSectionHeading}>IoT</div>
                            <button type="button" className={styles.editSubmitBtn} onClick={addSensor}>
                                <img src={Add} alt="" /> Add Sensor
                            </button>
                        </div> */}
                        <div className={styles.sectionHeadingRow}>
                            <div className={styles.formSectionHeading}>IoT</div>
                            <button type="button" onClick={addSensor} className={styles.featureButton}>
                                <img src={Add} alt="" className={styles.addImg} />
                                <span>Add Sensor</span>
                            </button>
                        </div>
                        {errors.sensors && <p className={styles.error} style={{ color: 'red' }}>{errors.sensors}</p>}

                        {sensors.map((sensor, index) => (
                            <div key={sensor.id} className={styles.formSectionBlock}>
                                <div className={styles.vehicleEntryHeader}>
                                    <button
                                        type="button"
                                        aria-label="Remove driver"
                                        className={styles.removeButton}
                                        style={{ position: 'static' }}
                                        onClick={() => removeSensor(sensor.id)}
                                    >
                                        <AiOutlineClose size={20} style={{ padding: '2px' }} />
                                    </button>
                                </div>
                                    <div className={styles.row}>
                                        <div className={styles.addShopInputContainer}>
                                            <label className={styles.addShopLabel}>Sensor Type</label>
                                            <Select
                                                className={styles.addShopSelect}
                                                options={iotTypeOptions}
                                                value={sensor.iotType}
                                                onChange={(selectedOption) => updateSensor(sensor.id, { iotType: selectedOption })}
                                                placeholder="Select Sensor Type"
                                                isClearable={true}
                                                menuPortalTarget={document.body}
                                                menuPosition="fixed"
                                                styles={selectMenuStyles}
                                            />
                                        </div>
                                        <div className={styles.addShopInputContainer}>
                                            <label className={styles.addShopLabel}>Device ID</label>
                                            <input
                                                type="text"
                                                autoComplete="off"
                                                placeholder="Device ID"
                                                className={styles.inputField}
                                                value={sensor.deviceId}
                                                onChange={(e) => updateSensor(sensor.id, { deviceId: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div className={styles.row}>
                                        <div className={styles.addShopInputContainer}>
                                            <label className={styles.addShopLabel}>Installation Date</label>
                                            <input
                                                type="date"
                                                className={styles.inputField}
                                                value={sensor.iotInstDate}
                                                onChange={(e) => updateSensor(sensor.id, { iotInstDate: e.target.value })}
                                            />
                                        </div>
                                        <div className={styles.addShopInputContainer}>
                                            <label className={styles.addShopLabel}>Connection</label>
                                            <Select
                                                className={styles.addShopSelect}
                                                options={connectionTypeOptions}
                                                value={sensor.connectionType}
                                                onChange={(selectedOption) => updateSensor(sensor.id, { ...emptyConnection, connectionType: selectedOption })}
                                                placeholder="Select Connection Type"
                                                isClearable={true}
                                                menuPortalTarget={document.body}
                                                menuPosition="fixed"
                                                styles={selectMenuStyles}
                                            />
                                        </div>
                                    </div>
                                    {sensor.connectionType?.value === 'WiFi' && (
                                        <>
                                    <div className={styles.row}>
                                        <div className={styles.addShopInputContainer}>
                                            <label className={styles.addShopLabel}>WiFi ID</label>
                                            <input
                                                type="text"
                                                autoComplete="off"
                                                placeholder="WiFi ID"
                                                className={styles.inputField}
                                                value={sensor.wifiId}
                                                onChange={(e) => updateSensor(sensor.id, { wifiId: e.target.value })}
                                            />
                                        </div>
                                        <div className={styles.addShopInputContainer}>
                                            <label className={styles.addShopLabel}>WiFi Provider</label>
                                            <input
                                                type="text"
                                                autoComplete="off"
                                                placeholder="WiFi Provider"
                                                className={styles.inputField}
                                                value={sensor.wifiProvide}
                                                onChange={(e) => updateSensor(sensor.id, { wifiProvide: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div className={styles.row}>
                                        <div className={styles.addShopInputContainer}>
                                            <label className={styles.addShopLabel}>MAC Address</label>
                                            <input
                                                type="text"
                                                autoComplete="off"
                                                placeholder="MAC Address"
                                                className={styles.inputField}
                                                value={sensor.macAddress}
                                                onChange={(e) => updateSensor(sensor.id, { macAddress: e.target.value })}
                                            />
                                        </div>
                                        <div className={styles.addShopInputContainer}></div>
                                    </div>
                                        </>
                                    )}
                                    {sensor.connectionType?.value === 'Sim' && (
                                        <>
                                    <div className={styles.row}>
                                        <div className={styles.addShopInputContainer}>
                                            <label className={styles.addShopLabel}>SIM Provider</label>
                                            <Select
                                                className={styles.addShopSelect}
                                                options={simProviderOptions}
                                                value={sensor.simProvider}
                                                onChange={(selectedOption) => updateSensor(sensor.id, { simProvider: selectedOption })}
                                                placeholder="Select SIM Provider"
                                                isClearable={true}
                                                menuPortalTarget={document.body}
                                                menuPosition="fixed"
                                                styles={selectMenuStyles}
                                            />
                                        </div>
                                        <div className={styles.addShopInputContainer}>
                                            <label className={styles.addShopLabel}>SIM Number</label>
                                            <input
                                                type="text"
                                                autoComplete="off"
                                                placeholder="SIM Number"
                                                className={styles.inputField}
                                                value={sensor.simNumber}
                                                onChange={(e) => updateSensor(sensor.id, { simNumber: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div className={styles.row}>
                                        <div className={styles.addShopInputContainer}>
                                            <label className={styles.addShopLabel}>SIM ICCID</label>
                                            <input
                                                type="text"
                                                autoComplete="off"
                                                placeholder="SIM ICCID"
                                                className={styles.inputField}
                                                value={sensor.sim}
                                                onChange={(e) => updateSensor(sensor.id, { sim: e.target.value })}
                                            />
                                        </div>
                                        <div className={styles.addShopInputContainer}>
                                            <label className={styles.addShopLabel}>IMEI</label>
                                            <input
                                                type="text"
                                                autoComplete="off"
                                                placeholder="IMEI"
                                                className={styles.inputField}
                                                value={sensor.imei}
                                                onChange={(e) => updateSensor(sensor.id, { imei: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                        </>
                                    )}
                                    {sensor.connectionType?.value === 'Ethernet' && (
                                        <>
                                    <div className={styles.row}>
                                        <div className={styles.addShopInputContainer}>
                                            <label className={styles.addShopLabel}>MAC Address</label>
                                            <input
                                                type="text"
                                                autoComplete="off"
                                                placeholder="MAC Address"
                                                className={styles.inputField}
                                                value={sensor.macAddress}
                                                onChange={(e) => updateSensor(sensor.id, { macAddress: e.target.value })}
                                            />
                                        </div>
                                        <div className={styles.addShopInputContainer}></div>
                                    </div>
                                        </>
                                    )}
                            </div>
                        ))}
                    </div>

                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Installation Details</div>
                        <div className={styles.row}>
                            <div className={styles.inputGroup}>
                                <label className={styles.label}>Installation Date</label>
                                <InputMask
                                    mask="99-99-9999"
                                    value={installationDate}
                                    onChange={(e) => {
                                        setInstallationDate(e.target.value);
                                        if (errors.installationDate && e.target.value.length === 10) {
                                            setErrors((prevErrors) => ({ ...prevErrors, installationDate: "" }));
                                        }
                                    }}
                                    onBlur={() => {
                                        if (installationDate.length === 10) {
                                            const [day, month, year] = installationDate.split('-');
                                            const isValidDate =
                                            !isNaN(Date.parse(`${year}-${month}-${day}`)) &&
                                            day <= 31 && month <= 12; 
                                            if (!isValidDate) {
                                                setErrors((prevErrors) => ({
                                                    ...prevErrors,
                                                    installationDate: "Invalid date in DD-MM-YYYY format",
                                                }));
                                            }
                                        }
                                    }}
                                    placeholder="DD-MM-YYYY"
                                    className={styles.inputCharger}
                                />
                                {errors.installationDate && installationDate ==='' && <p className="error">{errors.installationDate}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="installedBy">Installed By</label>
                                <input
                                    type="text"
                                    autoComplete="off"
                                    id="installedBy"
                                    placeholder="Installed By"
                                    className={styles.inputField}
                                    value={installedBy}
                                    onChange={(e) => setInstalledBy(e.target.value)}
                                />
                                {errors.installedBy && installedBy === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.installedBy}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Charger Status</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={initialAdministrativeStatusOption}
                                    value={adminStatus}
                                    onChange={(selectedOption) => {
                                        setAdminStatus(selectedOption);
                                        setErrors((prev) => ({ ...prev, adminStatus: '' }));
                                    }}
                                    placeholder="Select Charger Status"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.adminStatus && !adminStatus && <p className={styles.error} style={{ color: 'red' }}>{errors.adminStatus}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}></div>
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
                            "Edit Charger"
                        )}
                        </button>
                    </div>

                </form>
            </div>
        </div>
    );

};

export default EditPartnerCharger;
