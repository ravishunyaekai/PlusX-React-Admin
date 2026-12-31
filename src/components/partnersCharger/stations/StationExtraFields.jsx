import { useState } from 'react';
import styles from './addPartnerStation.module.css';
import {
    AddEntryButton, EntryBlock, FieldGrid, SelectField, TextField, YES_NO_OPTIONS, toOptions,
} from '../shared/PartnerFormFields';
import { findSelectOption } from '../../../utils/partnerChargerFormHelpers';
import {
    PARTNER_STATION_LOCATIONS, getCityNames, getStateNames, inferCountry, isPostalCodeRequired,
} from '../../../utils/partnerStationLocations';

const countryOptions = toOptions(Object.keys(PARTNER_STATION_LOCATIONS));

let driverSeq = 0;
const emptyDriver = () => ({ key: `new-${++driverSeq}`, id: null, name: '', contact: '', email: '', inactive: false });

const emptyLocation = { country: null, state: null, city: null, postalCode: '' };
const emptyValet = () => ({ available: null, price: '', drivers: [emptyDriver()] });

const isValidContact = (value) => {
    const contact = String(value ?? '').trim();
    return /^\+?[\d\s\-()]+$/.test(contact) && contact.length <= 30 && /^\d{7,15}$/.test(contact.replace(/\D/g, ''));
};

const isYes = (value) => ['yes', '1', 'true'].includes(String(value ?? '').trim().toLowerCase());

/** State, validation and payload for the location and valet fields shared by add/edit station. */
export const useStationExtraFields = (setErrors) => {
    const [location, setLocation] = useState(emptyLocation);
    const [valet, setValet] = useState(emptyValet);

    const clearErrors = (...keys) => setErrors((prev) => ({
        ...prev, ...Object.fromEntries(keys.map((key) => [key, ''])),
    }));

    const updateLocation = (changes) => {
        setLocation((prev) => ({ ...prev, ...changes }));
        clearErrors(...Object.keys(changes));
    };

    const updateValet = (changes) => {
        setValet((prev) => ({ ...prev, ...(typeof changes === 'function' ? changes(prev) : changes) }));
    };

    const hydrate = (data = {}) => {
        const state = data.state_emirate ?? data.emirates ?? '';
        const country = data.country || inferCountry(state);
        const countryOption = findSelectOption(countryOptions, country);
        const stateOption = findSelectOption(toOptions(getStateNames(countryOption?.value)), state);
        setLocation({
            country: countryOption,
            state: stateOption,
            city: findSelectOption(toOptions(getCityNames(countryOption?.value, stateOption?.value)), data.city),
            postalCode: data.postal_code ?? '',
        });

        const available = isYes(data.valet_charging_available);
        const drivers = (Array.isArray(data.valet_drivers) ? data.valet_drivers : []).map((driver) => ({
            key: `saved-${driver.id}`,
            id: driver.id,
            name: driver.driver_name ?? '',
            contact: driver.contact_number ?? '',
            email: driver.email ?? '',
            inactive: Number(driver.is_active) === 0,
        }));
        setValet({
            available: findSelectOption(YES_NO_OPTIONS, available ? 'Yes' : 'No'),
            price: available && data.valet_service_price != null ? String(data.valet_service_price) : '',
            drivers: drivers.length ? drivers : [emptyDriver()],
        });
    };

    const validate = () => {
        const errors = {};
        if (!location.country) errors.country = 'Country is required.';
        if (!location.state) errors.state = 'State / Emirate is required.';
        if (!location.city) errors.city = 'City is required.';
        const postal = location.postalCode.trim();
        if (!postal) {
            if (isPostalCodeRequired(location.country?.value)) errors.postalCode = 'Postal Code is required.';
        } else if (!/^[A-Za-z0-9][A-Za-z0-9\s-]{1,19}$/.test(postal)) {
            errors.postalCode = 'Postal Code is invalid.';
        }

        if (!valet.available) errors.valetCharging = 'Valet Charging Available is required.';
        if (valet.available?.value === 'Yes') {
            if (valet.price === '') errors.vcPrice = 'Valet Service Price is required.';
            else if (!(Number(valet.price) > 0)) errors.vcPrice = 'Enter a valid price.';
            valet.drivers.forEach(({ key, name, contact, email }) => {
                if (!name.trim()) errors[`name-${key}`] = 'Driver Name is required.';
                if (!isValidContact(contact)) errors[`contact-${key}`] = 'Enter a valid contact number.';
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors[`email-${key}`] = 'Enter a valid email ID.';
            });
        }
        return errors;
    };

    const buildPayload = () => {
        const available = valet.available?.value === 'Yes';
        return {
            country: location.country?.value || '',
            state_emirate: location.state?.value || '',
            city: location.city?.value || '',
            // Empty string so clearing the field survives multipart uploads.
            postal_code: location.postalCode.trim(),
            valet_charging_available: available ? 1 : 0,
            ...(available ? {
                valet_service_price: Number(valet.price),
                valet_drivers: valet.drivers.map((driver) => ({
                    ...(driver.id ? { id: driver.id } : {}),
                    driver_name: driver.name.trim(),
                    contact_number: driver.contact.trim(),
                    email: driver.email.trim(),
                })),
            } : {}),
        };
    };

    return { location, valet, updateLocation, updateValet, clearErrors, hydrate, validate, buildPayload };
};

export const StationLocationFields = ({ extra, errors }) => {
    const { location, updateLocation } = extra;
    const country = location.country?.value;
    const state = location.state?.value;

    return (
        <FieldGrid>
            <SelectField
                id="country"
                label="Country"
                options={countryOptions}
                value={location.country}
                error={errors.country}
                onChange={(option) => updateLocation({ country: option, state: null, city: null })}
            />
            <SelectField
                id="state"
                label="State / Emirate"
                placeholder="Select State"
                options={toOptions(getStateNames(country))}
                value={location.state}
                error={errors.state}
                disabled={!country}
                hint={!country ? 'Pick a country first' : ''}
                creatable={country !== 'United Arab Emirates'}
                onChange={(option) => updateLocation({ state: option, city: null })}
            />
            <SelectField
                id="city"
                label="City"
                options={toOptions(getCityNames(country, state))}
                value={location.city}
                error={errors.city}
                disabled={!state}
                hint={!state ? 'Pick a state first' : ''}
                creatable
                onChange={(option) => updateLocation({ city: option })}
            />
            <TextField
                id="postalCode"
                label="Postal Code"
                placeholder={country && !isPostalCodeRequired(country) ? 'Postal Code (optional)' : 'Postal Code'}
                maxLength={20}
                value={location.postalCode}
                error={errors.postalCode}
                onChange={(value) => {
                    if (/^[A-Za-z0-9\s-]*$/.test(value)) updateLocation({ postalCode: value });
                }}
            />
        </FieldGrid>
    );
};

const DRIVER_FIELDS = [
    { field: 'name', label: 'Driver Name', type: 'text', maxLength: 150 },
    { field: 'contact', label: 'Contact Number', type: 'tel', maxLength: 30 },
    { field: 'email', label: 'Email ID', type: 'text', inputMode: 'email', maxLength: 150 },
];

export const StationValetSection = ({ extra, errors }) => {
    const { valet, updateValet, clearErrors } = extra;
    const available = valet.available?.value === 'Yes';

    return (
        <div className={styles.formSectionBlock}>
            <div className={styles.formSectionHeading}>Valet Charging</div>
            <FieldGrid>
                <SelectField
                    id="valetCharging"
                    label="Valet Charging Available"
                    placeholder="Select Yes or No"
                    options={YES_NO_OPTIONS}
                    value={valet.available}
                    error={errors.valetCharging}
                    onChange={(option) => {
                        updateValet({ available: option });
                        clearErrors('valetCharging', 'vcPrice');
                    }}
                />
                {available && (
                    <TextField
                        id="vcPrice"
                        label="Valet Service Price"
                        placeholder="Service Price"
                        unit="AED"
                        decimal
                        decimals={2}
                        maxLength={11}
                        value={valet.price}
                        error={errors.vcPrice}
                        onChange={(price) => {
                            updateValet({ price });
                            clearErrors('vcPrice');
                        }}
                    />
                )}
            </FieldGrid>

            {available && (
                <>
                    <div className={styles.sectionHeadingRow}>
                        <div className={styles.formSectionHeading}>Valet Drivers</div>
                        <AddEntryButton
                            label="Add Driver"
                            onClick={() => {
                                const driver = emptyDriver();
                                updateValet((prev) => ({ drivers: [...prev.drivers, driver] }));
                            }}
                        />
                    </div>
                    {valet.drivers.map((driver, index) => (
                        <EntryBlock
                            key={driver.key}
                            title={`Driver ${index + 1}`}
                            tag={driver.inactive ? 'Inactive' : ''}
                            removeLabel="Remove driver"
                            onRemove={index > 0
                                ? () => updateValet((prev) => ({ drivers: prev.drivers.filter((d) => d.key !== driver.key) }))
                                : undefined}
                        >
                            <FieldGrid three>
                                {DRIVER_FIELDS.map(({ field, ...props }) => (
                                    <TextField
                                        key={field}
                                        id={`${field}-${driver.key}`}
                                        {...props}
                                        value={driver[field]}
                                        error={errors[`${field}-${driver.key}`]}
                                        onChange={(value) => {
                                            updateValet((prev) => ({
                                                drivers: prev.drivers.map((d) => (d.key === driver.key ? { ...d, [field]: value } : d)),
                                            }));
                                            clearErrors(`${field}-${driver.key}`);
                                        }}
                                    />
                                ))}
                            </FieldGrid>
                        </EntryBlock>
                    ))}
                </>
            )}
        </div>
    );
};
