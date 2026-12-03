import detailStyles from '../../SharedComponent/Details/details.module.css';
import { formatMoney } from '../../../utils/partnerInvoice';

const InvoiceUsageTable = ({ preview }) => {
    if (!preview) return null;
    const lines = Array.isArray(preview.lines) ? preview.lines : [];

    return (
        <div className={detailStyles.addressListContainer}>
            <span className={detailStyles.sectionTitle}>Charger Usage</span>
            <table className={`table ${detailStyles.customTable}`}>
                <thead>
                    <tr>
                        <th>Charger ID</th>
                        <th>Charging Type</th>
                        <th>Sessions</th>
                        <th>kWh</th>
                        <th>Minutes</th>
                        <th>Amount (AED)</th>
                    </tr>
                </thead>
                <tbody>
                    {lines.length > 0 ? lines.map((line) => (
                        <tr key={line.charger_id}>
                            <td>{line.charger_id || '—'}</td>
                            <td>{line.charging_type || '—'}</td>
                            <td>{line.sessions ?? 0}</td>
                            <td>{formatMoney(line.kwh)}</td>
                            <td>{line.minutes ?? 0}</td>
                            <td>{line.billed === false || String(line.charging_type).toLowerCase() === 'free' ? '0.00' : formatMoney(line.amount)}</td>
                        </tr>
                    )) : (
                        <tr>
                            <td colSpan={6} className={detailStyles.noData}>No charger usage for this month</td>
                        </tr>
                    )}
                </tbody>
            </table>
            <span className={detailStyles.sectionTitle}>Invoice Summary</span>
            <table className={`table ${detailStyles.customTable}`}>
                <tbody>
                    <tr>
                        <td>Paid sessions / monthly allocation</td>
                        <td>{preview.paidSessions ?? 0} / {preview.monthlySessionAllocation ?? 0}</td>
                    </tr>
                    <tr>
                        <td>Paid minutes / allocated time</td>
                        <td>{preview.paidMinutes ?? 0} / {preview.allocatedMinutes ?? 0}</td>
                    </tr>
                    <tr>
                        <td>Paid kWh / monthly allocation</td>
                        <td>{formatMoney(preview.paidKwh)} / {formatMoney(preview.kwhAllocation)}</td>
                    </tr>
                    <tr>
                        <td>Energy charge (AED)</td>
                        <td>{formatMoney(preview.energyAmount)}</td>
                    </tr>
                    <tr>
                        <td>Overtime minutes</td>
                        <td>{preview.overtimeMinutes ?? 0}</td>
                    </tr>
                    <tr>
                        <td>Extra charge (AED)</td>
                        <td>{formatMoney(preview.extraCharge)}</td>
                    </tr>
                    <tr>
                        <td>Subtotal (AED)</td>
                        <td>{formatMoney(preview.subtotal)}</td>
                    </tr>
                    <tr>
                        <td>VAT 5% (AED)</td>
                        <td>{formatMoney(preview.vat)}</td>
                    </tr>
                    <tr>
                        <td>Total (AED)</td>
                        <td>{formatMoney(preview.totalAmount)}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
};

export default InvoiceUsageTable;
