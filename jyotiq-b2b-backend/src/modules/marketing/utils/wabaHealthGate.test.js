jest.mock('./whatsappUtils', () => ({
    whatsappApiGet: jest.fn()
}));
jest.mock('./commonFunction', () => ({
    writeLog: jest.fn()
}));

const whatsappUtils = require('./whatsappUtils');
const wabaHealthGate = require('./wabaHealthGate');

const PHONE_NO_ID = '104928172635412';
const TOKEN = 'meta-test-bearer-token';

function metaHealthPayload(overrides = {}) {
    return JSON.stringify({
        id: PHONE_NO_ID,
        display_phone_number: '+911234567890',
        verified_name: 'Test Business',
        quality_rating: 'GREEN',
        name_status: 'APPROVED',
        status: 'CONNECTED',
        code_verification_status: 'VERIFIED',
        ...overrides
    });
}

beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.WA_HEALTH_GATE;
});

describe('wabaHealthGate.evaluateHealth', () => {
    test('passes a healthy CONNECTED number', () => {
        const result = wabaHealthGate.evaluateHealth({
            id: PHONE_NO_ID,
            quality_rating: 'GREEN',
            name_status: 'APPROVED',
            status: 'CONNECTED'
        });
        expect(result.verdict).toBe('PASS');
        expect(result.failures).toHaveLength(0);
    });

    test('fails on RED quality rating', () => {
        const result = wabaHealthGate.evaluateHealth({
            id: PHONE_NO_ID,
            quality_rating: 'RED',
            name_status: 'APPROVED',
            status: 'CONNECTED'
        });
        expect(result.verdict).toBe('FAIL');
        expect(result.failures.join(' ')).toContain('RED');
    });

    test('fails on terminal phone statuses', () => {
        for (const status of ['BANNED', 'RESTRICTED', 'FLAGGED', 'DELETED', 'MIGRATED']) {
            const result = wabaHealthGate.evaluateHealth({
                id: PHONE_NO_ID,
                quality_rating: 'GREEN',
                name_status: 'APPROVED',
                status
            });
            expect(result.verdict).toBe('FAIL');
        }
    });

    test('fails on DECLINED or EXPIRED name status', () => {
        for (const nameStatus of ['DECLINED', 'EXPIRED']) {
            const result = wabaHealthGate.evaluateHealth({
                id: PHONE_NO_ID,
                quality_rating: 'GREEN',
                name_status: nameStatus,
                status: 'CONNECTED'
            });
            expect(result.verdict).toBe('FAIL');
        }
    });

    test('warns (does not fail) on transitional states for fresh signups', () => {
        const result = wabaHealthGate.evaluateHealth({
            id: PHONE_NO_ID,
            quality_rating: 'GREEN',
            name_status: 'PENDING_REVIEW',
            status: 'PENDING'
        });
        expect(result.verdict).toBe('WARN');
        expect(result.failures).toHaveLength(0);
        expect(result.warnings.length).toBeGreaterThan(0);
    });

    test('returns INCONCLUSIVE on empty or unparseable Meta data', () => {
        for (const bad of [null, undefined, {}, 'N']) {
            const result = wabaHealthGate.evaluateHealth(bad);
            expect(result.verdict).toBe('INCONCLUSIVE');
        }
    });
});

describe('wabaHealthGate.checkOnboardingHealth', () => {
    test('skips when phoneNoId or token missing', async () => {
        const result = await wabaHealthGate.checkOnboardingHealth({});
        expect(result.allow).toBe(true);
        expect(result.verdict).toBe('SKIPPED');
        expect(whatsappUtils.whatsappApiGet).not.toHaveBeenCalled();
    });

    test('log_only mode (default) allows even a FAIL verdict', async () => {
        whatsappUtils.whatsappApiGet.mockResolvedValueOnce(
            metaHealthPayload({ quality_rating: 'RED' })
        );
        const result = await wabaHealthGate.checkOnboardingHealth({
            phoneNoId: PHONE_NO_ID,
            token: TOKEN
        });
        expect(result.mode).toBe('log_only');
        expect(result.verdict).toBe('FAIL');
        expect(result.allow).toBe(true);
    });

    test('enforce mode blocks on FAIL verdict', async () => {
        process.env.WA_HEALTH_GATE = 'enforce';
        whatsappUtils.whatsappApiGet.mockResolvedValueOnce(
            metaHealthPayload({ status: 'BANNED' })
        );
        const result = await wabaHealthGate.checkOnboardingHealth({
            phoneNoId: PHONE_NO_ID,
            token: TOKEN
        });
        expect(result.allow).toBe(false);
        expect(result.message).toContain('BANNED');
    });

    test('enforce mode still allows PASS verdict', async () => {
        process.env.WA_HEALTH_GATE = 'enforce';
        whatsappUtils.whatsappApiGet.mockResolvedValueOnce(metaHealthPayload());
        const result = await wabaHealthGate.checkOnboardingHealth({
            phoneNoId: PHONE_NO_ID,
            token: TOKEN
        });
        expect(result.allow).toBe(true);
        expect(result.verdict).toBe('PASS');
    });

    test('enforce mode allows when Meta check is inconclusive', async () => {
        process.env.WA_HEALTH_GATE = 'enforce';
        whatsappUtils.whatsappApiGet.mockResolvedValueOnce('N');
        const result = await wabaHealthGate.checkOnboardingHealth({
            phoneNoId: PHONE_NO_ID,
            token: TOKEN
        });
        expect(result.allow).toBe(true);
        expect(result.verdict).toBe('INCONCLUSIVE');
    });
});
