/** Country → State / Emirate → City options for the partner station form. */
export const PARTNER_STATION_LOCATIONS = {
    'United Arab Emirates': {
        'Abu Dhabi': ['Abu Dhabi', 'Al Ain', 'Ruwais', 'Madinat Zayed'],
        'Dubai': ['Dubai', 'Hatta', 'Jebel Ali'],
        'Sharjah': ['Sharjah', 'Khor Fakkan', 'Kalba', 'Al Dhaid'],
        'Ajman': ['Ajman', 'Masfout', 'Manama'],
        'Umm Al Quwain': ['Umm Al Quwain', 'Falaj Al Mualla'],
        'Ras Al Khaimah': ['Ras Al Khaimah', 'Al Jazirah Al Hamra'],
        'Fujairah': ['Fujairah', 'Dibba'],
    },
    'Saudi Arabia': {
        'Riyadh Province': ['Riyadh', 'Al Kharj', 'Diriyah'],
        'Makkah Province': ['Jeddah', 'Makkah', 'Taif'],
        'Madinah Province': ['Madinah', 'Yanbu'],
        'Eastern Province': ['Dammam', 'Khobar', 'Dhahran', 'Jubail'],
        'Tabuk Province': ['Tabuk'],
        'Asir Province': ['Abha', 'Khamis Mushait'],
        'Qassim Province': ['Buraidah'],
    },
    'Oman': {
        'Muscat': ['Muscat', 'Seeb', 'Muttrah'],
        'Dhofar': ['Salalah'],
        'North Al Batinah': ['Sohar'],
        'South Al Batinah': ['Rustaq', 'Barka'],
        'Ad Dakhiliyah': ['Nizwa'],
        'Al Buraimi': ['Al Buraimi'],
        'Musandam': ['Khasab'],
        'South Ash Sharqiyah': ['Sur'],
    },
    'Qatar': {
        'Doha': ['Doha', 'West Bay'],
        'Al Rayyan': ['Al Rayyan', 'Education City'],
        'Al Wakrah': ['Al Wakrah', 'Mesaieed'],
        'Al Daayen': ['Lusail'],
        'Al Khor': ['Al Khor'],
        'Umm Salal': ['Umm Salal'],
    },
    'India': {
        'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Guntur'],
        'Assam': ['Guwahati'],
        'Bihar': ['Patna'],
        'Chandigarh': ['Chandigarh'],
        'Chhattisgarh': ['Raipur'],
        'Delhi': ['New Delhi', 'Delhi'],
        'Goa': ['Panaji', 'Margao'],
        'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar'],
        'Haryana': ['Gurugram', 'Faridabad'],
        'Jharkhand': ['Ranchi', 'Jamshedpur'],
        'Karnataka': ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi'],
        'Kerala': ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kannur', 'Kollam', 'Kottayam'],
        'Madhya Pradesh': ['Indore', 'Bhopal'],
        'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Thane', 'Navi Mumbai', 'Nashik'],
        'Odisha': ['Bhubaneswar', 'Cuttack'],
        'Punjab': ['Ludhiana', 'Amritsar', 'Mohali'],
        'Rajasthan': ['Jaipur', 'Jodhpur', 'Udaipur'],
        'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai'],
        'Telangana': ['Hyderabad', 'Warangal'],
        'Uttar Pradesh': ['Lucknow', 'Noida', 'Ghaziabad', 'Kanpur', 'Agra'],
        'Uttarakhand': ['Dehradun'],
        'West Bengal': ['Kolkata', 'Howrah'],
    },
};

/** Countries without a general postal code system. */
const NO_POSTAL_CODE_COUNTRIES = ['united arab emirates', 'qatar'];

export const isPostalCodeRequired = (country) => {
    const key = String(country ?? '').trim().toLowerCase();
    return Boolean(key) && !NO_POSTAL_CODE_COUNTRIES.includes(key);
};

export const getStateNames = (country) => Object.keys(PARTNER_STATION_LOCATIONS[country] || {});

export const getCityNames = (country, state) => PARTNER_STATION_LOCATIONS[country]?.[state] || [];

export const inferCountry = (state) => {
    const key = String(state ?? '').trim().toLowerCase();
    return getStateNames('United Arab Emirates').some((name) => name.toLowerCase() === key)
        ? 'United Arab Emirates'
        : '';
};
