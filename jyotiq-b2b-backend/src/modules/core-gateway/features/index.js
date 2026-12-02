// Keys are the URL feature segment Core calls. `whatsapp-marketing`, not `whatsapp`: Core already serves its own
// consent-message API under /integrations/grovit/whatsapp/.
module.exports = { bookings: require('./bookings'), 'whatsapp-marketing': require('./whatsapp'), 'email-marketing': require('./email') };
