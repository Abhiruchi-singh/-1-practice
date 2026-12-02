/**
 * ConfigKeys - Node.js equivalent of ConfigKeys.cs
 * Centralized configuration management.
 * Values are read from environment variables with sensible defaults.
 */

const configKeys = {
    LogLocation: process.env.LOG_LOCATION || './logs/',

    // Airtel SMS
    AIRTEL_BASIC_AUTH_USER_NAME: process.env.AIRTEL_BASIC_AUTH_USER_NAME || '',
    AIRTEL_BASIC_AUTH_PASSWORD: process.env.AIRTEL_BASIC_AUTH_PASSWORD || '',
    AIRTEL_SMS_URL: process.env.AIRTEL_SMS_URL || '',
    AIRTEL_CUSTOMER_ID: process.env.AIRTEL_CUSTOMER_ID || '',
    AIRTEL_ENTITY_ID: process.env.AIRTEL_ENTITY_ID || '',
    AIRTEL_DLT_TEMPLATE_ID: process.env.AIRTEL_DLT_TEMPLATE_ID || '',
    AIRTEL_SOURCE_ADDRESS: process.env.AIRTEL_SOURCE_ADDRESS || '',
    AIRTEL_MESSAGE_TYPE: process.env.AIRTEL_MESSAGE_TYPE || '',
    AIRTEL_BASIC_AUTH: process.env.AIRTEL_BASIC_AUTH || '',

    // Auth
    BUMPPY_BASIC_AUTH: process.env.BUMPPY_BASIC_AUTH || '',
    HASH_KEY_ENV: process.env.HASH_KEY_ENV || '',

    // BBPS
    BBPS_OFFLINE_URL: process.env.BBPS_OFFLINE_URL || '',

    // PG
    PG_CONCERN_UPLOAD_PATH: process.env.PG_CONCERN_UPLOAD_PATH || '',

    // iCore
    ICORE_API_SIGNATURE: process.env.ICORE_API_SIGNATURE || '',

    // AEPS
    YES_BANK_AEPS_CASH_WITHDRAWL: process.env.YES_BANK_AEPS_CASH_WITHDRAWL || '',
    YES_BANK_AEPS_MINI_STATEMENT: process.env.YES_BANK_AEPS_MINI_STATEMENT || '',
    YES_BANK_AEPS_BALANCE_ENQUIRY: process.env.YES_BANK_AEPS_BALANCE_ENQUIRY || '',
    YES_BANK_AEPS_TWO_FACTOR: process.env.YES_BANK_AEPS_TWO_FACTOR || '',
    YES_BANK_AEPS_BI_AUTH: process.env.YES_BANK_AEPS_BI_AUTH || '',

    // External
    APITRANXT_PAYNNOW_URL: process.env.APITRANXT_PAYNNOW_URL || '',
    SENDGRID_SEND_EMAIL_URL: process.env.SENDGRID_SEND_EMAIL_URL || '',
    SENDGRID_SEND_EMAIL_TOKEN: process.env.SENDGRID_SEND_EMAIL_TOKEN || '',
    PACKKY_SESSION_ID: process.env.PACKKY_SESSION_ID || '',

    // Flights / Hotels
    FlightSearchUrl_BaseUrl: process.env.FLIGHT_SEARCH_URL || '',
    HotelAPI_BaseUrl: process.env.HOTEL_API_BASE_URL || '',
    HotelAAPI_BaseUrl: process.env.HOTEL_AAPI_BASE_URL || '',
    SightSeenSearchUrl: process.env.SIGHTSEEN_SEARCH_URL || '',
    Flight_ClientId: process.env.FLIGHT_CLIENT_ID || '',
    Flight_UserName: process.env.FLIGHT_USERNAME || '',
    Flight_Password: process.env.FLIGHT_PASSWORD || '',
    Flight_EndUserIp: process.env.FLIGHT_END_USER_IP || '',
    HotelAPI_PortalService: process.env.HOTEL_API_PORTAL_SERVICE || '',
    HotelAAPI_PortalService: process.env.HOTEL_AAPI_PORTAL_SERVICE || '',

    // JWT / RBAC
    JWT_SECRET: process.env.JWT_SECRET || '',
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || '',
    JWT_EXPIRY: process.env.JWT_EXPIRY || '60m',
    JWT_REFRESH_EXPIRY: process.env.JWT_REFRESH_EXPIRY || '7d',
};

module.exports = configKeys;
