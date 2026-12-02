const crypto = require('crypto');
const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const qrRepository = require('./qr-codes.repository');
const catalogRepository = require('../product-catalog/catalog.repository');
const cdnService = require('../../integrations/cdn/cdn.service');
const prmotoService = require('../../integrations/products/prmoto.service');

const buildTargetValue = (payload) => {
    if (payload.qrType === 'WHATSAPP') {
        if (!payload.whatsappNumber) {
            throw new AppError('whatsappNumber is required for WHATSAPP QR.', 400, '01');
        }
        return `https://wa.me/${payload.whatsappNumber}`;
    }

    if (payload.qrType === 'CATALOG') {
        if (!payload.marketingId) {
            throw new AppError('marketingId is required for CATALOG QR.', 400, '01');
        }
        return `https://catalog.grovit.ai/generic?userid=${payload.marketingId}`;
    }

    if (payload.qrType === 'PAYMENT' || payload.qrType === 'CUSTOM') {
        if (!payload.targetValue) {
            throw new AppError('targetValue is required for PAYMENT/CUSTOM QR.', 400, '01');
        }
        return payload.targetValue;
    }

    throw new AppError('Invalid qrType.', 400, '01');
};

const createQrCode = async (payload, currentUser, meta) => {
    return withTransaction(async (connection) => {
        if (!payload.tenantId) {
            throw new AppError('tenantId is required.', 400, '01');
        }

        if (!payload.qrType) {
            throw new AppError('qrType is required.', 400, '01');
        }

        if (!payload.startDateTime || !payload.endDateTime) {
            throw new AppError('startDateTime and endDateTime are required.', 400, '01');
        }

        const startDateTime = new Date(payload.startDateTime);
        const endDateTime = new Date(payload.endDateTime);

        if (Number.isNaN(startDateTime.getTime()) || Number.isNaN(endDateTime.getTime())) {
            throw new AppError('Invalid startDateTime or endDateTime.', 400, '01');
        }

        if (endDateTime <= startDateTime) {
            throw new AppError('endDateTime must be greater than startDateTime.', 400, '01');
        }

        const targetValue = buildTargetValue(payload);
        const qrToken = crypto.randomBytes(24).toString('hex');

        const scanBaseUrl =
            process.env.QR_SCAN_BASE_URL ||
            'https://grovit.ai/api/v1/qr.php';

        const qrLink = `${scanBaseUrl}?token=${qrToken}`;

        const qrResponse = await cdnService.generateQr({ text: qrLink });

        const created = await qrRepository.createQrCode(
            {
                tenantId: payload.tenantId,
                qrCode: qrResponse.url,
                qrToken,
                qrType: payload.qrType,
                sourceValue: payload.sourceValue || 'API',
                targetValue,
                qrLink,
                startDateTime: toMysqlDateTime(payload.startDateTime),
                endDateTime: toMysqlDateTime(payload.endDateTime),
                createdBy: currentUser?.id || payload.tenantId
            },
            connection
        );

        return created;
    });
};

const toMysqlDateTime = (value) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        throw new AppError('Invalid datetime value.', 400, '01');
    }

    return date.toISOString().slice(0, 19).replace('T', ' ');
};

const getTenantQrCodes = async (tenantId, qrType) => {
    const qrCodes = await qrRepository.getTenantQrCodes(tenantId, qrType);

    if (!qrCodes) {
        throw new AppError('QR codes not found.', 404, '04');
    }

    return qrCodes;
};

const extendQrValidity = async (qrId, payload, currentUser) => {
    return withTransaction(async (connection) => {
        if (!payload.endDateTime) {
            throw new AppError('endDateTime is required.', 400, '01');
        }

        const qr = await qrRepository.getQrCodeById(qrId, connection);

        if (!qr) {
            throw new AppError('QR code not found.', 404, '04');
        }

        const newEndDateTime = new Date(payload.endDateTime);
        if (Number.isNaN(newEndDateTime.getTime())) {
            throw new AppError('Invalid endDateTime.', 400, '01');
        }

        const currentEnd = new Date(qr.end_datetime || qr.endDateTime);
        if (newEndDateTime <= currentEnd) {
            throw new AppError('New endDateTime must be greater than current endDateTime.', 400, '01');
        }

        const updated = await qrRepository.extendQrValidity(
            qrId,
            payload.endDateTime,
            currentUser?.id || null,
            connection
        );

        return updated;
    });
};

const validateQrScan = async (qrToken, meta = {}) => {
    const qr = await qrRepository.getQrCodeByToken(qrToken);

    if (!qr) {
        throw new AppError('QR code not found.', 404, '04');
    }

    if (qr.status !== 'ACTIVE') {
        return {
            validationStatus: 'INACTIVE',
            responseCode: '02',
            responseMessage: 'QR is inactive.',
            qrId: qr.id
        };
    }

    const now = new Date();
    const start = new Date(qr.start_datetime);
    const end = new Date(qr.end_datetime);

    if (now < start) {
        return {
            validationStatus: 'UPCOMING',
            responseCode: '03',
            responseMessage: 'QR is not active yet.',
            qrId: qr.id,
            validFrom: qr.start_datetime,
            validTo: qr.end_datetime
        };
    }

    if (now > end) {
        return {
            validationStatus: 'EXPIRED',
            responseCode: '04',
            responseMessage: 'QR expired.',
            qrId: qr.id,
            validFrom: qr.start_datetime,
            validTo: qr.end_datetime
        };
    }

    await qrRepository.markQrScan(qr.id);

    return {
        validationStatus: 'VALID',
        responseCode: '00',
        responseMessage: 'QR is valid.',
        qrId: qr.id,
        qrType: qr.qr_type,
        qrLink: qr.qr_link,
        targetValue: qr.target_value,
        validFrom: qr.start_datetime,
        validTo: qr.end_datetime,
        action: {
            type: 'REDIRECT',
            url: qr.target_value
        }
    };
};

const sendQR = async (payload) => {

    const reviewConfig = await catalogRepository.getBookingCommunicationConfig(payload.tenantId, "send_qr");

    if (!reviewConfig) {
        throw new AppError('Create Template for QR Send.', 404, '04');
    } else {
        const whatsappResponse = await prmotoService.executeTemplate({
            token: "",
            userid: reviewConfig.user_id,
            secret: "N",
            templateName: reviewConfig.template_name,
            templateID: reviewConfig.template_id,
            languageCode: "en",
            messaging_product: 'whatsapp',
            contacts: [payload.mobileNumber],
            headerParams: [payload.qrUrl],
            bodyParams: [],
            type: 'template',
            execute_type: 1
        });

        return whatsappResponse;
    }

}

module.exports = {
    createQrCode,
    getTenantQrCodes,
    extendQrValidity,
    validateQrScan,
    sendQR
};