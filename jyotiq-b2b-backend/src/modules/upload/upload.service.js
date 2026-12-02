
const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const cdnService = require('../../integrations/cdn/cdn.service');
const uploadRepository = require('./upload.repository');

const uploadFile = async (payload) => {
    let cdnResponse;

    if (payload.file_type === 'image') {
        cdnResponse = await cdnService.uploadImage({ image: payload.file_data });

    } else if (payload.file_type === 'excel' || payload.file_type === 'pdf') {
        cdnResponse = await cdnService.uploadFile({
            file: payload.file_data,
            fileName: payload.file_type === 'excel' ? 'excel.xlsx' : 'pdf.pdf'
        });

    } else if (payload.file_type === 'video') {
        cdnResponse = await cdnService.uploadFile({
            file: payload.file_data,
            fileName: 'video.mp4'
        });

    } else {
        throw new AppError('Invalid file type', 400, '01');
    }

    if (!cdnResponse?.status) {
        throw new AppError('CDN upload failed', 500, '02');
    }

    console.log(cdnResponse);
    

    // Persist the uploaded media record
    const savedMedia = await uploadRepository.saveMedia({
        tenant_id:     payload.tenantId || 1, 
        file_name:     cdnResponse.file_name,
        original_name: cdnResponse.original_name,
        url:           cdnResponse.url,
        file_type:     cdnResponse.type,          // normalised type from CDN
        size_bytes:    cdnResponse.size_bytes,
        uploaded_by:   payload.uploaded_by ?? null
    });

    return cdnResponse;
};

const getAllMedia = async ({ tenantId, file_type = null, page = 1, limit = 50 }) => {
    const offset = (page - 1) * limit;
    return uploadRepository.getAllMedia({ tenant_id : tenantId , file_type, limit, offset });
};

module.exports = { uploadFile, getAllMedia };
