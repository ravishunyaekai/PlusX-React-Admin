import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Loader from '../../SharedComponent/Loader/Loader';
import { postRequestWithToken } from '../../../api/Requests';
import { getBackendErrorMessage } from '../../../utils/mapBackendErrorsToFields';
import { findSelectOption } from '../../../utils/partnerChargerFormHelpers';
import {
    ALL_CHARGERS_OPTION, MAINTENANCE_REASONS, MAINTENANCE_STATUSES,
    defaultMaintenanceStatus, stationMaintenancePath,
} from '../../../utils/partnerMaintenanceHelpers';
import {
    FieldGrid, SelectField, TextAreaField, TextField, YES_NO_OPTIONS, formStyles as styles, toOptions,
} from '../shared/PartnerFormFields';

const reasonOptions = toOptions(MAINTENANCE_REASONS);
const statusOptions = toOptions(MAINTENANCE_STATUSES);
const isOk = (response) => response.code === 200 || Number(response.status) === 1;

const emptyOutcome = {
    issue: '', solution: '', fault_found: null, covered_under_warranty: null,
    maintenance_amount: '', schedule_next_maintenance: null, next_maintenance_date: '',
};

const emptyForm = {
    charger: null, maintenance_date: '', reason: null, maintenance_done_by: '', maintenance_status: null,
    ...emptyOutcome,
};

const readForm = (data) => ({
    charger: Number(data.all_chargers) === 1 ? ALL_CHARGERS_OPTION : findSelectOption([], data.charger_id),
    maintenance_date: data.maintenance_date || '',
    reason: findSelectOption(reasonOptions, data.reason),
    issue: data.issue || '',
    solution: data.solution || '',
    fault_found: findSelectOption(YES_NO_OPTIONS, data.fault_found),
    covered_under_warranty: findSelectOption(YES_NO_OPTIONS, data.covered_under_warranty),
    maintenance_amount: data.maintenance_amount != null ? String(data.maintenance_amount) : '',
    schedule_next_maintenance: findSelectOption(YES_NO_OPTIONS, data.schedule_next_maintenance),
    next_maintenance_date: data.next_maintenance_date || '',
    maintenance_done_by: data.maintenance_done_by || '',
    maintenance_status: findSelectOption(statusOptions, data.maintenance_status),
});

/** Outcome fields stay optional while the ticket is Scheduled. */
const validateMaintenance = (form) => {
    const errors = {};
    const reason = form.reason?.value;
    const resolved = form.maintenance_status?.value === 'Resolved';
    const require = (key, message) => {
        const value = form[key];
        if (!value || (typeof value === 'string' && !value.trim())) errors[key] = message;
    };

    require('charger', 'Charger is required.');
    require('maintenance_date', 'Maintenance Date is required.');
    require('reason', 'Reason of Maintenance is required.');
    require('maintenance_status', 'Status is required.');
    require('maintenance_done_by', 'Maintenance Done By is required.');

    if (reason === 'Error') {
        require('issue', 'Please describe the error.');
        if (resolved) {
            require('solution', 'Please describe the solution.');
            require('schedule_next_maintenance', 'Schedule Next Maintenance is required.');
        }
        if (form.schedule_next_maintenance?.value === 'Yes') {
            require('next_maintenance_date', 'Next Maintenance Date is required.');
            if (form.next_maintenance_date && form.maintenance_date && form.next_maintenance_date <= form.maintenance_date) {
                errors.next_maintenance_date = 'Next Maintenance Date must be after the Maintenance Date.';
            }
        }
    }
    if (reason === 'Complaint') {
        require('issue', 'Please describe the complaint.');
        if (resolved) require('covered_under_warranty', 'Covered Under Warranty is required.');
        if (form.covered_under_warranty?.value === 'No') {
            require('maintenance_amount', 'Maintenance Amount is required.');
            const amount = Number(form.maintenance_amount);
            if (form.maintenance_amount && (!Number.isFinite(amount) || amount > 99999999)) {
                errors.maintenance_amount = 'Maintenance Amount is invalid.';
            }
        }
    }
    if (reason === 'Preventive') {
        if (resolved) require('fault_found', 'Please select whether a fault was found.');
        if (form.fault_found?.value === 'Yes') {
            require('issue', 'Please describe the problem.');
            if (resolved) require('solution', 'Please describe the solution.');
        }
    }
    return errors;
};

const MaintenanceForm = ({ mode = 'add' }) => {
    const isEdit = mode === 'edit';
    const userDetails = JSON.parse(sessionStorage.getItem('userDetails'));
    const navigate = useNavigate();
    const { stationId: routeStationId, ticketId } = useParams();

    const [station, setStation] = useState({ id: routeStationId || '', name: '' });
    const [chargerOptions, setChargerOptions] = useState([ALL_CHARGERS_OPTION]);
    const [form, setForm] = useState(emptyForm);
    const [statusTouched, setStatusTouched] = useState(isEdit);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [detailsLoading, setDetailsLoading] = useState(true);

    const auth = { userId: userDetails?.user_id, email: userDetails?.email };

    useEffect(() => {
        if (!userDetails?.access_token) {
            navigate('/login');
            return undefined;
        }
        let cancelled = false;
        const loadChargers = (stationId) => {
            postRequestWithToken('partner-chargers-by-station', { ...auth, station_id: stationId }, (response) => {
                if (cancelled) return;
                if (isOk(response)) {
                    const list = Array.isArray(response.data) ? response.data : [];
                    setChargerOptions([
                        ALL_CHARGERS_OPTION,
                        ...list.map((row) => ({ value: row.value, label: row.label || row.value })),
                    ]);
                } else {
                    toast(getBackendErrorMessage(response), { type: 'error' });
                }
            }).finally(() => { if (!cancelled) setDetailsLoading(false); });
        };

        setDetailsLoading(true);
        let chargersRequested = false;
        const request = isEdit
            ? postRequestWithToken('partner-maintenance-details', { ...auth, ticket_id: ticketId }, (response) => {
                if (cancelled) return;
                if (isOk(response) && response.data) {
                    setStation({ id: response.data.station_id, name: response.data.station_name || '' });
                    setForm(readForm(response.data));
                    chargersRequested = true;
                    loadChargers(response.data.station_id);
                } else {
                    toast(getBackendErrorMessage(response, 'Failed to load maintenance.'), { type: 'error' });
                }
            })
            : postRequestWithToken('all-partner-station-list', auth, (response) => {
                if (cancelled) return;
                const match = (Array.isArray(response.data) ? response.data : [])
                    .find((row) => String(row.station_id) === String(routeStationId));
                if (!match) {
                    toast(isOk(response) ? 'Station not found.' : getBackendErrorMessage(response), { type: 'error' });
                    setStation({ id: '', name: '' });
                    return;
                }
                setStation({ id: match.station_id, name: match.station_name });
                chargersRequested = true;
                loadChargers(match.station_id);
            });
        request.finally(() => { if (!cancelled && !chargersRequested) setDetailsLoading(false); });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isEdit, routeStationId, ticketId]);

    const update = (changes) => {
        setForm((prev) => ({ ...prev, ...changes }));
        setErrors((prev) => ({ ...prev, ...Object.fromEntries(Object.keys(changes).map((key) => [key, ''])) }));
    };

    const reason = form.reason?.value;
    const isScheduled = form.maintenance_status?.value === 'Scheduled';
    const outcomeHint = isScheduled ? 'Optional until the ticket is resolved' : '';
    const hasFault = form.fault_found?.value === 'Yes';
    const backPath = stationMaintenancePath(station.id || routeStationId);

    const handleSubmit = (e) => {
        e.preventDefault();
        const newErrors = validateMaintenance(form);
        setErrors(newErrors);
        if (Object.keys(newErrors).length) {
            toast.error('Some fields are missing');
            return;
        }

        const allChargers = form.charger.value === ALL_CHARGERS_OPTION.value;
        const payload = {
            ...auth,
            ...(isEdit ? { ticket_id: ticketId } : {}),
            station_id: station.id,
            charger_id: allChargers ? null : form.charger.value,
            all_chargers: allChargers ? 1 : 0,
            maintenance_date: form.maintenance_date,
            reason,
            issue: form.issue.trim(),
            solution: form.solution.trim(),
            fault_found: form.fault_found?.value || null,
            covered_under_warranty: form.covered_under_warranty?.value || null,
            maintenance_amount: form.maintenance_amount === '' ? null : Number(form.maintenance_amount),
            schedule_next_maintenance: form.schedule_next_maintenance?.value || null,
            next_maintenance_date: form.next_maintenance_date || null,
            maintenance_done_by: form.maintenance_done_by.trim(),
            maintenance_status: form.maintenance_status.value,
        };

        setLoading(true);
        let saved = false;
        postRequestWithToken(isEdit ? 'partner-maintenance-edit' : 'partner-maintenance-add', payload, (response) => {
            if (isOk(response)) {
                saved = true;
                toast(getBackendErrorMessage(response, 'Maintenance saved successfully!'), { type: 'success' });
                setTimeout(() => navigate(backPath), 1000);
            } else {
                toast(getBackendErrorMessage(response), { type: 'error' });
            }
        }).finally(() => { if (!saved) setLoading(false); });
    };

    if (detailsLoading) {
        return (
            <div className={styles.addShopContainer}>
                <Loader />
            </div>
        );
    }

    const yesNo = (key, label, onSelect) => (
        <SelectField
            id={key}
            label={label}
            placeholder="Select Yes or No"
            options={YES_NO_OPTIONS}
            value={form[key]}
            error={errors[key]}
            hint={outcomeHint}
            onChange={(option) => {
                if (option?.value === form[key]?.value) return;
                update({ [key]: option, ...onSelect(option) });
            }}
        />
    );

    const textArea = (key, label, placeholder, hint) => (
        <TextAreaField
            id={key}
            label={label}
            placeholder={placeholder}
            hint={hint}
            value={form[key]}
            error={errors[key]}
            onChange={(value) => update({ [key]: value })}
        />
    );

    const title = isEdit ? 'Edit Maintenance Schedule' : 'Add Maintenance Schedule';

    return (
        <div className={styles.addShopContainer}>
            <div className={styles.addHeading}>{isEdit ? `${title} (${ticketId})` : title}</div>
            <div className={styles.addShopFormSection}>
                <ToastContainer />
                <form className={styles.formSection} onSubmit={handleSubmit} noValidate>
                    <div className={styles.formSectionBlock}>
                        <div className={styles.formSectionHeading}>Maintenance Details</div>
                        <FieldGrid>
                            <TextField
                                id="station"
                                label="Station"
                                value={station.name || station.id}
                                hint={isEdit ? '' : 'Filled in from this station'}
                                disabled
                            />
                            <SelectField
                                id="charger"
                                label="Charger"
                                options={chargerOptions}
                                value={form.charger}
                                error={errors.charger}
                                onChange={(charger) => update({ charger })}
                            />
                            <TextField
                                id="maintenance_date"
                                label="Maintenance Date"
                                type="date"
                                value={form.maintenance_date}
                                error={errors.maintenance_date}
                                onChange={(maintenance_date) => update({
                                    maintenance_date,
                                    ...(statusTouched || !maintenance_date ? {} : {
                                        maintenance_status: findSelectOption(statusOptions, defaultMaintenanceStatus(maintenance_date)),
                                    }),
                                })}
                            />
                            <SelectField
                                id="reason"
                                label="Reason of Maintenance"
                                placeholder="Select Reason"
                                options={reasonOptions}
                                value={form.reason}
                                error={errors.reason}
                                onChange={(option) => {
                                    if (option?.value !== reason) update({ reason: option, ...emptyOutcome });
                                }}
                            />
                            <SelectField
                                id="maintenance_status"
                                label="Status"
                                options={statusOptions}
                                value={form.maintenance_status}
                                error={errors.maintenance_status}
                                isClearable={false}
                                onChange={(maintenance_status) => {
                                    setStatusTouched(true);
                                    setErrors({});
                                    update({ maintenance_status });
                                }}
                            />
                            {reason === 'Error' && (
                                <>
                                    {textArea('issue', 'What was the error', 'Describe the error')}
                                    {textArea('solution', 'What was the solution', 'Describe how it was fixed', outcomeHint)}
                                    {yesNo('schedule_next_maintenance', 'Schedule Next Maintenance', () => ({ next_maintenance_date: '' }))}
                                    {form.schedule_next_maintenance?.value === 'Yes' && (
                                        <TextField
                                            id="next_maintenance_date"
                                            label="Next Maintenance Date"
                                            type="date"
                                            min={form.maintenance_date || undefined}
                                            value={form.next_maintenance_date}
                                            error={errors.next_maintenance_date}
                                            onChange={(next_maintenance_date) => update({ next_maintenance_date })}
                                        />
                                    )}
                                </>
                            )}

                            {reason === 'Complaint' && (
                                <>
                                    {textArea('issue', 'Issue', 'Describe the complaint')}
                                    {yesNo('covered_under_warranty', 'Covered Under Warranty', () => ({ maintenance_amount: '' }))}
                                    {form.covered_under_warranty?.value === 'No' && (
                                        <TextField
                                            id="maintenance_amount"
                                            label="Maintenance Amount"
                                            unit="AED"
                                            decimal
                                            decimals={2}
                                            maxLength={11}
                                            value={form.maintenance_amount}
                                            error={errors.maintenance_amount}
                                            onChange={(maintenance_amount) => update({ maintenance_amount })}
                                        />
                                    )}
                                </>
                            )}

                            {reason === 'Preventive' && (
                                <>
                                    {yesNo('fault_found', 'Any Error or Fault Found?', (option) => (
                                        option?.value === 'Yes' ? {} : { solution: '' }
                                    ))}
                                    {hasFault ? (
                                        <>
                                            {textArea('issue', 'What was the problem', 'Describe the problem found')}
                                            {textArea('solution', 'What was the solution', 'Describe how it was fixed', outcomeHint)}
                                        </>
                                    ) : textArea('issue', 'Issue', 'e.g. Quarterly preventive check', 'Optional')}
                                </>
                            )}

                            <TextField
                                id="maintenance_done_by"
                                label="Maintenance Done By"
                                placeholder="Name of technician or company"
                                maxLength={150}
                                value={form.maintenance_done_by}
                                error={errors.maintenance_done_by}
                                onChange={(maintenance_done_by) => update({ maintenance_done_by })}
                            />
                        </FieldGrid>
                    </div>

                    <div className={styles.editButton}>
                        <button type="button" className={styles.editCancelBtn} onClick={() => navigate(backPath)}>Cancel</button>
                        <button disabled={loading || !station.id} type="submit" className={styles.editSubmitBtn}>
                            {loading ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2"></span>
                                    Submit...
                                </>
                            ) : (isEdit ? 'Update Maintenance' : title)}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default MaintenanceForm;
