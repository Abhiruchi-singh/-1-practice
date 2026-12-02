
const express = require('express');
const router = express.Router();
const UserServices = require('../services/User/userServices');
const RbacAuthServices = require('../services/Auth/rbacAuthServices');
const { sendSMSAirtel, sendEmailSendGrid, postMethod, postMethod2 } = require('../utils/utilFunction');
const { ssoRegistration } = require('../utils/ssoUtils');
const { assignPlanToCustomer } = require('../utils/getLagoUtility');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requireEntitlement = require('../config/requireEntitlement');
const requestLogger = require('../config/requestLogger');
const requireUsageLimit = require('../config/requireUsageLimit');
const SubscriptionAddonService = require('../services/Pricing/subscriptionAddonService');
const EmailService = require('../services/Email/emailService');

const CONTROLLER_NAME = 'MarketingUserController';

router.post('/ssoLogin', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Login Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const b = req.body;
        const reqBody = { product: b.product, tokens: [b.token] };
        const jsonResponse = await postMethod2('https://auth.prmoto.com/api/Auth/oAuth', '', JSON.stringify(reqBody));
        requestLogger.logRequest(CONTROLLER_NAME, 'ssoLogin-oAuth', userId, ipAddress, jsonResponse);
        let apiResponse;
        try { apiResponse = JSON.parse(jsonResponse); } catch (_) { return res.status(200).json(response); }
        if (apiResponse.status === '00') {
            const profile = apiResponse.data[0];
            const spRes = await UserServices.ssoLogin(profile, b.token);
            requestLogger.logRequest(CONTROLLER_NAME, 'ssoLogin-sp', userId, ipAddress, spRes);
            if (spRes.length > 0) {
                const obj = spRes[0];
                if (obj.Id && obj.Id.includes('Y')) {
                    const message = obj.Id.split('|')[1] + ' SUCCESS';
                    response.responseCode = '00';
                    response.responseMessage = message;

                    // --- RBAC Sync + JWT Token Generation ---
                    try {
                        // Use the legacy userid from SP response (e.g. "A1001") as the client code,
                        // NOT the SSO parentAccountId (e.g. "0100-0091-0000-0001").
                        // This ensures JWT client_id matches req.body.userid for requireSameTenant.
                        const rbacUser = await RbacAuthServices.ssoSyncUser(
                            profile.user_email,
                            profile.user_phone || null,
                            profile.user_name || null,
                            profile.parentAccountId
                        );
                        rbacUser.client_code = obj.userid;
                        requestLogger.logRequest(CONTROLLER_NAME, 'ssoLogin-rbacSync', userId, ipAddress, rbacUser);

                        const accessToken = RbacAuthServices.generateAccessToken(rbacUser);
                        const refreshToken = await RbacAuthServices.generateRefreshToken(rbacUser);

                        response.response = {
                            ...obj,
                            accessToken,
                            refreshToken,
                            user: {
                                id: rbacUser.id,
                                email: rbacUser.email,
                                userType: rbacUser.user_type,
                                clientId: rbacUser.client_code,
                                role: rbacUser.role,
                                permissions: rbacUser.permissions,
                                subscriptionTier: rbacUser.subscription_tier
                            }
                        };
                    } catch (rbacError) {
                        // RBAC sync failed — still return legacy success but log the error
                        requestLogger.logError(CONTROLLER_NAME, 'ssoLogin-rbacSync', userId, ipAddress, rbacError);
                        response.response = obj;
                    }
                }
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'ssoLogin', userId, ipAddress, error);
        response.responseMessage = "Server Error";
        response.response = error;
        return res.status(200).json(response);
    }
});

router.post('/v1.0/register', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Login Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;

        const { parentId, mobile, email, userName, countryCode, parentAccountId } = req.body;
        const spRes = await UserServices.register({ parentId, mobile, email, userName, countryCode, parentAccountId });
        requestLogger.logRequest(CONTROLLER_NAME, 'register-sp', userId, ipAddress, spRes);
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Message == "SUCCESS") {
                const message = obj.Id;
                response.responseCode = '00';
                response.responseMessage = message;

                // --- RBAC Sync + JWT Token Generation ---
                try {
                    // Use the legacy userid from SP response (e.g. "A1001") as the client code,
                    // NOT the SSO parentAccountId (e.g. "0100-0091-0000-0001").
                    // This ensures JWT client_id matches req.body.userid for requireSameTenant.

                    const rbacUser = await RbacAuthServices.ssoSyncUser(
                        profile.user_email,
                        profile.user_phone || null,
                        profile.user_name || null,
                        profile.parentAccountId
                    );
                    rbacUser.client_code = obj.userid;
                    requestLogger.logRequest(CONTROLLER_NAME, 'ssoLogin-rbacSync', userId, ipAddress, rbacUser);

                    const accessToken = RbacAuthServices.generateAccessToken(rbacUser);
                    const refreshToken = await RbacAuthServices.generateRefreshToken(rbacUser);

                    response.response = {
                        ...obj,
                        accessToken,
                        refreshToken,
                        user: {
                            id: rbacUser.id,
                            email: rbacUser.email,
                            userType: rbacUser.user_type,
                            clientId: rbacUser.client_code,
                            role: rbacUser.role,
                            permissions: rbacUser.permissions,
                            subscriptionTier: rbacUser.subscription_tier
                        }
                    };
                } catch (rbacError) {
                    // RBAC sync failed — still return legacy success but log the error
                    requestLogger.logError(CONTROLLER_NAME, 'ssoLogin-rbacSync', userId, ipAddress, rbacError);
                    response.response = obj;
                }
            } else {
                const message = obj.Id;
                response.responseCode = '01';
                response.responseMessage = message;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'ssoLogin', userId, ipAddress, error);
        response.responseMessage = "Server Error";
        response.response = error;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Business Onboarding Form Submission (PUBLIC ROUTE)
// =============================================================================

/**
 * POST /v1.0/submitOnboardingForm
 * Body: BusinessOnboardingFormData
 * Exact conversion of C# submitOnboardingFormV1
 */
router.post('/v1.0/submitOnboardingForm', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Conversation Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'submitOnboardingForm', userId, ipAddress, req.body);

        const spResObj = await UserServices.addBusinessOnboardingForm(req.body);

        if (spResObj.length > 0) {
            const spResObj1 = spResObj[0];

            if (spResObj1.Id === 'Y') {
                response.responseCode = '00';

                // Send confirmation email (fire-and-forget — must not affect API response)
                try {
                    if (req.body.email) {
                        await EmailService.sendOnboardingConfirmationEmail(req.body.email, req.body.contactName);
                        requestLogger.logRequest(controllerName, 'submitOnboardingForm-email', userId, ipAddress, { to: req.body.email, status: 'sent' });
                    }
                } catch (emailError) {
                    requestLogger.logError(controllerName, 'submitOnboardingForm-email', userId, ipAddress, emailError);
                }
            }

            response.responseMessage = spResObj1.Message || spResObj1.Extra || "Submission Failed (Error from Database)";
        }

        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(controllerName, 'submitOnboardingForm', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// User Registration (PUBLIC ROUTE)
// =============================================================================

/**
 * POST /v1.0/userRegistration
 * Body: { firstName, lastName, password, mobileNo, emailId, dob, gender, countryCode }
 * Exact conversion of C# userRegistrationV1
 * Flow: SSO register → oAuth token verify → ssoLogin SP → startTrialPlan SP
 */
router.post('/v1.0/userRegistration', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Registration Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'userRegistration', userId, ipAddress, req.body);

        const { firstName, lastName, password, mobileNo, emailId, dob, gender, countryCode } = req.body;

        // Step 1: SSO Registration
        const ssoRes = await ssoRegistration(firstName, lastName, password, mobileNo, emailId, dob, gender, countryCode);

        // Log the full raw SSO response
        requestLogger.logRequest(controllerName, 'userRegistration-ssoRawResponse', userId, ipAddress, ssoRes);

        // SSO API returns lowercase keys (status, message, data) not PascalCase
        const ssoStatus = ssoRes.Status || ssoRes.status;
        const ssoMessage = ssoRes.Message || ssoRes.message;
        const ssoData = ssoRes.Data || ssoRes.data;

        if (ssoStatus === '00') {
            // Step 2: Verify token via oAuth endpoint
            const requestUrl = 'https://auth.prmoto.com/api/Auth/oAuth';
            const reqBody = {
                product: 'Prmoto',
                tokens: [ssoData.Extra || ssoData.extra]
            };

            const jsonResponse = await postMethod2(requestUrl, '', JSON.stringify(reqBody));

            requestLogger.logRequest(controllerName, 'userRegistration-oAuth', userId, ipAddress, jsonResponse);

            let apiResponse;
            try {
                apiResponse = JSON.parse(jsonResponse);
            } catch (_) {
                return res.status(200).json(response);
            }

            const oAuthStatus = apiResponse.Status || apiResponse.status;
            const oAuthData = apiResponse.Data || apiResponse.data;

            if (oAuthStatus === '00') {
                const profile = oAuthData[0];

                // Step 3: SSO Login via stored procedure
                const ssoToken = ssoData.Extra || ssoData.extra;
                const spResObj2 = await UserServices.ssoLogin(profile, ssoToken);

                requestLogger.logRequest(controllerName, 'userRegistration-ssoLogin', userId, ipAddress, spResObj2);

                if (spResObj2.length > 0) {
                    const spResObj1 = spResObj2[0];

                    if (spResObj1.Id && spResObj1.Id.includes('Y')) {
                        const message = spResObj1.Id.split('|')[1] + ' SUCCESS';
                        response.responseCode = '00';
                        response.responseMessage = message;
                        response.response = spResObj1;

                        // Step 4: Start trial plan (fire-and-forget)
                        try {
                            await UserServices.startTrialPlan(spResObj1.userid);
                        } catch (trialError) {
                            requestLogger.logError(controllerName, 'userRegistration-startTrialPlan', userId, ipAddress, trialError);
                        }
                    }
                }
            }
        } else {
            response.responseCode = '02';
            response.responseMessage = ssoMessage || 'SSO Registration failed';
        }

        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(controllerName, 'userRegistration', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// Auth Middleware — attaches req.userId, req.userName, req.clientId, req.ipAddress
router.use(jwtAuth);
router.use(requireSameTenant);


router.post('/getAccountDetails', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Details Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getAccountDetails', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.getAccountDetails(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Account Details Fetched';
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getAccountDetails', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


router.post('/updateAccountDetails', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateAccountDetails', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const b = req.body;
        const spResObj = await UserServices.updateAccountDetails(b.userid, b.firstName, b.lastName, b.emailId, b.mobileNumber, b.businessName, b.businessType, b.address, b.city, b.state, b.pincode, b.country);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateAccountDetails', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


router.post('/changePassword', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Change Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'changePassword', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.changePassword(req.body.userid, req.body.oldPassword, req.body.newPassword);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'changePassword', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


router.post('/updateProfilePhoto', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateProfilePhoto', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.updateProfilePhoto(req.body.userid, req.body.photoUrl);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateProfilePhoto', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Role Management
// =============================================================================

/**
 * POST /getRoles
 * Body: { userid }
 */
router.post('/getRoles', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Roles Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getRoles', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.getRoles(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Roles Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getRoles', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /addRole
 * Body: { userid, roleName, permissions }
 */
router.post('/addRole', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Add Role Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'addRole', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.addRole(req.body.userid, req.body.roleName, req.body.permissions);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addRole', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /updateRole
 * Body: { userid, roleId, roleName, permissions }
 */
router.post('/updateRole', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Update Role Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateRole', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.updateRole(req.body.userid, req.body.roleId, req.body.roleName, req.body.permissions);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateRole', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteRole
 * Body: { userid, roleId }
 */
router.post('/deleteRole', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Delete Role Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'deleteRole', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.deleteRole(req.body.userid, req.body.roleId);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'deleteRole', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Team Management
// =============================================================================

/**
 * POST /getTeamMembers
 * Body: { userid }
 */
router.post('/getTeamMembers', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Team Members Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(controllerName, 'getTeamMembers', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        // Look up the RBAC client by legacy client_code
        const client = await RbacAuthServices.getClientByCode(req.body.userid);
        if (!client) {
            response.responseMessage = 'Client not found';
            return res.status(200).json(response);
        }

        const members = await RbacAuthServices.getStaffMembers(client.id);
        response.responseCode = '00';
        response.responseMessage = 'Team Members Fetched';
        response.response = members;

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getTeamMembers', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /addTeamMember
 * Body: { userid, emailId, password, roleId }
 * Adds a new RBAC staff member to the client's organization.
 * Note: Postpaid billing is handled by /api/Auth/add-staff (canonical endpoint).
 */
router.post('/addTeamMember', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Add Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(controllerName, 'addTeamMember', userId, ipAddress, req.body);

        const b = req.body;
        if (!b || !b.userid || !b.emailId || !b.password || !b.roleId) {
            response.responseMessage = 'Invalid request: userid, emailId, password and roleId are required';
            return res.status(200).json(response);
        }

        // Look up the RBAC client by legacy client_code (userid in body)
        const client = await RbacAuthServices.getClientByCode(b.userid);
        if (!client) {
            response.responseMessage = 'Client not found';
            return res.status(200).json(response);
        }

        const newMember = await RbacAuthServices.addStaffMember(client.id, b.emailId, b.password, b.roleId);

        response.responseCode = '00';
        response.responseMessage = 'Team Member Added Successfully';
        response.response = newMember;

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addTeamMember', userId, ipAddress, error);
        response.responseMessage = error.message || 'Add Failed';
        return res.status(200).json(response);
    }
});



/**
 * POST /updateTeamMember
 * Body: { userid, memberId, firstName, lastName, emailId, mobileNumber, roleId }
 */
router.post('/updateTeamMember', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateTeamMember', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const b = req.body;
        const spResObj = await UserServices.updateTeamMember(b.userid, b.memberId, b.firstName, b.lastName, b.emailId, b.mobileNumber, b.roleId);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateTeamMember', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteTeamMember
 * Body: { userid, memberId }
 */
router.post('/deleteTeamMember', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Delete Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'deleteTeamMember', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.deleteTeamMember(req.body.userid, req.body.memberId);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'deleteTeamMember', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Organization Details
// =============================================================================

/**
 * POST /getOrganizationDetails
 * Body: { userid }
 */
router.post('/getOrganizationDetails', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Organization Details Not Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getOrganizationDetails', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.getOrganizationDetails(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Organization Details Fetched';
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrganizationDetails', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /updateOrganizationDetails
 * Body: { userid, orgName, orgType, orgAddress, orgCity, orgState, orgPincode, orgCountry, orgLogo, orgWebsite, orgGst }
 */
router.post('/updateOrganizationDetails', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateOrganizationDetails', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const b = req.body;
        const spResObj = await UserServices.updateOrganizationDetails(b.userid, b.orgName, b.orgType, b.orgAddress, b.orgCity, b.orgState, b.orgPincode, b.orgCountry, b.orgLogo, b.orgWebsite, b.orgGst);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateOrganizationDetails', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Delivery Person Endpoints
// =============================================================================

/**
 * POST /getDeliveryPersons
 * Body: { userid }
 */
router.post('/getDeliveryPersons', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Person Not Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getDeliveryPersons', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.getDeliveryPersons(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Delivery Persons Fetched';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getDeliveryPersons', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /addDeliveryPerson
 * Body: { userid, name, mobile, vehicleNumber }
 */
router.post('/addDeliveryPerson', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Add Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'addDeliveryPerson', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.addDeliveryPerson(req.body.userid, req.body.name, req.body.mobile, req.body.vehicleNumber);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addDeliveryPerson', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /updateDeliveryPerson
 * Body: { userid, deliveryPersonId, name, mobile, vehicleNumber, status }
 */
router.post('/updateDeliveryPerson', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateDeliveryPerson', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const b = req.body;
        const spResObj = await UserServices.updateDeliveryPerson(b.userid, b.deliveryPersonId, b.name, b.mobile, b.vehicleNumber, b.status);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateDeliveryPerson', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteDeliveryPerson
 * Body: { userid, deliveryPersonId }
 */
router.post('/deleteDeliveryPerson', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Delete Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'deleteDeliveryPerson', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.deleteDeliveryPerson(req.body.userid, req.body.deliveryPersonId);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'deleteDeliveryPerson', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Chat / Support Endpoints
// =============================================================================

/**
 * POST /getChatHistory
 * Body: { userid, chatId }
 */
router.post('/getChatHistory', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Chat Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getChatHistory', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.getChatHistory(req.body.userid, req.body.chatId || '');
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Chat History Fetched';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getChatHistory', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /sendChatMessage
 * Body: { userid, chatId, message, sender }
 */
router.post('/sendChatMessage', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Send Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'sendChatMessage', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.sendChatMessage(req.body.userid, req.body.chatId, req.body.message, req.body.sender);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'sendChatMessage', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// App Settings & Preferences
// =============================================================================

/**
 * POST /getAppSettings
 * Body: { userid }
 */
router.post('/getAppSettings', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Settings Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getAppSettings', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.getAppSettings(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Settings Fetched';
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getAppSettings', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /updateAppSettings
 * Body: { userid, settings }
 */
router.post('/updateAppSettings', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateAppSettings', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.updateAppSettings(req.body.userid, JSON.stringify(req.body.settings || req.body));
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateAppSettings', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Dashboard & Analytics
// =============================================================================

/**
 * POST /getDashboardData
 * Body: { userid }
 */
router.post('/getDashboardData', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Data Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getDashboardData', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.getDashboardData(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Dashboard Data Fetched';
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getDashboardData', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getDashboardData
 * Body: { userid }
 */
router.post('/v1.0/getDashboardData', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Data Not Found', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getDashboardDataV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.getDashboardDataV1(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getDashboardDataV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Notification Preferences
// =============================================================================

/**
 * POST /getNotificationPreferences
 * Body: { userid }
 */
router.post('/getNotificationPreferences', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Preferences Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getNotificationPreferences', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.getNotificationPreferences(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Preferences Fetched';
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getNotificationPreferences', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /updateNotificationPreferences
 * Body: { userid, preferences }
 */
router.post('/updateNotificationPreferences', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateNotificationPreferences', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.updateNotificationPreferences(req.body.userid, JSON.stringify(req.body.preferences || req.body));
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateNotificationPreferences', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// User Registration & Onboarding
// =============================================================================

/**
 * POST /registerUser
 * Body: { firstName, lastName, emailId, mobileNumber, password, businessName, businessType }
 */
router.post('/registerUser', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Registration Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'registerUser', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await UserServices.registerUser(b.firstName, b.lastName, b.emailId, b.mobileNumber, b.password, b.businessName, b.businessType);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'registerUser', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /verifyOtp
 * Body: { userid, otp }
 */
router.post('/verifyOtp', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Verification Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'verifyOtp', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await UserServices.verifyOtp(req.body.userid, req.body.otp);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'verifyOtp', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// C# Parity Routes — converted from UserController.cs
// =============================================================================

router.post('/userLogin', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const b = req.body;
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        if (b.step === '1') {
            b.otp = otp;
            const smsConfig = {
                AIRTEL_BASIC_AUTH: process.env.AIRTEL_BASIC_AUTH,
                AIRTEL_CUSTOMER_ID: process.env.AIRTEL_CUSTOMER_ID,
                AIRTEL_ENTITY_ID: process.env.AIRTEL_ENTITY_ID,
                AIRTEL_MESSAGE_TYPE: process.env.AIRTEL_MESSAGE_TYPE,
                AIRTEL_SMS_URL: process.env.AIRTEL_SMS_URL,
                AIRTEL_SOURCE_ADDRESS: process.env.AIRTEL_SOURCE_ADDRESS
            };
            sendSMSAirtel(b.mobile, '1107165702209392825', smsConfig, [otp, 'Password']);
        }
        requestLogger.logRequest(CONTROLLER_NAME, 'userLogin', userId, ipAddress, b);
        const spRes = await UserServices.userLogin(b.mobile, b.password, b.step, ipAddress, b.otp || otp, b.latitude, b.longitude);
        requestLogger.logRequest(CONTROLLER_NAME, 'userLogin-response', userId, ipAddress, spRes);
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = obj.Message;
                response.response = obj;
            } else {
                response.responseCode = '01';
                response.responseMessage = obj.Message;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'userLogin', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1/userLogin', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const b = req.body;
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        const ClientId = req.headers['client-id'] || '';
        requestLogger.logRequest(CONTROLLER_NAME, 'userLoginV1', userId, ipAddress, b);
        if (b.step === '1') {
            b.otp = otp;
            const spRes = await UserServices.userLoginV1(b.mobile, b.password, b.step, ipAddress, b.otp, b.latitude, b.longitude);
            if (spRes.length > 0) {
                const obj = spRes[0];
                if (obj.Id === 'Y') {
                    if (ClientId === 'isancharr') {
                        const requestUrl = `https://msg.ociotechnology.com/app/smsapi/index.php?key=367C1A854F2F7C&campaign=0&routeid=61&type=text&contacts=${b.mobile}&senderid=ZPMETA&msg=Your one-time code for login is ${otp}. Team Support ZEPMETA&template_id=1707172553669379779`;
                        postMethod(requestUrl, '', '');
                    } else {
                        const smsConfig = {
                            AIRTEL_BASIC_AUTH: process.env.AIRTEL_BASIC_AUTH,
                            AIRTEL_CUSTOMER_ID: process.env.AIRTEL_CUSTOMER_ID,
                            AIRTEL_ENTITY_ID: process.env.AIRTEL_ENTITY_ID,
                            AIRTEL_MESSAGE_TYPE: process.env.AIRTEL_MESSAGE_TYPE,
                            AIRTEL_SMS_URL: process.env.AIRTEL_SMS_URL,
                            AIRTEL_SOURCE_ADDRESS: process.env.AIRTEL_SOURCE_ADDRESS
                        };
                        sendSMSAirtel(b.mobile, '1107165702209392825', smsConfig, [otp, 'Password']);
                    }
                    response.responseCode = '00';
                    response.responseMessage = obj.Message;
                    response.response = obj;
                } else {
                    response.responseCode = '01';
                    response.responseMessage = obj.Message;
                }
            }
        } else {
            const spRes = await UserServices.userLoginV1(b.mobile, b.password, b.step, ipAddress, b.otp, b.latitude, b.longitude);
            requestLogger.logRequest(CONTROLLER_NAME, 'userLoginV1-response', userId, ipAddress, spRes);
            if (spRes.length > 0) {
                const obj = spRes[0];
                if (obj.Id === 'Y') {
                    response.responseCode = '00';
                    response.responseMessage = obj.Message;
                    response.response = obj;
                } else {
                    response.responseCode = '01';
                    response.responseMessage = obj.Message;
                }
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'userLoginV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v2.0/userLogin', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const b = req.body;
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        const ClientId = req.headers['client-id'] || '';
        requestLogger.logRequest(CONTROLLER_NAME, 'userLoginV2', userId, ipAddress, b);
        // C# hardcodes step = "4" (dead code in step=="1" branch)
        const step = '4';
        const spRes = await UserServices.userLoginV1(b.mobile, b.password, step, ipAddress, otp, b.latitude, b.longitude);
        requestLogger.logRequest(CONTROLLER_NAME, 'userLoginV2-response', userId, ipAddress, spRes);
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = obj.Message;
                response.response = obj;
            } else {
                response.responseCode = '01';
                response.responseMessage = obj.Message;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'userLoginV2', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/forgetPassword', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const b = req.body;
        const ClientId = req.headers['client-id'] || '';
        requestLogger.logRequest(CONTROLLER_NAME, 'forgetPasswordV1', userId, ipAddress, b);
        const spRes = await UserServices.forgetPasswordV1(b.mobile, b.newPassword, b.otp, b.step);
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Id === 'Y') {
                if (b.step === '1') {
                    let otp = obj.Extra;
                    if (ClientId === 'isancharr') {
                        const requestUrl = `https://msg.ociotechnology.com/app/smsapi/index.php?key=367C1A854F2F7C&campaign=0&routeid=61&type=text&contacts=${b.mobile}&senderid=ZPMETA&msg=Your one-time code for login is ${otp}. Team Support ZEPMETA&template_id=1707172553669379779`;
                        postMethod(requestUrl, '', '');
                    } else {
                        const smsConfig = {
                            AIRTEL_BASIC_AUTH: process.env.AIRTEL_BASIC_AUTH,
                            AIRTEL_CUSTOMER_ID: process.env.AIRTEL_CUSTOMER_ID,
                            AIRTEL_ENTITY_ID: process.env.AIRTEL_ENTITY_ID,
                            AIRTEL_MESSAGE_TYPE: process.env.AIRTEL_MESSAGE_TYPE,
                            AIRTEL_SMS_URL: process.env.AIRTEL_SMS_URL,
                            AIRTEL_SOURCE_ADDRESS: process.env.AIRTEL_SOURCE_ADDRESS
                        };
                        sendSMSAirtel(b.mobile, '1107165702209392825', smsConfig, [otp, 'Password']);
                    }
                    obj.Extra = '';
                }
                response.responseCode = '00';
                response.responseMessage = obj.Message;
                response.response = obj;
            } else {
                response.responseCode = '01';
                response.responseMessage = obj.Message;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'forgetPasswordV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/resetPassword', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const b = req.body;
        requestLogger.logRequest(CONTROLLER_NAME, 'resetPasswordV1', userId, ipAddress, b);
        // C# calls forgetPasswordV1 with oldPassword as "otp" param and hardcoded step "4"
        const spRes = await UserServices.forgetPasswordV1(b.mobile, b.newPassword, b.oldPassword, '4');
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = obj.Message;
                response.response = obj;
            } else {
                response.responseCode = '01';
                response.responseMessage = obj.Message;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'resetPasswordV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});



router.post('/inviteUser', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'User Invitation Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const b = req.body;
        requestLogger.logRequest(CONTROLLER_NAME, 'inviteUser', userId, ipAddress, b);
        const spRes = await UserServices.inviteUser(b);
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Id === 'Y') {
                const sendGridUrl = process.env.SENDGRID_SEND_EMAIL_URL;
                const sendGridToken = process.env.SENDGRID_SEND_EMAIL_TOKEN;
                const subject = 'Invitation From ANLOOK';
                const body = `Hi ${b.username}, I'd like to invite you to keep track of the work we do together via the anlook. login username : ${b.mobile} password : ${b.mobile}`;
                sendEmailSendGrid(sendGridUrl, sendGridToken, b.email, subject, body);
                response.responseCode = '00';
            }
            response.responseMessage = obj.Message;
            response.response = obj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'inviteUser', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/getUserAccounts', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'User Invitation Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getUserAccountsV1', userId, ipAddress, req.body);
        const spRes = await UserServices.getUserAccountsV1(req.body.mobile);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Accounts Fetched Successfully';
            response.response = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getUserAccountsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/switchUserAccount', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Login Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const spRes = await UserServices.switchUserAccountV1(req.body.mobile, req.body.accountId);
        requestLogger.logRequest(CONTROLLER_NAME, 'switchUserAccountV1', userId, ipAddress, spRes);
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Id && obj.Id.includes('Y')) {
                const message = obj.Id.split('|')[1] + ' SUCCESS';
                response.responseCode = '00';
                response.responseMessage = message;
                response.response = obj;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'switchUserAccountV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/getUserRoles', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'User Invitation Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getUserRoles', userId, ipAddress, req.body);
        const spRes = await UserServices.getUserRoles(req.body);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Role Fetched Successfully';
            response.response = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getUserRoles', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/getAllUserList', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Data Not Found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getAllUserList', userId, ipAddress, req.body);
        const spRes = await UserServices.getAllUserList(req.body);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Users Fetched Successfully';
            response.response = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getAllUserList', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/saveLeadMessage', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'saveLeadMessage', userId, ipAddress, req.body);
        const spRes = await UserServices.insertLeadMessage(req.body);
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Id === 'Y') { response.responseCode = '00'; }
            response.responseMessage = obj.Message;
            response.response = obj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'saveLeadMessage', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// getUserAccess GroupBy: menu_title → submenus (matches C#)
function toUserAccessMenus(list) {
    const menuMap = {};
    for (const row of list) {
        if (!menuMap[row.menu_title]) {
            menuMap[row.menu_title] = {
                id: row.id,
                menu_icon: row.menu_icon,
                menu_title: row.menu_title,
                menu_url: row.menu_url,
                submenus: []
            };
        }
        menuMap[row.menu_title].submenus.push({
            id: row.id,
            submenu_icon: row.submenu_icon,
            submenu_status: row.submenu_status,
            submenu_title: row.submenu_title,
            submenu_url: row.submenu_url
        });
    }
    return Object.values(menuMap);
}

router.post('/getUserAccess', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', response: [] };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const spRes = await UserServices.getUserAccess(req.body);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Plans Fetched Successfully';
            response.response = toUserAccessMenus(spRes);
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getUserAccess', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/changeUserStatus', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'User status change Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'changeUserStatus', userId, ipAddress, req.body);
        const spRes = await UserServices.changeUserStatus(req.body);
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Id === 'Y') { response.responseCode = '00'; }
            response.responseMessage = obj.Message;
            response.response = obj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'changeUserStatus', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/deleteUser', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'User Deletion Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'deleteUser', userId, ipAddress, req.body);
        const spRes = await UserServices.deleteUser(req.body);
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Id === 'Y') { response.responseCode = '00'; }
            response.responseMessage = obj.Message;
            response.response = obj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'deleteUser', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/editOrganizationInfo', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Organization Info Edit Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const b = req.body;
        requestLogger.logRequest(CONTROLLER_NAME, 'editOrganizationInfo', userId, ipAddress, b);
        const spRes = await UserServices.editOrganizationInfo(b.userid, b.organizationName, b.gst, b.pan_no, b.brand_image, b.pament_gateway);
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Id === 'Y') { response.responseCode = '00'; }
            response.responseMessage = obj.Message;
            response.response = obj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'editOrganizationInfo', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// Note: C# route is "addDeliveryPersons" (plural) — different from existing "addDeliveryPerson" (singular)
router.post('/addDeliveryPersons', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Delivery Person Not Added', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const b = req.body;
        requestLogger.logRequest(CONTROLLER_NAME, 'addDeliveryPersons', userId, ipAddress, b);
        const spRes = await UserServices.addDeliveryPersons(b.userid, b.contactName, b.contactNumber, b.location);
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Id === 'Y') { response.responseCode = '00'; }
            response.responseMessage = obj.Message;
            response.response = obj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'addDeliveryPersons', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/blockWhatsappUser', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Delivery Person Not Added', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const b = req.body;
        requestLogger.logRequest(CONTROLLER_NAME, 'blockWhatsappUser', userId, ipAddress, b);
        const spRes = await UserServices.blockWhatsappUser(b.userid, b.mobile, b.name);
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Id === 'Y') { response.responseCode = '00'; }
            response.responseMessage = obj.Message;
            response.response = obj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'blockWhatsappUser', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/unblockWhatsappUser', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Delivery Person Not Added', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const b = req.body;
        requestLogger.logRequest(CONTROLLER_NAME, 'unblockWhatsappUser', userId, ipAddress, b);
        const spRes = await UserServices.unBlockWhatsappUser(b.userid, b.mobile);
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Id === 'Y') { response.responseCode = '00'; }
            response.responseMessage = obj.Message;
            response.response = obj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'unblockWhatsappUser', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/getBlockedWhatsappUser', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Delivery Person Not Added', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getBlockedWhatsappUser', userId, ipAddress, req.body);
        const spRes = await UserServices.getBlockedWhatsappUser(req.body.userid);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getBlockedWhatsappUser', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/sendSupportChatUser', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Message Send Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'sendSupportChatUser', userId, ipAddress, req.body);
        const spRes = await UserServices.sendSupportChatUser(req.body.mobile, req.body.message, '1');
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Id === 'Y') { response.responseCode = '00'; }
            response.responseMessage = obj.Message;
            response.response = obj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'sendSupportChatUser', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/getSupportChatsUser', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Conversation Found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getSupportChatsUser', userId, ipAddress, req.body);
        const spRes = await UserServices.getSupportChatUser(req.body.mobile, '1');
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getSupportChatsUser', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/sendSupportChatAdmin', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Message Send Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'sendSupportChatAdmin', userId, ipAddress, req.body);
        // C# passes "0" for admin chat type
        const spRes = await UserServices.sendSupportChatUser(req.body.mobile, req.body.message, '0');
        if (spRes.length > 0) {
            const obj = spRes[0];
            if (obj.Id === 'Y') { response.responseCode = '00'; }
            response.responseMessage = obj.Message;
            response.response = obj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'sendSupportChatAdmin', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/getSupportChatsAdmin', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Conversation Found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getSupportChatsAdmin', userId, ipAddress, req.body);
        // C# passes "0" for admin chat type
        const spRes = await UserServices.getSupportChatUser(req.body.mobile, '0');
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getSupportChatsAdmin', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/submitFreeTrialPlanForm', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Submission Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const b = req.body;
        requestLogger.logRequest(CONTROLLER_NAME, 'submitFreeTrialPlanForm', userId, ipAddress, b);
        const spRes = await UserServices.submitFreeTrialPlanForm(b.firstName, b.lastName, b.countryCode, b.mobileNo, b.emailId, b.businessName, b.website, b.location, b.industry, b.employeeSize);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'submitFreeTrialPlanForm', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/anlookRegistration', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Registration Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const b = req.body;
        requestLogger.logRequest(CONTROLLER_NAME, 'anlookRegistration', userId, ipAddress, b);
        const ssoRes = await ssoRegistration(b.firstName, b.lastName, b.password, b.mobileNo, b.emailId, b.dob, b.gender, b.countryCode);
        if (ssoRes.Status === '00') {
            const tokenReqBody = { product: 'Anlook', tokens: [ssoRes.Data.Extra] };
            const jsonResponse = await postMethod2('https://auth.prmoto.com/api/Auth/oAuth', '', JSON.stringify(tokenReqBody));
            requestLogger.logRequest(CONTROLLER_NAME, 'anlookRegistration-oAuth', userId, ipAddress, jsonResponse);
            let apiResponse;
            try { apiResponse = JSON.parse(jsonResponse); } catch (_) { }
            if (apiResponse && apiResponse.Status === '00') {
                const profile = apiResponse.Data[0];
                const spRes = await UserServices.ssoLogin(profile, ssoRes.Data.Extra);
                requestLogger.logRequest(CONTROLLER_NAME, 'anlookRegistration-ssoLogin', userId, ipAddress, spRes);
                if (spRes.length > 0) {
                    const obj = spRes[0];
                    if (obj.Id && obj.Id.includes('Y')) {
                        const message = obj.Id.split('|')[1] + ' SUCCESS';
                        response.responseCode = '00';
                        response.responseMessage = message;
                        response.response = obj;
                        // Start trial plan + Lago assignment
                        const trialRes = await UserServices.startTrialPlan(obj.userid);
                        if (trialRes.length > 0) {
                            const trialObj = trialRes[0];
                            if (trialObj.Id === 'Y' && trialObj.Extra && trialObj.Extra.includes('|')) {
                                const parts = trialObj.Extra.split('|');
                                const purpose = parts[0];
                                const lagoPlanId = parts[1];
                                const subscriptionId = parts[2];
                                const subscriptionName = parts[3];
                                const custId = parts[4];
                                if (purpose === 'trial') {
                                    assignPlanToCustomer(custId, lagoPlanId, subscriptionId, subscriptionName, 'anniversary');
                                }
                            }
                        }
                    }
                }
            }
        } else {
            response.responseCode = '02';
            response.responseMessage = ssoRes.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'anlookRegistration', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/anlookRegistrationVerify', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Submission Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const b = req.body;
        requestLogger.logRequest(CONTROLLER_NAME, 'anlookRegistrationVerify', userId, ipAddress, b);
        const reqBody = { username: b.mobile, step: '2', otp: b.otp };
        const jsonResponse = await postMethod2('https://auth.prmoto.com/api/Auth/verify', '', JSON.stringify(reqBody));
        requestLogger.logRequest(CONTROLLER_NAME, 'anlookRegistrationVerify-response', userId, ipAddress, jsonResponse);
        let apiResponse;
        try { apiResponse = JSON.parse(jsonResponse); } catch (_) { }
        if (apiResponse && apiResponse.Status === '00') {
            response.responseCode = '00';
            response.responseMessage = apiResponse.Message;
            response.response = apiResponse.Data.Id;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'anlookRegistrationVerify', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/getAppVersion', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Conversation Found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getAppVersion', userId, ipAddress, req.body);
        const spRes = await UserServices.getAppVersion(req.body.userid);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spRes[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getAppVersion', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// toAccessResponse: GroupBy moduleName → services (matches C#)
function toAccessResponse(list) {
    const moduleMap = {};
    for (const row of list) {
        if (!moduleMap[row.moduleName]) {
            moduleMap[row.moduleName] = {
                moduleId: row.accessId,
                moduleName: row.moduleName,
                services: []
            };
        }
        moduleMap[row.moduleName].services.push({
            accessId: row.accessId,
            serviceCode: row.serviceCode,
            serviceName: row.serviceName,
            status: row.status
        });
    }
    return Object.values(moduleMap);
}

router.post('/v1.0/getUserPosAccess', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Conversation Found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getUserPosAccessV1', userId, ipAddress, req.body);
        const spRes = await UserServices.getPosAccessV1(req.body.userid, req.body.role);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = toAccessResponse(spRes);
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getUserPosAccessV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});



module.exports = router;
