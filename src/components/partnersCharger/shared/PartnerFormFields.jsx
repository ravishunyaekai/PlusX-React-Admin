import Select from 'react-select';
import CreatableSelect from 'react-select/creatable';
import { AiOutlineClose } from 'react-icons/ai';
import styles from '../charger/addPartnerCharger.module.css';
import local from './partnerForm.module.css';
import Add from '../../../assets/images/Add.svg';

export const formStyles = styles;
export const localStyles = local;

export const toOptions = (values = []) => values.map((value) => ({ value, label: value }));
export const YES_NO_OPTIONS = toOptions(['Yes', 'No']);

export const selectMenuStyles = {
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
    menu: (base) => ({ ...base, backgroundColor: '#242424', border: '1px solid #3a3a3a', zIndex: 9999 }),
    menuList: (base) => ({ ...base, backgroundColor: '#242424', padding: 0 }),
    option: (base, state) => ({
        ...base,
        backgroundColor: state.isSelected ? '#00ffc3' : state.isFocused ? '#333333' : '#242424',
        color: state.isSelected ? '#000000' : '#ffffff',
        cursor: 'pointer',
    }),
};

export const isDecimalInput = (value, decimals) => (
    decimals == null ? /^\d*\.?\d*$/.test(value) : new RegExp(`^\\d*(\\.\\d{0,${decimals}})?$`).test(value)
);

/** "10.000" → "10" for inputs and display */
export const trimNumber = (value) => {
    if (value == null || value === '') return '';
    const num = Number(value);
    return Number.isFinite(num) ? String(num) : String(value);
};

const Field = ({ id, label, error, hint, fullWidth, children }) => (
    <div className={`${styles.addShopInputContainer} ${fullWidth ? local.fullWidth : ''}`}>
        <label className={styles.addShopLabel} htmlFor={id}>{label}</label>
        {children}
        {hint && <p className={local.hint}>{hint}</p>}
        {error && <p className={styles.error}>{error}</p>}
    </div>
);

export const FieldGrid = ({ three, children }) => (
    <div className={`${local.grid} ${three ? local.gridThree : ''}`}>{children}</div>
);

export const TextField = ({
    id, label, value, onChange, error, hint, unit, type = 'text', placeholder, decimal, decimals, ...rest
}) => {
    const input = (
        <input
            id={id}
            type={type}
            autoComplete="off"
            inputMode={decimal ? 'decimal' : undefined}
            placeholder={placeholder ?? label}
            className={`${styles.inputField} ${type === 'date' ? local.dateInput : ''}`}
            value={value ?? ''}
            onChange={(e) => {
                if (decimal && !isDecimalInput(e.target.value, decimals)) return;
                onChange?.(e.target.value);
            }}
            {...rest}
        />
    );
    return (
        <Field id={id} label={label} error={error} hint={hint}>
            {unit ? (
                <div className={local.unitWrap}>
                    {input}
                    <span className={local.unit}>{unit}</span>
                </div>
            ) : input}
        </Field>
    );
};

export const TextAreaField = ({ id, label, value, onChange, error, hint, placeholder, ...rest }) => (
    <Field id={id} label={label} error={error} hint={hint} fullWidth>
        <textarea
            id={id}
            rows="3"
            maxLength={2000}
            placeholder={placeholder ?? label}
            className={styles.textAreaField}
            value={value ?? ''}
            onChange={(e) => onChange(e.target.value)}
            {...rest}
        />
    </Field>
);

export const SelectField = ({
    id, label, value, onChange, options, error, hint, placeholder, disabled, creatable, isClearable = true,
}) => {
    const Component = creatable ? CreatableSelect : Select;
    return (
        <Field id={id} label={label} error={error} hint={hint}>
            <div className={disabled ? local.disabledSelect : undefined}>
                <Component
                    inputId={id}
                    className={styles.addShopSelect}
                    options={options}
                    value={value || null}
                    onChange={(option) => onChange(option ? { value: String(option.value).trim(), label: String(option.label).trim() } : null)}
                    placeholder={placeholder ?? `Select ${label}`}
                    isClearable={isClearable}
                    isDisabled={disabled}
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                    styles={selectMenuStyles}
                    {...(creatable ? { formatCreateLabel: (input) => `Use "${input}"` } : {})}
                />
            </div>
        </Field>
    );
};

export const AddEntryButton = ({ label, onClick }) => (
    <button type="button" onClick={onClick} className={styles.featureButton}>
        <img src={Add} alt="" className={styles.addImg} />
        <span>{label}</span>
    </button>
);

export const EntryBlock = ({ title, tag, removeLabel, onRemove, children }) => (
    <div className={local.entry}>
        <div className={local.entryHeader}>
            <span>{title}{tag && <span className={local.entryTag}>{tag}</span>}</span>
            {onRemove && (
                <button
                    type="button"
                    aria-label={removeLabel}
                    className={styles.removeButton}
                    style={{ position: 'static' }}
                    onClick={onRemove}
                >
                    <AiOutlineClose size={20} style={{ padding: '2px' }} />
                </button>
            )}
        </div>
        {children}
    </div>
);
