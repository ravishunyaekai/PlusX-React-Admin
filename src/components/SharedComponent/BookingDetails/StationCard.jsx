import { FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';
import styles from './StationCard.module.css';

const show = (value) => (value == null || value === '' ? '—' : value);

const StationCard = ({ heading, titles = {}, stations = [], selectedId, onSelect, onAssign, onEdit, onDelete }) => (
    <div className={styles.section}>
        <div className={styles.header}>
            <h4 className={styles.heading}>{heading}</h4>
            {onAssign && (
                <button type="button" className={styles.assignButton} onClick={onAssign}>
                    <FiPlus size={16} /> Assign to Station
                </button>
            )}
        </div>

        {stations.length === 0 && <p className={styles.empty}>No data available</p>}

        {stations.map((station) => (
            <div
                key={station.id}
                className={`${styles.card} ${selectedId === station.id ? styles.selected : ''}`}
                onClick={() => onSelect?.(station)}
            >
                <div className={styles.cardHeader}>
                    <div className={styles.nameRow}>
                        <span className={styles.name}>{station.name}</span>
                        <span className={styles.code}>{station.code}</span>
                        {station.status && (
                            <span className={station.status === 'Active' ? styles.active : styles.expired}>
                                {station.status}
                            </span>
                        )}
                    </div>
                    <div className={styles.actions}>
                        {onEdit && (
                            <button
                                type="button"
                                className={styles.iconButton}
                                aria-label={`Edit ${station.name}`}
                                onClick={(event) => { event.stopPropagation(); onEdit(station); }}
                            >
                                <FiEdit2 />
                            </button>
                        )}
                        {onDelete && (
                            <button
                                type="button"
                                className={styles.iconButton}
                                aria-label={`Delete ${station.name}`}
                                onClick={(event) => { event.stopPropagation(); onDelete(station); }}
                            >
                                <FiTrash2 />
                            </button>
                        )}
                    </div>
                </div>

                <div className={styles.fields}>
                    {Object.keys(titles).map((key) => (
                        <div key={key}>
                            <span className={styles.label}>{titles[key]}</span>
                            <span className={styles.value}>{show(station.content?.[key])}</span>
                        </div>
                    ))}
                </div>
            </div>
        ))}
    </div>
);

export default StationCard;
