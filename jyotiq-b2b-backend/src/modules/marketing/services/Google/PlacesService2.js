const axios = require('axios');
const crypto = require('crypto');
const { parsePhoneNumber } = require('libphonenumber-js');
const db = require('../../config/db');

const GOOGLE_API_KEY = process.env.GOOGLE_MAPS_API_KEY;
const TEXT_SEARCH_URL = 'https://maps.googleapis.com/maps/api/place/textsearch/json';
const DETAILS_URL = 'https://maps.googleapis.com/maps/api/place/details/json';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function generateSearchKey({ query, country, radius, entity }) {
    return crypto
        .createHash('md5')
        .update(`${query}|${country}|${radius || 0}|${entity || ''}`)
        .digest('hex');
}

function splitPhoneNumber(internationalPhoneNumber) {
    if (!internationalPhoneNumber) {
        return { countryCode: null, mobileNumber: null };
    }

    try {
        const phoneNumber = parsePhoneNumber(internationalPhoneNumber);
        return {
            countryCode: phoneNumber.countryCallingCode,
            mobileNumber: phoneNumber.nationalNumber,
        };
    } catch (error) {
        return { countryCode: null, mobileNumber: null };
    }
}

async function callProcedure(name, params = []) {
    const placeholders = params.map(() => '?').join(',');
    const [rows] = await db.query(`CALL ${name}(${placeholders})`, params);
    return rows;
}

async function fetchTextSearchPage(query, region, pageToken = null) {
    const maxRetry = pageToken ? 6 : 1;
    let attempt = 0;

    while (attempt < maxRetry) {
        const params = pageToken
            ? { pagetoken: pageToken, key: GOOGLE_API_KEY }
            : { query, region, key: GOOGLE_API_KEY };

        const { data } = await axios.get(TEXT_SEARCH_URL, { params });

        if (data.status === 'OK' || data.status === 'ZERO_RESULTS') {
            return data;
        }

        if (pageToken && data.status === 'INVALID_REQUEST') {
            attempt += 1;
            if (attempt >= maxRetry) {
                throw new Error(`Places TextSearch failed after ${attempt} retries: ${data.status} - ${data.error_message || ''}`);
            }
            await sleep(2000);
            continue;
        }

        throw new Error(`Places TextSearch failed: ${data.status} - ${data.error_message || ''}`);
    }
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

async function createOrGetSearchMaster({
    searchKey,
    query,
    country,
    entity,
    address,
    radius,
    userId
}) {
    const rows = await callProcedure('spCreateOrGetPlacesSearch', [
        searchKey,
        query,
        country,
        entity,
        address,
        radius || 0,
        userId || 0
    ]);

    return rows[0][0];
}

async function insertPlaceRow(searchMasterId, place, resultPageNo, sortOrder) {
    await callProcedure('spInsertPlacesResult', [
        searchMasterId,
        place.place_id,
        place.name || null,
        place.formatted_address || null,
        place.rating || null,
        place.user_ratings_total || null,
        resultPageNo,
        sortOrder
    ]);
}

async function markSearchSyncCompleted(searchMasterId, totalResultsFound) {
    await callProcedure('spMarkSearchSyncCompleted', [
        searchMasterId,
        totalResultsFound
    ]);
}

async function getPagedRows(searchMasterId, pageIndex, pageSize) {
    const rows = await callProcedure('spGetPlacesResultsPaged', [
        searchMasterId,
        pageIndex,
        pageSize
    ]);

    return {
        data: rows[0] || [],
        totalRecords: rows[1]?.[0]?.totalRecords || 0,
        totalDetailsFetched: rows[1]?.[0]?.totalDetailsFetched || 0
    };
}

async function updatePlaceDetails(searchMasterId, googlePlaceId, details) {
    const split = splitPhoneNumber(details?.international_phone_number);

    await callProcedure('spUpdatePlacesDetails', [
        searchMasterId,
        googlePlaceId,
        details?.formatted_phone_number || null,
        details?.international_phone_number || null,
        split.mobileNumber || null,
        split.countryCode || null,
        details?.website || null,
        details?.name || null
    ]);
}

async function syncAllPlacesResults(searchMaster, query, country) {
    if (Number(searchMaster.all_results_synced) === 1) {
        return;
    }

    let pageToken = null;
    let pageNo = 1;
    let globalSortOrder = 0;
    let totalInserted = 0;

    do {
        const googlePage = await fetchTextSearchPage(query, country, pageToken);
        const results = googlePage.results || [];

        for (const place of results) {
            globalSortOrder += 1;
            await insertPlaceRow(searchMaster.id, place, pageNo, globalSortOrder);
            totalInserted += 1;
        }

        pageToken = googlePage.next_page_token || null;
        pageNo += 1;
    } while (pageToken);

    await markSearchSyncCompleted(searchMaster.id, totalInserted);
}

async function populatePageDetails(searchMasterId, rows) {
    for (const row of rows) {
        if (Number(row.details_fetched) === 1) continue;

        const details = await fetchPlaceDetails(row.google_place_id);
        if (!details) continue;

        await updatePlaceDetails(searchMasterId, row.google_place_id, details);
    }
}

async function getPlacesWithContactsPaged({
    address,
    query,
    country,
    entity,
    radius,
    pageIndex,
    pageSize,
    userId
}) {
    const searchKey = generateSearchKey({ query, country, radius, entity });

    const searchMaster = await createOrGetSearchMaster({
        searchKey,
        query,
        country,
        entity,
        address,
        radius,
        userId
    });

    await syncAllPlacesResults(searchMaster, query, country);

    let pagedRows = await getPagedRows(searchMaster.id, pageIndex, pageSize);

    await populatePageDetails(searchMaster.id, pagedRows.data);

    pagedRows = await getPagedRows(searchMaster.id, pageIndex, pageSize);

    return {
        data: pagedRows.data,
        metadata: {
            searchMasterId: searchMaster.id,
            searchKey,
            pageIndex,
            pageSize,
            totalRecords: pagedRows.totalRecords,
            totalDetailsFetched: pagedRows.totalDetailsFetched,
            hasMore: (pageIndex * pageSize) < pagedRows.totalRecords
        }
    };
}

module.exports = {
    getPlacesWithContactsPaged
};