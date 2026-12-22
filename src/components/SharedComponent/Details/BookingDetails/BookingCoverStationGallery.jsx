import S3Image from '../../S3Image/S3Image';
import styles  from './BookingCoverStationGallery.module.css';

// "a/b/photo.jpg?x=1" -> "photo.jpg", used to match the cover with a gallery image
const getFileName = (path) => String(path).split('?')[0].split('/').pop();

const buildSrc = (image, baseUrl) =>
    /^https?:\/\//i.test(image) ? image : `${baseUrl}${image}`;

const CoverStationGallery = ({
    title = 'Cover & Station Gallery',
    coverImage = '',
    galleryImages = [],
    baseUrl = '',
}) => {
    const gallery = Array.isArray(galleryImages) ? galleryImages.filter(Boolean) : [];
    const coverName = coverImage ? getFileName(coverImage) : '';

    // Cover is shown first; it is removed from the rest so it never appears twice
    const images = [
        ...(coverImage ? [{ image: coverImage, isCover: true }] : []),
        ...gallery
            .filter((image) => getFileName(image) !== coverName)
            .map((image) => ({ image, isCover: false })),
    ];

    return (
        <div className={styles.section}>
            <h3 className={styles.title}>{title}</h3>

            {images.length > 0 ? (
                <div className={styles.grid}>
                    {images.map(({ image, isCover }, index) => (
                        <div key={`${image}-${index}`} className={`${styles.tile} ${isCover ? styles.coverTile : ''}`}>
                            <S3Image
                                src={buildSrc(image, baseUrl)}
                                alt={isCover ? 'Cover image' : `Station image ${index + 1}`}
                                className={styles.image}
                            />
                            {isCover && <span className={styles.badge}>Cover</span>}
                        </div>
                    ))}
                </div>
            ) : (
                <p className={styles.empty}>No data available</p>
            )}
        </div>
    );
};

export default CoverStationGallery;
