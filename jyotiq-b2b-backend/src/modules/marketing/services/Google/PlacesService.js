// services/PlacesService.js
const axios = require('axios');
const { parsePhoneNumber } = require('libphonenumber-js');

const GOOGLE_API_KEY = process.env.GOOGLE_MAPS_API_KEY;
const TEXT_SEARCH_URL = 'https://maps.googleapis.com/maps/api/place/textsearch/json';
const DETAILS_URL = 'https://maps.googleapis.com/maps/api/place/details/json';
const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';

function splitPhoneNumber(internationalPhoneNumber) {
    if (!internationalPhoneNumber) {
        return { countryCode: null, mobileNumber: null };
    }

    try {
        const phoneNumber = parsePhoneNumber(internationalPhoneNumber);

        return {
            countryCode: phoneNumber.countryCallingCode,       // "91"
            mobileNumber: phoneNumber.nationalNumber,          // "1204276375"
        };
    } catch (error) {
        return { countryCode: null, mobileNumber: null };
    }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchTextSearchPage(query, region, pageToken = null) {
    const params = pageToken
        ? { pagetoken: pageToken, key: GOOGLE_API_KEY }
        : { query, region, key: GOOGLE_API_KEY };

    const { data } = await axios.get(TEXT_SEARCH_URL, { params });

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
        throw new Error(`Places TextSearch failed: ${data.status} - ${data.error_message || ''}`);
    }

    return data;
}

async function collectPlaceIds(query, region, limit) {
    let placeIds = [];
    let nextPageToken = null;

    do {
        // next_page_token needs ~2s before it's valid on Google's servers
        if (nextPageToken) await sleep(2000);

        const page = await fetchTextSearchPage(query, region, nextPageToken);
        const pageResults = (page.results || []).map((r) => ({
            place_id: r.place_id,
            name: r.name,
            formatted_address: r.formatted_address,
            rating: r.rating,
            user_ratings_total: r.user_ratings_total,
        }));

        placeIds = placeIds.concat(pageResults);
        nextPageToken = page.next_page_token || null;
    } while (nextPageToken && placeIds.length < limit);

    return placeIds.slice(0, limit);
}

async function fetchPlaceDetails(placeId) {
    const params = {
        place_id: placeId,
        fields: 'formatted_phone_number,international_phone_number,website,name',
        key: GOOGLE_API_KEY,
    };

    const { data } = await axios.get(DETAILS_URL, { params });

    if (data.status !== 'OK') {
        return null;
    }

    return data.result;
}



async function getPlacesWithContacts(address, country, limit) {
    const basePlaces = await collectPlaceIds(address, country, limit);

    // Fire Place Details calls concurrently, but cap concurrency to avoid rate limits
    const CONCURRENCY = 5;
    const enrichedResults = [];

    for (let i = 0; i < basePlaces.length; i += CONCURRENCY) {
        const batch = basePlaces.slice(i, i + CONCURRENCY);
        const detailPromises = batch.map(async (place) => {
            const details = await fetchPlaceDetails(place.place_id);
            const phoneNumberSplited = splitPhoneNumber(details?.international_phone_number);
            return {
                place_id: place.place_id,
                name: details?.name || place.name,
                formatted_address: place.formatted_address,
                rating: place.rating,
                user_ratings_total: place.user_ratings_total,
                formatted_phone_number: details?.formatted_phone_number || null,
                international_phone_number: details?.international_phone_number || null,
                contact_number: phoneNumberSplited.mobileNumber,
                country_code: phoneNumberSplited.countryCode,
                website: details?.website || null,
            };
        });

        const batchResults = await Promise.all(detailPromises);
        enrichedResults.push(...batchResults);
    }

    return {
        data: enrichedResults,
        metadata: {
            requestedLimit: limit,
            totalReturned: enrichedResults.length,
        },
    };
}

function extractComponent(components, type) {
    const match = components.find((c) => c.types.includes(type));
    return match ? { long_name: match.long_name, short_name: match.short_name } : null;
}

function parseAddressComponents(components) {
    return {
        streetNumber: extractComponent(components, 'street_number')?.long_name || null,
        route: extractComponent(components, 'route')?.long_name || null,
        neighborhood: extractComponent(components, 'neighborhood')?.long_name || null,
        sublocality: extractComponent(components, 'sublocality_level_1')?.long_name || null,
        subSublocality: extractComponent(components, 'sublocality_level_2')?.long_name || null,
        city: extractComponent(components, 'locality')?.long_name || null,
        district: extractComponent(components, 'administrative_area_level_2')?.long_name || null,
        state: extractComponent(components, 'administrative_area_level_1')?.long_name || null,
        stateCode: extractComponent(components, 'administrative_area_level_1')?.short_name || null,
        country: extractComponent(components, 'country')?.long_name || null,
        countryCode: extractComponent(components, 'country')?.short_name || null,
        postalCode: extractComponent(components, 'postal_code')?.long_name || null,
    };
}

async function fetchGeocode(address) {
    const params = { address, key: GOOGLE_API_KEY };
    const { data } = await axios.get(GEOCODE_URL, { params });

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
        throw new Error(`Geocode failed: ${data.status} - ${data.error_message || ''}`);
    }

    return data;
}

async function getGeocodeDetails(address) {
    const geoData = await fetchGeocode(address);

    const results = (geoData.results || []).map((result) => {
        const parsedComponents = parseAddressComponents(result.address_components || []);

        return {
            place_id: result.place_id,
            formatted_address: result.formatted_address,
            types: result.types,
            location_type: result.geometry?.location_type || null,
            location: {
                lat: result.geometry?.location?.lat ?? null,
                lng: result.geometry?.location?.lng ?? null,
            },
            viewport: result.geometry?.viewport || null,
            addressComponents: parsedComponents,
        };
    });

    return {
        data: results,
        metadata: {
            totalResults: results.length,
            status: geoData.status,
        },
    };
}

module.exports = {
    getPlacesWithContacts,
    getGeocodeDetails,
};