import styles from './CardDetails.module.css';
import { FiDownload, FiFileText } from 'react-icons/fi';

const FULL_WIDTH_KEYS = ['address', 'remarks', 'issue', 'solution'];

const Fields = ({ titles = {}, content = {} }) => (
    <div className={styles.fields}>
        {Object.keys(content).map((key) => (
            <div key={key} className={FULL_WIDTH_KEYS.includes(key) ? styles.fullWidth : undefined}>
                <span className={styles.label}>{titles[key] || key}</span>
                <span className={styles.value}>{content[key]}</span>
            </div>
        ))}
    </div>
);

const DetailsCard = ({ heading, titles, content, subHeading, subTitles, subContent, sections = [], fileUrl, fileName = 'Document', children }) => (
    <div className={styles.card}>
        <h4 className={styles.heading}>{heading}</h4>
        <Fields titles={titles} content={content} />

        {/* optional repeated groups, e.g. IoT sensors */}
        {sections.map((section, index) => (
            <div key={section.key ?? index}>
                {index > 0 && <hr className={styles.divider} />}
                <h5 className={styles.subHeading}>{section.heading}</h5>
                <Fields titles={section.titles} content={section.content} />
            </div>
        ))}

        {/* optional second part, e.g. Revenue Model */}
        {subContent && (
            <>
                <hr className={styles.divider} />
                <h5 className={styles.subHeading}>{subHeading}</h5>
                <Fields titles={subTitles} content={subContent} />
            </>
        )}

        {/* optional PDF file */}
        {fileUrl && (
            <a className={styles.file} href={fileUrl} target="_blank" rel="noopener noreferrer">
                <span className={styles.fileIcon}><FiFileText /></span>
                <span className={styles.fileName}>{fileName}</span>
                <FiDownload className={styles.download} />
            </a>
        )}

        {/* optional extra UI */}
        {children}
    </div>
);

export default DetailsCard;
