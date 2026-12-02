/**
 * Two-phase consent in the in-process campaign runner (migrations-017).
 * opt_in NULL must get whatsapp_consent first; the campaign template
 * only sends after GRANTED. Same semantics as v2.0/runCampaignsCron.
 */
jest.mock('../../config/db', () => ({ query: jest.fn() }));
jest.mock('../Whatsapp/whatsappServices', () => ({
    getWhatsappCredentials: jest.fn(),
    fetchTemplateStatus: jest.fn(),
    insertWhatsappLogs: jest.fn(),
}));
jest.mock('./messagingGovernance.service', () => ({
    getSettings: jest.fn(),
    isInQuietHours: jest.fn(),
    normalizeMobile: jest.fn(m => String(m).replace(/\D/g, '')),
    getCampaignSentContacts: jest.fn(),
}));
jest.mock('./messagingTierLimit.service', () => ({
    cleanupOldRows: jest.fn(),
    getBudgetForUser: jest.fn(),
    enforcementApplies: jest.fn(() => true),
    getMode: jest.fn(() => 'enforce'),
}));
jest.mock('../../utils/campaignPacing', () => ({ applySendPacing: jest.fn() }));
jest.mock('../../config/requestLogger', () => ({ logRequest: jest.fn(), logError: jest.fn() }));
jest.mock('../../controllers/MarketingWhatsappController', () => ({ executeTemplate: jest.fn() }));

const CampaignServices = require('./campaignServices');
const WhatsappServices = require('../Whatsapp/whatsappServices');
const MessagingGovernance = require('./messagingGovernance.service');
const MessagingTierLimit = require('./messagingTierLimit.service');
const { executeTemplate } = require('../../controllers/MarketingWhatsappController');
const { runActiveCampaigns } = require('./campaignRunner');

const MOBILE = '917524807719';
const campaign = {
    id: 649, campaign_name: 'Testing', userid: 'A1035',
    campaign_start: '2026-11-11', submission: '1',
    members: JSON.stringify([{ member_id: 1, name: 'Radha', mobile: MOBILE }]),
    template_id: 'testing', template_category: 'MARKETING',
    language_code: 'en', body_params: '[]', header_params: '[]'
};

function baseMocks() {
    jest.spyOn(CampaignServices, 'getActiveCampaigns').mockResolvedValue([campaign]);
    jest.spyOn(CampaignServices, 'getWhiteListedAudience').mockResolvedValue([]);
    jest.spyOn(CampaignServices, 'getOptedOutMobiles').mockResolvedValue(new Set());
    jest.spyOn(CampaignServices, 'updateActiveCampaign').mockResolvedValue();
    jest.spyOn(CampaignServices, 'getContactConsentStatus').mockResolvedValue({ opt_in: 1 });
    jest.spyOn(CampaignServices, 'getConsentAsk').mockResolvedValue(null);
    jest.spyOn(CampaignServices, 'getRecentConsentAskForMobile').mockResolvedValue(null);
    jest.spyOn(CampaignServices, 'recordConsentAsk').mockResolvedValue();
    jest.spyOn(CampaignServices, 'recordConsentAskAttempt').mockResolvedValue();
    jest.spyOn(CampaignServices, 'markConsentGrantedIfAsked').mockResolvedValue();
    jest.spyOn(CampaignServices, 'markConsentDeclinedIfAsked').mockResolvedValue();
    jest.spyOn(CampaignServices, 'markConsentExpired').mockResolvedValue();
    MessagingTierLimit.cleanupOldRows.mockResolvedValue();
    MessagingTierLimit.getBudgetForUser.mockResolvedValue(null);
    MessagingGovernance.getSettings.mockResolvedValue({});
    MessagingGovernance.isInQuietHours.mockReturnValue(false);
    MessagingGovernance.getCampaignSentContacts.mockResolvedValue(new Set());
    WhatsappServices.getWhatsappCredentials.mockResolvedValue([{ business_acc_id: 'waba1', token: 't', phone_no_id: 'p' }]);
    WhatsappServices.fetchTemplateStatus.mockResolvedValue({ status: 'APPROVED', language: 'en', category: 'UTILITY', components: [{ type: 'BODY', text: 'Hi {{1}}' }] });
    WhatsappServices.insertWhatsappLogs.mockResolvedValue();
    executeTemplate.mockResolvedValue({ responseCode: '00', response: { messages: [{ id: 'wamid.1' }] } });
}

beforeEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
    baseMocks();
});

test('opt_in = NULL sends whatsapp_consent first, campaign template deferred', async () => {
    CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: null });
    const res = await runActiveCampaigns({ dryRun: false });

    // consent template sent, campaign template NOT sent
    expect(executeTemplate).toHaveBeenCalledTimes(1);
    expect(executeTemplate).toHaveBeenCalledWith(expect.objectContaining({
        contacts: [MOBILE], templateName: 'whatsapp_consent', execute_type: 649
    }));
    // ask recorded with the wamid for webhook matching
    expect(CampaignServices.recordConsentAsk).toHaveBeenCalledWith(expect.objectContaining({
        campaignId: 649, mobile: MOBILE, consentMessageId: 'wamid.1'
    }));
    // campaign held open — not marked complete while a waiter exists
    expect(CampaignServices.updateActiveCampaign).not.toHaveBeenCalled();
    expect(res.campaigns[0].consentAsked).toBe(1);
});

test('opt_in = 1 sends the campaign template normally', async () => {
    await runActiveCampaigns({ dryRun: false });
    expect(executeTemplate).toHaveBeenCalledTimes(1);
    expect(executeTemplate).toHaveBeenCalledWith(expect.objectContaining({
        contacts: [MOBILE], templateName: 'testing'
    }));
    expect(CampaignServices.markConsentGrantedIfAsked).toHaveBeenCalledWith(649, MOBILE);
    expect(CampaignServices.updateActiveCampaign).toHaveBeenCalledWith(649, 'P');
});

test('opt_in = 0 is suppressed — nothing sent', async () => {
    CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: 0 });
    await runActiveCampaigns({ dryRun: false });
    expect(executeTemplate).not.toHaveBeenCalled();
});

test('opted-out list suppresses before the consent lookup', async () => {
    CampaignServices.getOptedOutMobiles.mockResolvedValue(new Set([MOBILE]));
    await runActiveCampaigns({ dryRun: false });
    expect(executeTemplate).not.toHaveBeenCalled();
    expect(CampaignServices.getContactConsentStatus).not.toHaveBeenCalled();
});

test('ASKED inside the wait window holds — no resend, no campaign send', async () => {
    CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: null });
    CampaignServices.getConsentAsk.mockResolvedValue({ id: 5, state: 'ASKED', age_seconds: 60, asked_at: new Date() });
    const res = await runActiveCampaigns({ dryRun: false });
    expect(executeTemplate).not.toHaveBeenCalled();
    expect(CampaignServices.recordConsentAsk).not.toHaveBeenCalled();
    expect(CampaignServices.updateActiveCampaign).not.toHaveBeenCalled();
    expect(res.campaigns[0].consentWaiting).toBe(1);
});

test('GRANTED ask falls through — campaign template sends', async () => {
    CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: null });
    CampaignServices.getConsentAsk.mockResolvedValue({ id: 5, state: 'GRANTED' });
    await runActiveCampaigns({ dryRun: false });
    expect(executeTemplate).toHaveBeenCalledWith(expect.objectContaining({ templateName: 'testing' }));
});

test('expired ASK (past wait window) never sends the campaign template', async () => {
    CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: null });
    CampaignServices.getConsentAsk.mockResolvedValue({ id: 5, state: 'ASKED', age_seconds: 90000 });
    await runActiveCampaigns({ dryRun: false });
    expect(CampaignServices.markConsentExpired).toHaveBeenCalledWith(5);
    expect(executeTemplate).not.toHaveBeenCalled();
});

test('DECLINED / ASK_FAILED asks are terminal — never sends', async () => {
    CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: null });
    for (const state of ['DECLINED', 'ASK_FAILED', 'EXPIRED']) {
        jest.clearAllMocks();
        CampaignServices.getConsentAsk.mockResolvedValue({ id: 5, state });
        await runActiveCampaigns({ dryRun: false });
        expect(executeTemplate).not.toHaveBeenCalled();
    }
});

test('missing consent table (TRACKING_UNAVAILABLE) fails closed — no sends', async () => {
    CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: null });
    CampaignServices.getConsentAsk.mockResolvedValue({ state: 'TRACKING_UNAVAILABLE', error: 'ER_NO_SUCH_TABLE' });
    await runActiveCampaigns({ dryRun: false });
    expect(executeTemplate).not.toHaveBeenCalled();
    expect(CampaignServices.recordConsentAsk).not.toHaveBeenCalled();
});

test('consent template not APPROVED persists ASK_FAILED and sends nothing', async () => {
    CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: null });
    WhatsappServices.fetchTemplateStatus
        .mockResolvedValueOnce({ status: 'APPROVED' })          // campaign template 'testing'
        .mockResolvedValueOnce({ status: 'PENDING' });          // consent template
    await runActiveCampaigns({ dryRun: false });
    expect(executeTemplate).not.toHaveBeenCalled();
    expect(CampaignServices.recordConsentAskAttempt).toHaveBeenCalledWith(649, MOBILE, 'consent template unavailable');
});

test('shared ask from another campaign dedupes — waits, does not resend', async () => {
    CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: null });
    CampaignServices.getRecentConsentAskForMobile.mockResolvedValue({ id: 9, asked_at: '2026-11-10 10:00:00' });
    await runActiveCampaigns({ dryRun: false });
    expect(executeTemplate).not.toHaveBeenCalled();
    expect(CampaignServices.recordConsentAsk).toHaveBeenCalledWith(expect.objectContaining({
        campaignId: 649, mobile: MOBILE, askedAt: '2026-11-10 10:00:00'
    }));
});

test('consent lookup error fails closed — contact skipped, not sent', async () => {
    CampaignServices.getContactConsentStatus.mockRejectedValue(new Error('db down'));
    await runActiveCampaigns({ dryRun: false });
    expect(executeTemplate).not.toHaveBeenCalled();
});

test('consent send carries consentAsk flag — never counts as a campaign send', async () => {
    // If executeTemplate logged the consent send in aks_frequency_send_log,
    // the next tick's sentContacts dedup would skip this contact forever —
    // even after they approve. The flag is what prevents that write.
    CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: null });
    await runActiveCampaigns({ dryRun: false });
    expect(executeTemplate).toHaveBeenCalledWith(expect.objectContaining({
        templateName: 'whatsapp_consent', consentAsk: true, execute_type: 649
    }));
});

test('approved consent: next run sends the campaign template', async () => {
    // Run 1: opt_in NULL -> consent ask goes out, campaign held
    CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: null });
    await runActiveCampaigns({ dryRun: false });
    expect(executeTemplate).toHaveBeenCalledWith(expect.objectContaining({
        templateName: 'whatsapp_consent', consentAsk: true
    }));

    // Contact approves between runs: opt_in -> 1, ask flipped to GRANTED
    jest.clearAllMocks();
    CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: 1 });
    CampaignServices.getConsentAsk.mockResolvedValue({ id: 5, state: 'GRANTED' });
    await runActiveCampaigns({ dryRun: false });
    expect(executeTemplate).toHaveBeenCalledTimes(1);
    expect(executeTemplate).toHaveBeenCalledWith(expect.objectContaining({
        contacts: [MOBILE], templateName: 'testing'
    }));
    expect(CampaignServices.markConsentGrantedIfAsked).toHaveBeenCalledWith(649, MOBILE);
    expect(CampaignServices.updateActiveCampaign).toHaveBeenCalledWith(649, 'P');
});
