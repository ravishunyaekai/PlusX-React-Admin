export const menuItems = {
    userList: [
        { id: "activeUser", label: "App Sign Up List", path: "/app-signup/app-signup-list" },
        { id: "deletedUser", label: "Deleted Account", path: "/app-signup/deleted-account" },
    ],
    driverList: [
        { id: "driverList", label: "Drivers", path: "/drivers/driver-list" },
        { id: "truckList", label: "Truck List", path: "/drivers/truck-list" },
    ],
    portableCharger: [
        { id: "chargerBooking", label: "Bookings", path: "/portable-charger/charger-booking-list" },
        { id: "timeSlot",       label: "Time Slot", path: "/portable-charger/charger-booking-time-slot-list" },
        { id: "chargingPackage", label: "Charging Packages", path: "/portable-charger/charging-package-list" },
        { id: "deviceList", label: "Mobile Charging Van", path: "/portable-charger/device-list" },
        { id: "failedBookingList", label: "Failed Booking", path: "/portable-charger/failed-booking-list" },
        { id: "offlineLeads",      label: "Offline Leads", path: "/portable-charger/offline-leads" },
        // { id: "areaList", label: "Area List", path: "/portable-charger/area-list" },
        { id: "invoiceList",    label: "Invoices", path: "/portable-charger/charger-booking-invoice-list" },
    ],
    pickAndDrop: [
        { id: "bookingList", label: "Booking List", path: "/pick-and-drop/booking-list" },
        { id: "invoiceList", label: "Invoice List", path: "/pick-and-drop/invoice-list" },
        { id: "timeSlot", label: "Time Slot", path: "/pick-and-drop/time-slot-list" },
        { id: "failedBookingList", label: "Failed Booking List", path: "/pick-and-drop/failed-booking-list" },
    ],
    evRoadAssistance: [
        { id: "bookingList",       label: "Booking List", path: "/ev-road-assistance/booking-list" },
        { id: "timeSlot",          label: "Time Slot", path: "/ev-road-assistance/time-slot-list" },
        { id: "offlineLeads",      label: "RSA Offline Leads", path: "/ev-road-assistance/offline-leads" },
        { id: "invoiceList",       label: "Invoice List", path: "/ev-road-assistance/invoice-list" },
        { id: "failedBookingList", label: "Failed Booking", path: "/ev-road-assistance/failed-booking-list" },
        { id: "vanList",           label: "RSA Charging Van", path: "/ev-road-assistance/van-list" },
    ],
    eVSwipeStation: [
        { id: "bikeList",    label: "Bike List", path: "/ev-battery-swipe/bike-list" },
        { id: "stationList", label: "Swipe Station List", path: "/ev-battery-swipe/station-list" },
    ],
    chargerInstallation: [
        { id: "purchaseList", label: "EV Products & Installation", path: "/charger-installation/purchase-list" },
        { id: "chargerList", label: "Fixed Charger List",        path: "/charger-installation/ev-charger-list" },
        { id: "chargerBooking", label: "Fixed Charger Bookings", path: "/charger-installation/ev-charger-booking-list" },
       
        { id: "accessoriesList", label: "EV Accessories List", path: "/charger-installation/accessories-list" },
        { id: "accessoriesBooking", label: "EV Accessories Bookings", path: "/charger-installation/ev-accessories-booking-list" },

        { id: "stationList", label: "Charger Installation Bookings", path: "/charger-installation/charger-installation-list" },
        { id: "inquiryTracking", label: "Charger Installation Inquiry Tracking", path: "/charger-installation/inquiry-tracking" },
        { id: "brandList",   label: "Brand List", path: "/charger-installation/ev-charger-brand-list" },
        // { id: "shareList", label: "Charge Share List", path: "/charger-installation/charger-share-list" },
    ],
    community: [
        { id: "communityList",   label: "Community List", path: "/community/community-list" },
        { id: "residentList",    label: "Resident List",  path: "/community/resident-list" },
        { id: "residentInvoice", label: "Invoice",        path: "/community/resident-invoice" },
    ],
    vendorChargingPackage: [
        { id: "vendorList",   label: "Vendor List",    path: "/vendors/vendor-list" },
        { id: "customerList", label: "Customer List",  path: "/vendors/customer-list" },
    ],
    partners: [
        { id: "dashboard",              label: "Dashboard",     path: "/partners/dashboard" },
        { id: "stationsList",           label: "Stations",      path: "/partners/stations-list" },
        { id: "partnersClientList",     label: "Partners",      path: "/partners/client-list" },
        { id: "alertList",              label: "Alerts",        path: "/partners/alert-list" },
        // { id: "partnersChargerList",    label: "Chargers",      path: "/partners/charger-list" },
        // { id: "partnersCustomerList",   label: "Customers",     path: "/partners/customer-list" },
        // { id: "partnersInvoiceList",    label: "Invoices",      path: "/partners/invoice-list" },
        // { id: "sessionsList",           label: "Sessions",      path: "/partners/sessions-list" },
    ],
};
