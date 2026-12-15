import styles from './bookingdetails.module.css';
import 'bootstrap/dist/css/bootstrap.min.css';

const BookingLeftDetails = ({ sectionHeading1, titles, content, sectionHeading2, sectionTitles2, sectionContent2, sectionHeading3, sectionTitles3, sectionContent3, 
    sectionHeading4, sectionTitles4, sectionContent4, sectionExtra4, sectionHeading5, sectionTitles5, sectionContent5, sectionHeading6, sectionTitles6, sectionContent6, 
    sectionHeading7, sectionTitles7, sectionContent7 }) => {

    const shouldRenderThirdSection = Object.keys(content || {}).length > 0 && Object.keys(sectionContent2 || {}).length > 0 && Object.keys(sectionContent3 || {}).length > 0;
    const shouldRenderFourthSection  = Object.keys(sectionContent4 || {}).length > 0; 
    const shouldRenderFifthSection   = Object.keys(sectionContent5 || {}).length > 0; 
    const shouldRenderSixthSection   = Object.keys(sectionContent6 || {}).length > 0; 
    const shouldRenderSeventhSection = Object.keys(sectionContent7 || {}).length > 0; 
    return (
        <div className="col-xl-12">
            <div className={styles.bookingStatusContainer}>
                {sectionHeading1 && (<h4 className={styles.title}>{sectionHeading1}</h4>)}
                <div className={`row ${styles.customRow}`}>
                    {Object.keys(content || {}).length > 0 ? (
                        Object.keys(content).map((key) => (
                            <div className={`${styles.detailItem} col-xl-4 col-md-6 col-12`} key={key}>
                                <span className={styles.label}>{titles[key] || key}</span>
                                <span className={styles.value}>{content[key] || ''}</span>
                            </div>
                        ))
                    ) : (
                        <div className="col-12"></div>
                    )}
                </div>

                {sectionHeading2 && (<h4 className={styles.title}>{sectionHeading2}</h4>)}
                <div className={`row ${styles.customRow}`}>
                    {Object.keys(sectionContent2 || {}).length > 0 ? (
                        Object.keys(sectionContent2).map((key) => (
                            <div className={`${styles.detailItem} col-xl-4 col-md-6 col-12`} key={key}>
                                <span className={styles.label}>{sectionTitles2[key] || key}</span>
                                <span className={styles.value}>{sectionContent2[key] || ''}</span>
                            </div>
                        ))
                    ) : (
                        <div className="col-12"></div>
                    )}
                </div>
                
                {shouldRenderThirdSection && (
                    <>
                    {sectionHeading3 && (<h4 className={styles.title}>{sectionHeading3}</h4>)}
                    <div className={`row ${styles.customRow}`}>
                        {Object.keys(sectionContent3 || {}).length > 0 ? (
                            Object.keys(sectionContent3).map((key) => (
                                <div className={`${styles.detailItem} col-xl-4 col-md-6 col-12`} key={key}>
                                    <span className={styles.label}>{sectionTitles3[key] || key}</span>
                                    <span className={styles.value}>{sectionContent3[key] || ''}</span>
                                </div>
                            ))
                        ) : (
                            <div className="col-12"></div>
                        )}
                    </div>
                    </>
                )}

                {shouldRenderFifthSection && (
                    <>
                    {sectionHeading5 && (<h4 className={styles.title}>{sectionHeading5}</h4>)}
                    <div className={`row ${styles.customRow}`}>
                        {Object.keys(sectionContent5 || {}).length > 0 ? (
                            Object.keys(sectionContent5).map((key) => (
                                <div className={`${styles.detailItem} col-xl-4 col-md-6 col-12`} key={key}>
                                    <span className={styles.label}>{sectionTitles5[key] || key}</span>
                                    <span className={styles.value}>{sectionContent5[key] || ''}</span>
                                </div>
                            ))
                        ) : (
                            <div className="col-12"></div>
                        )}
                    </div>
                    </>
                )}

                {shouldRenderSixthSection && (
                    <>
                    {sectionHeading6 && (<h4 className={styles.title}>{sectionHeading6}</h4>)}
                    <div className={`row ${styles.customRow}`}>
                        {Object.keys(sectionContent6 || {}).length > 0 ? (
                            Object.keys(sectionContent6).map((key) => (
                                <div className={`${styles.detailItem} col-xl-4 col-md-6 col-12`} key={key}>
                                    <span className={styles.label}>{sectionTitles6[key] || key}</span>
                                    <span className={styles.value}>{sectionContent6[key] || ''}</span>
                                </div>
                            ))
                        ) : (
                            <div className="col-12"></div>
                        )}
                    </div>
                    </>
                )}
            </div>

            {/* Start the description section */}
            {shouldRenderFourthSection && (
            <div className={styles.bookingDescriptionContainer}>
                    {sectionHeading4 && (<h4 className={styles.title}>{sectionHeading4}</h4>)}
                    <div className="row">
                        {Object.keys(sectionContent4).map((key) => (
                            <div className={`${styles.detailItem} col-12`} key={key}>
                                <span className={styles.label}>{sectionTitles4[key] || key}</span>
                                <span className={styles.value}>{sectionContent4[key] || ''}</span>
                            </div>
                        ))}
                    </div>
                    {sectionExtra4}
            </div>
            )}
            {/* End the description section */}
            {/* Start the description section */}
            {shouldRenderSeventhSection && (
                <div className={styles.bookingDescriptionContainer}>
                    {sectionHeading7 && (<h4 className={styles.title}>{sectionHeading7}</h4>)}
                    <div className="row">
                        {Object.keys(sectionContent7).map((key) => (
                            <div className={`${styles.detailItem} col-12`} key={key}>
                                <span className={styles.label}>{sectionTitles7[key] || key}</span>
                                <span className={styles.value}>{sectionContent7[key] || ''}</span>
                            </div>
                        ))}
                    </div>                    
                </div>
            )}
        </div>
    );
};

export default BookingLeftDetails;
