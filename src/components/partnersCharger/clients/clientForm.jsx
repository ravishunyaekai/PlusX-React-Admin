import { useEffect, useState } from 'react';
import { MultiSelect } from 'react-multi-select-component';
import { useNavigate, useParams } from 'react-router-dom';
import PhoneInput from 'react-phone-input-2';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import 'react-phone-input-2/lib/style.css';
import styles from '../stations/addPartnerStation.module.css';
import Loader from '../../SharedComponent/Loader/Loader';
import { postRequestWithToken } from '../../../api/Requests';
import { applyBackendFieldErrors, getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
import { mapStationListToOptions } from '../../../utils/partnerChargerFormHelpers';

const MIN_MOBILE_DIGITS = 9;
const EMAIL_REGEX = /\S+@\S+\.\S+/;

const StationOption = ({ checked, option, onClick, disabled }) => (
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

const parseIdList = (value) => {
    if (Array.isArray(value)) {
        return value.map((item) => (
            typeof item === 'string' || typeof item === 'number'
                ? String(item)
                : String(item?.station_id ?? item?.value ?? item?.id ?? '')
        )).filter(Boolean);
    }
    if (typeof value === 'string' && value.trim()) {
        try {
            const parsed = JSON.parse(value);
            return parseIdList(parsed);
        } catch {
            return value.split(',').map((item) => item.trim()).filter(Boolean);
        }
    }
    return [];
};

const PartnerClientForm = ({ mode = 'add' }) => {
    const isEdit = mode === 'edit';
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const { clientId } = useParams();
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [detailsLoading, setDetailsLoading] = useState(isEdit);

    const [clientName, setClientName] = useState('');
    const [managerName, setManagerName] = useState('');
    const [contactNumber, setContactNumber] = useState('');
    const [phoneCountry, setPhoneCountry] = useState({ dialCode: '971', countryCode: 'ae' });
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [stationOptions, setStationOptions] = useState([]);
    const [stations, setStations] = useState([]);

    const getLocalMobile = (phone = contactNumber, country = phoneCountry) => {
        if (!phone || !country?.dialCode) return '';
        return phone.startsWith(country.dialCode) ? phone.slice(country.dialCode.length) : phone;
    };

    const validateForm = () => {
        const newErrors = {};
        const localMobile = getLocalMobile();
        if (!String(clientName).trim()) newErrors.clientName = 'Client Name is required.';
        if (!stations.length) newErrors.stations = 'Select at least one station.';
        if (!String(managerName).trim()) newErrors.managerName = 'Manager Name is required.';
        if (!localMobile) newErrors.contactNumber = 'Mobile Number is required.';
        else if (localMobile.length < MIN_MOBILE_DIGITS) newErrors.contactNumber = 'Please enter a valid mobile number.';
        if (!String(email).trim()) newErrors.email = 'Email is required.';
        else if (!EMAIL_REGEX.test(email)) newErrors.email = 'Please enter a valid Email Address.';

        const passwordRequired = !isEdit || password || confirmPassword;
        if (passwordRequired && !password) newErrors.password = 'Password is required.';
        else if (password && password.length < 6) newErrors.password = 'Password must be at least 6 characters.';
        if (passwordRequired && !confirmPassword) newErrors.confirmPassword = 'Confirm Password is required.';
        else if (password && confirmPassword && password !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match.';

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

        const payload = {
            userId         : userDetails?.user_id,
            email          : userDetails?.email,
            client_name    : String(clientName).trim(),
            station_ids    : stations.map((item) => item.value),
            manager_name   : String(managerName).trim(),
            mobile_number  : getLocalMobile(),
            country_code   : phoneCountry?.dialCode ? `+${phoneCountry.dialCode}` : '+971',
            client_email   : String(email).trim(),
        };
        if (password) {
            payload.password = password;
            payload.confirm_password = confirmPassword;
        }
        if (isEdit) payload.client_id = String(clientId).trim();

        postRequestWithToken(isEdit ? 'partner-client-edit' : 'partner-client-add', payload, (response) => {
            const ok = response.status === 1 || response.code === 200;
            if (ok) {
                toast(getBackendErrorMessage(response, isEdit ? 'Client updated successfully!' : 'Client added successfully!'), { type: 'success' });
                setTimeout(() => {
                    setLoading(false);
                    navigate('/partners/client-list');
                }, 1000);
            } else {
                const applied = applyBackendFieldErrors(response, setErrors, {
                    email   : 'email',
                    contact : 'contactNumber',
                }, {
                    email   : 'Email already exist',
                    contact : 'Contact number already exist',
                }, [
                    { match: 'client_name', key: 'clientName', label: 'Client Name' },
                    { match: /station/i, key: 'stations' },
                    { match: 'manager_name', key: 'managerName', label: 'Manager Name' },
                    { match: /confirm password/i, key: 'confirmPassword' },
                    { match: 'confirm_password', key: 'confirmPassword', label: 'Confirm Password' },
                    { match: /password/i, key: 'password' },
                ]);
                if (!applied) toast(getBackendErrorMessage(response), { type: 'error' });
                setLoading(false);
            }
        });
    };

    const hydrateForm = (data, options) => {
        setClientName(data.client_name || data.name || '');
        setManagerName(data.manager_name || '');
        setEmail(data.client_email || data.email || '');
        const dialCode = String(data.country_code || '+971').replace(/\D/g, '') || '971';
        const rawContact = String(data.mobile_number || data.contact_number || '').replace(/\D/g, '');
        setContactNumber(rawContact ? (rawContact.startsWith(dialCode) ? rawContact : `${dialCode}${rawContact}`) : '');
        setPhoneCountry((prev) => ({ ...prev, dialCode }));
        const selectedIds = parseIdList(data.station_ids || data.stations || data.station_id);
        const selected = options.filter((option) => selectedIds.includes(String(option.value)));
        const missing = selectedIds
            .filter((id) => !selected.some((option) => String(option.value) === id))
            .map((id) => ({ value: id, label: id }));
        setStations([...selected, ...missing]);
    };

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
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!isEdit || !userDetails?.access_token) return;
        if (!clientId) {
            navigate('/partners/client-list');
            return;
        }
        setDetailsLoading(true);
        postRequestWithToken('partner-client-details', {
            userId    : userDetails?.user_id,
            email     : userDetails?.email,
            client_id : clientId,
        }, (response) => {
            const ok = response.code === 200 || Number(response.status) === 1;
            if (ok && response.data) {
                hydrateForm(response.data, stationOptions);
            } else {
                toast(getBackendErrorMessage(response, 'Failed to load client.'), { type: 'error' });
            }
            setDetailsLoading(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isEdit, clientId, stationOptions]);

    if (detailsLoading) {
        return (
            <div className={styles.addShopContainer}>
                <Loader />
            </div>
        );
    }

    return (
        <div className={styles.addShopContainer}>
            <div className={styles.addHeading}>{isEdit ? 'Edit Client' : 'Add Client'}</div>
            <div className={styles.addShopFormSection}>
                <ToastContainer />
                <form className={styles.formSection} onSubmit={handleSubmit}>
                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Client Details</div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="clientName">Client Name</label>
                                <input
                                    id="clientName"
                                    type="text"
                                    autoComplete="off"
                                    placeholder="Client Name"
                                    className={styles.inputField}
                                    value={clientName}
                                    onChange={(e) => {
                                        setClientName(e.target.value);
                                        setErrors((prev) => ({ ...prev, clientName: '' }));
                                    }}
                                />
                                {errors.clientName && <p className={styles.error} style={{ color: 'red' }}>{errors.clientName}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel}>Select Station</label>
                                <div className={styles.chargerMultiSelect}>
                                    <MultiSelect
                                        options={stationOptions}
                                        value={stations}
                                        onChange={(selected) => {
                                            setStations(selected || []);
                                            setErrors((prev) => ({ ...prev, stations: '' }));
                                        }}
                                        labelledBy="Select Station"
                                        hasSelectAll
                                        closeOnChangedValue={false}
                                        ItemRenderer={StationOption}
                                        overrideStrings={{
                                            allItemsAreSelected : 'All stations selected',
                                            selectSomeItems     : 'Select Station',
                                            selectAll           : 'Select All',
                                            search              : 'Search',
                                            noOptions           : 'No stations available',
                                        }}
                                    />
                                </div>
                                {errors.stations && <p className={styles.error} style={{ color: 'red' }}>{errors.stations}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="managerName">Manager Name</label>
                                <input
                                    id="managerName"
                                    type="text"
                                    autoComplete="off"
                                    placeholder="Manager Name"
                                    className={styles.inputField}
                                    value={managerName}
                                    onChange={(e) => {
                                        setManagerName(e.target.value);
                                        setErrors((prev) => ({ ...prev, managerName: '' }));
                                    }}
                                />
                                {errors.managerName && <p className={styles.error} style={{ color: 'red' }}>{errors.managerName}</p>}
                            </div>
                            <div className={styles.addShopInputContainer}>
                                <label className={styles.addShopLabel} htmlFor="contactNumber">Mobile</label>
                                <PhoneInput
                                    country="ae"
                                    value={contactNumber}
                                    onChange={(phone, country) => {
                                        setContactNumber(phone);
                                        setPhoneCountry(country);
                                        setErrors((prev) => ({ ...prev, contactNumber: '' }));
                                    }}
                                    enableSearch
                                    countryCodeEditable={false}
                                    containerClass={styles.phoneInputContainer}
                                    inputClass={styles.phoneInputField}
                                    buttonClass={styles.phoneInputButton}
                                    dropdownClass={styles.phoneInputDropdown}
                                    placeholder="Mobile"
                                />
                                {errors.contactNumber && <p className={styles.error} style={{ color: 'red' }}>{errors.contactNumber}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={`${styles.addShopInputContainer} ${styles.fieldHalfWidth}`}>
                                <label className={styles.addShopLabel}>Email</label>
                                <input
                                    type="email"
                                    autoComplete="off"
                                    placeholder="Email"
                                    className={styles.inputField}
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value.slice(0, 50));
                                        setErrors((prev) => ({ ...prev, email: '' }));
                                    }}
                                />
                                {errors.email && <p className={styles.error} style={{ color: 'red' }}>{errors.email}</p>}
                            </div>
                        </div>
                        <div className={styles.row}>
                            <div className={`${styles.addShopInputContainer} ${styles.fieldHalfWidth}`}>
                                <label className={styles.addShopLabel}>Password</label>
                                <div className={styles.passwordContainer}>
                                    <input
                                        className={styles.inputField}
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="new-password"
                                        placeholder={isEdit ? 'Leave blank to keep current password' : 'Password'}
                                        value={password}
                                        maxLength="20"
                                        onChange={(e) => {
                                            setPassword(e.target.value);
                                            setErrors((prev) => ({ ...prev, password: '' }));
                                        }}
                                    />
                                    <div
                                        className={styles.eyeIcon}
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        style={{ color: showPassword ? '#00ffc3' : '#fff' }}
                                    >
                                        {showPassword ? <FaEye /> : <FaEyeSlash />}
                                    </div>
                                </div>
                                {errors.password && <p className={styles.error} style={{ color: 'red' }}>{errors.password}</p>}
                            </div>
                            <div className={`${styles.addShopInputContainer} ${styles.fieldHalfWidth}`}>
                                <label className={styles.addShopLabel}>Confirm Password</label>
                                <div className={styles.passwordContainer}>
                                    <input
                                        className={styles.inputField}
                                        type={showConfirmPassword ? 'text' : 'password'}
                                        autoComplete="new-password"
                                        placeholder={isEdit ? 'Confirm new password' : 'Confirm Password'}
                                        value={confirmPassword}
                                        maxLength="20"
                                        onChange={(e) => {
                                            setConfirmPassword(e.target.value);
                                            setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                                        }}
                                    />
                                    <div
                                        className={styles.eyeIcon}
                                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                                        style={{ color: showConfirmPassword ? '#00ffc3' : '#fff' }}
                                    >
                                        {showConfirmPassword ? <FaEye /> : <FaEyeSlash />}
                                    </div>
                                </div>
                                {errors.confirmPassword && <p className={styles.error} style={{ color: 'red' }}>{errors.confirmPassword}</p>}
                            </div>
                        </div>
                    </div>

                    <div className={styles.editButton}>
                        <button type="button" className={styles.editCancelBtn} onClick={() => navigate('/partners/client-list')}>Cancel</button>
                        <button disabled={loading} type="submit" className={styles.editSubmitBtn}>
                            {loading ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2"></span>
                                    Submit...
                                </>
                            ) : (
                                isEdit ? 'Update Client' : 'Add Client'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default PartnerClientForm;
