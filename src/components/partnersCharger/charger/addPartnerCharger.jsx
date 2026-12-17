import { useState, useRef, useEffect } from "react";
import Select from "react-select";
// import { GoogleMap, useJsApiLoader, useLoadScript, Marker } from "@react-google-maps/api";
import UploadIcon from '../../../assets/images/uploadicon.svg';
import { AiOutlineClose } from 'react-icons/ai';
import styles from './addPartnerCharger.module.css';
import { MultiSelect } from "react-multi-select-component";
import { useNavigate } from 'react-router-dom';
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
    mapStationListToOptions,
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

const AddPartnerCharger = () => {
    const userDetails           = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate              = useNavigate();
    const [errors, setErrors]   = useState({});
    const [loading, setLoading] = useState(false);

    const [chargerId, setChargerId]                   = useState('');
    const [ratedPower, setRatedPower]                 = useState('');
    const [chargingType, setChargingType]             = useState(null);
    const [unitPrice, setUnitPrice]                   = useState('');
    const [overstayCharges , setOverstayCharges]      = useState('');
    const [overstayStart, setOverstayStart]           = useState('');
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
    const [stationOptions, setStationOptions]         = useState([]);

    const [iotType, setIotType]                       = useState(null);
    const [deviceId, setDeviceId]                     = useState('');
    const [iotInstDate, setIotInstDate]               = useState('');
    
    const [connectionType, setConnectionType]         = useState(null);
    const [wifiId, setWifiId]                         = useState('');
    const [wifiProvide, setWifiProvide]               = useState('');
    const [macAddress, setMacAddress]                 = useState('');

    const [installedBy, setInstalledBy]               = useState('');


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

    const handleCancel = () => {
        navigate('/partners/charger-list')
    }
    
    const validateForm = () => {
        // const mobileNo = getLocalMobile();
        const isPaid = String(chargingType?.value || '').toLowerCase() === 'paid';
        const fields = [
            { name: "chargerId",           value: chargerId,            errorMessage: "Charger ID is required." },
            { name: "ratedPower",          value: ratedPower,           errorMessage: "Rated Power is required." },
            { name: "chargingType",        value: chargingType,         errorMessage: "Charging Type is required." },
            { name: "chargingMode",        value: chargingMode,         errorMessage: "Charging Mode is required." },
            { name: "overstayStart",       value: overstayStart,        errorMessage: "Overstay Starts In is required." },
            { name: "overstayCharges",     value: overstayCharges,      errorMessage: "Overstay Charge per Min is required." },
            { name: "station",             value: station,              errorMessage: "Station is required." },
            { name: "latitude",            value: latitude,             errorMessage: "Latitude is required." },
            { name: "longitude",           value: longitude,            errorMessage: "Longitude is required." },
            { name: "manufacturer",        value: manufacturer,         errorMessage: "Manufacturer is required." },
            { name: "model",               value: model,                errorMessage: "Model is required." },
            { name: "serialNumber",        value: serialNumber,         errorMessage: "Serial Number is required." },
            { name: "chargerType",         value: chargerType,          errorMessage: "Charger Type is required." },
            { name: "connectorType",       value: connectorType,        errorMessage: "Connector Type is required." },
            { name: "noOfConnector",       value: noOfConnector,        errorMessage: "Number of Guns is required." },
            { name: "inputSupply",         value: inputSupply,          errorMessage: "Input Supply is required." },
            { name: "outputVoltage",       value: outputVoltage,        errorMessage: "Maximum Output Voltage is required." },
            { name: "installationDate",    value: installationDate,     errorMessage: "Installation Date is required." },
            { name: "adminStatus",         value: adminStatus,          errorMessage: "Charger Status is required." },
        ];
        if (isPaid) {
            fields.push({ name: "unitPrice", value: unitPrice, errorMessage: "Unit Price per kW is required." });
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

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    
    const handleSubmit = (e) => {
        e.preventDefault();
        setLoading(true);
        if (validateForm()) {
            const obj = buildPartnerChargerPayload({
                chargerId,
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
                iotType,
                deviceId,
                iotInstDate,
                connectionType,
                wifiId,
                wifiProvide,
                macAddress,
                installedBy,
            }, userDetails);

            postRequestWithToken('partner-charger-add', obj, async (response) => {
                if (response.status === 1 || response.code === 200) {
                    toast(getBackendErrorMessage(response, 'Charger added successfully!'), { type: 'success' });
                    setTimeout(() => {
                        setLoading(false);
                        navigate('/partners/charger-list');
                    }, 1000);
                } else {
                    const applied = applyBackendFieldErrors(
                        response,
                        setErrors,
                        {},
                        {},
                        [
                            { match: /charger id already exists/i, key: 'chargerId' },
                            { match: 'charger_id', key: 'chargerId', label: 'Charger ID' },
                            { match: /number of connector/i, key: 'noOfConnector' },
                            { match: 'connector_count', key: 'noOfConnector', label: 'Number of Guns' },
                            { match: /unit price/i, key: 'unitPrice' },
                            { match: 'unit_price', key: 'unitPrice', label: 'Unit Price per kW' },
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
    
    return (
        <div className={styles.addShopContainer}>
            
            <div className={styles.addHeading}>Add Charger</div>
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
                                        if (selectedOption?.value !== 'Paid') {
                                            setUnitPrice('');
                                        }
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
                            {chargingType?.value === 'Paid' ? (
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
                            ) : (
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
                            )}
                        </div>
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
                        {chargingType?.value === 'Paid' ? (
                            <>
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
                                </div>
                                <div className={styles.row}>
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
                                </div>
                                <div className={styles.row}>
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
                                </div>
                                <div className={styles.row}>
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
                                </div>
                                <div className={styles.row}>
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
                            </>
                        ) : (
                            <>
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
                            </>
                        )}
                    </div>

                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>IoT</div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>IoT Type</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={iotTypeOptions}
                                    value={iotType}
                                    onChange={(selectedOption) => {
                                        setIotType(selectedOption);
                                        setErrors((prev) => ({ ...prev, iotType: '' }));
                                    }}
                                    placeholder="Select IoT Type"
                                    isClearable={true}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={selectMenuStyles}
                                />
                                {errors.iotType && !iotType && <p className={styles.error} style={{ color: 'red' }}>{errors.iotType}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                {iotType && (
                                    <>
                                        <label className={styles.addShopLabel} htmlFor="deviceId">Device ID</label>
                                        <input
                                            type="text"
                                            autoComplete="off"
                                            id="deviceId"
                                            placeholder="Charger ID"
                                            className={styles.inputField}
                                            value={deviceId}
                                            onChange={(e) => {
                                                setDeviceId(e.target.value);
                                                setErrors((prev) => ({ ...prev, deviceId: '' }));
                                            }}
                                        />
                                        {errors.deviceId && deviceId === '' && <p className={styles.error} style={{ color: 'red' }}>{errors.deviceId}</p>}
                                    </>
                                )}
                            </div>
                        </div>

                        {iotType && (
                            <>
                                <div className={styles.row}>
                                    <div className={styles.addShopInputContainer}>
                                        <label className={styles.addShopLabel}>Installation Date</label>
                                        <input
                                            type="date"
                                            className={styles.inputField}
                                            value={iotInstDate}
                                            onChange={(e) => {
                                                setIotInstDate(e.target.value);
                                                setErrors((prev) => ({ ...prev, iotInstDate: '' }));
                                            }}
                                        />
                                        {errors.iotInstDate && <p className={styles.error}>{errors.iotInstDate}</p>}
                                    </div>
                                    <div className={styles.addShopInputContainer}>
                                        
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Connecting Details</div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Connection</label>
                                <Select
                                    className={styles.addShopSelect}
                                    options={connectionTypeOptions}
                                    value={connectionType}
                                    onChange={(selectedOption) => {
                                        setConnectionType(selectedOption);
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
                                <div className={styles.addShopInputContainer}>
                                
                                </div>
                         </div>
                        )}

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
                            "Add Charger"
                        )}
                        </button>
                    </div>

                </form>
            </div>
        </div>
    );

};

export default AddPartnerCharger;
