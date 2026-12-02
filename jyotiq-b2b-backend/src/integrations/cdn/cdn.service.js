const uploadImage = async ({ image }) => {
    const response = await fetch('https://grovit.ai/api/v1/uploadImage.php', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            "image": image
        })
    });

    const data = await response.json();

    if (!response.ok) {
        const error = new Error(data?.error?.description || 'CDN Service Failed.');
        error.statusCode = response.status;
        error.details = data;
        throw error;
    }

    return data;
};

const uploadFile = async ({ file, fileName }) => {
    const response = await fetch('https://grovit.ai/api/v1/uploadFile.php', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            "file": file,
            "file_name": fileName
        })
    });

    const data = await response.json();

    if (!response.ok) {
        const error = new Error(data?.error?.description || 'CDN Service Failed.');
        error.statusCode = response.status;
        error.details = data;
        throw error;
    }

    return data;
};

const generateQr = async ({ text }) => {
    const response = await fetch('https://grovit.ai/api/v1/generateQr.php', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            "text": text
        })
    });

    const data = await response.json();

    if (!response.ok) {
        const error = new Error(data?.error?.description || 'CDN Service Failed.');
        error.statusCode = response.status;
        error.details = data;
        throw error;
    }

    return data;
};

module.exports = {
    uploadImage,
    uploadFile,
    generateQr
};