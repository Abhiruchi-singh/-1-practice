const purchasePackage = async (mobile_number,country_code,package_id,amount) => {
    const response = await fetch('https://jyotiq-api.astroraag.com/api/groovit/purchase', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({mobile_number,country_code,package_id,amount})
    });

    const data = await response.json();

    if (!response.ok) {
        const error = new Error(data?.error?.description || 'Failed to purchase flames.');
        error.statusCode = response.status;
        error.details = data;
        throw error;
    }

    return data;
};

module.exports = {
  purchasePackage
};