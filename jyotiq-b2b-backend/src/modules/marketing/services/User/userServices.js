/**
 * UserServices - Node.js conversion of UserServices.cs
 * Contains user-related business logic services for authentication,
 * user management, organization, delivery, and support.
 */

const db = require('../../config/db');

const UserServices = {
    /**
     * Authorize API client using Basic Auth header
     * @param {string} authHeader - Basic auth header
     * @param {string} ip - Client IP address
     * @returns {Promise<Array>} Authentication response
     */
    async authorization(authHeader, ip) {
        try {
            const base64Credentials = authHeader.replace('Basic ', '').trim();
            const decodedCredentials = Buffer.from(base64Credentials, 'base64').toString('utf8');
            const [username, password] = decodedCredentials.split(':');

            const [rows] = await db.query(
                'CALL sp_api_client_authenticate(?, ?, ?)',
                [username, password, ip]
            );
            return rows[0] || [];
        } catch (error) {
            console.error(`[${new Date().toISOString()}] authorization error - IP: ${ip}`, error.message);
            return [{ Id: '401|UnAuthorized|' }];
        }
    },

    /**
     * User login
     * @param {string} mobile - User mobile number
     * @param {string} password - User password
     * @param {string} step - Login step
     * @param {string} ip - Client IP address
     * @param {string} otp - OTP if applicable
     * @param {string} latitude - Latitude
     * @param {string} longitude - Longitude
     * @returns {Promise<Array>} Login response
     */
    async userLogin(mobile, password, step, ip, otp, latitude, longitude) {
        const [rows] = await db.query(
            'CALL sp_anlook_user_login(?, ?, ?, ?, ?, ?, ?, ?)',
            [mobile, password, '', step, otp, ip, latitude, longitude]
        );
        return rows[0] || [];
    },

    /**
     * User login V1
     * @param {string} mobile - User mobile number
     * @param {string} password - User password
     * @param {string} step - Login step
     * @param {string} ip - Client IP address
     * @param {string} otp - OTP if applicable
     * @param {string} latitude - Latitude
     * @param {string} longitude - Longitude
     * @returns {Promise<Array>} Login response
     */
    async userLoginV1(mobile, password, step, ip, otp, latitude, longitude) {
        const [rows] = await db.query(
            'CALL sp_anlook_user_login_v1(?, ?, ?, ?, ?, ?, ?, ?)',
            [mobile, password, '', step, otp, ip, latitude, longitude]
        );
        return rows[0] || [];
    },

    /**
     * Forget password V1
     * @param {string} mobile - User mobile number
     * @param {string} password - New password
     * @param {string} otp - OTP
     * @param {string} step - Reset step
     * @returns {Promise<Array>} Reset response
     */
    async forgetPasswordV1(mobile, password, otp, step) {
        const [rows] = await db.query(
            'CALL sp_anlook_forget_password_v1(?, ?, ?, ?)',
            [mobile, password, otp, step]
        );
        return rows[0] || [];
    },

    /**
     * SSO Login
     * @param {Object} req - Profile object with user details
     * @param {string} token - SSO token
     * @returns {Promise<Array>} Login response
     */
    async ssoLogin(req, token) {
        const [rows] = await db.query(
            'CALL sp_anlook_login_sso(?, ?, ?, ?, ?, ?, ?, ?)',
            [req.parentAccountId, token, req.user_phone, req.user_email, '', req.user_name, req.country_code, req.parentAccountId]
        );
        return rows[0] || [];
    },

     /**
     * Register Account
     * @param {Object} req - Profile object with user details
     * @param {string} token - SSO token
     * @returns {Promise<Array>} Login response
     */
    async register(req) {
        // CALL sp_anlook_register('','9168805979','phpmysuhas@gmail.com','Shreedevs','91','')
        const [rows] = await db.query(
            'CALL sp_anlook_register(?, ?, ?, ?, ?, ?)',
            [req.parentId, req.mobile, req.email, req.userName, req.countryCode, req.parentAccountId]
        );
        return rows[0] || [];
    },

    /**
     * Invite user
     * @param {Object} req - Request object with userid, email, mobile, username, role
     * @returns {Promise<Array>} Invite response
     */
    async inviteUser(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_invite_user_v1(?, ?, ?, ?, ?)',
            [req.userid, req.email, req.mobile, req.username, req.role]
        );
        return rows[0] || [];
    },

    /**
     * Get user roles
     * @param {Object} req - Request object with userid
     * @returns {Promise<Array>} User roles
     */
    async getUserRoles(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_user_roles(?)',
            [req.userid]
        );
        return rows[0] || [];
    },

    /**
     * Get user accounts V1
     * @param {string} mobile - User mobile number
     * @returns {Promise<Array>} User accounts
     */
    async getUserAccountsV1(mobile) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_account_list_v1(?)',
            [mobile]
        );
        return rows[0] || [];
    },

    /**
     * Switch user account V1
     * @param {string} mobile - User mobile number
     * @param {string} accountId - Account ID to switch to
     * @returns {Promise<Array>} Switch response
     */
    async switchUserAccountV1(mobile, accountId) {
        const [rows] = await db.query(
            'CALL sp_anlook_switch_account_v1(?, ?)',
            [mobile, accountId]
        );
        return rows[0] || [];
    },

    /**
     * Get all user list
     * @param {Object} req - Request object with userid
     * @returns {Promise<Array>} User list
     */
    async getAllUserList(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_all_users(?)',
            [req.userid]
        );
        return rows[0] || [];
    },

    /**
     * Insert lead message
     * @param {Object} req - Request object with mobile, email, name, message, source, callback
     * @returns {Promise<Array>} Insert response
     */
    async insertLeadMessage(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_insert_lead_message(?, ?, ?, ?, ?, ?)',
            [req.mobile, req.email, req.name, req.message, req.source, req.callback]
        );
        return rows[0] || [];
    },

    /**
     * Get user access
     * @param {Object} req - Request object with userid
     * @returns {Promise<Array>} User access info
     */
    async getUserAccess(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_user_access(?)',
            [req.userid]
        );
        return rows[0] || [];
    },

    /**
     * Change user status
     * @param {Object} req - Request object with userid, adminId, status
     * @returns {Promise<Array>} Status change response
     */
    async changeUserStatus(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_change_user_status(?, ?, ?)',
            [req.userid, req.adminId, req.status]
        );
        return rows[0] || [];
    },

    /**
     * Delete user
     * @param {Object} req - Request object with userid, adminId
     * @returns {Promise<Array>} Delete response
     */
    async deleteUser(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_delete_user(?, ?)',
            [req.userid, req.adminId]
        );
        return rows[0] || [];
    },

    /**
     * Edit organization info
     * @param {string} userid - User ID
     * @param {string} orgName - Organization name
     * @param {string} gst - GST number
     * @param {string} panNo - PAN number
     * @param {string} brand_image - Brand image URL
     * @param {string} payment_gateway - Payment gateway
     * @returns {Promise<Array>} Edit response
     */
    async editOrganizationInfo(userid, orgName, gst, panNo, brand_image, payment_gateway) {
        const [rows] = await db.query(
            'CALL sp_anlook_edit_organization_info(?, ?, ?, ?, ?, ?)',
            [userid, orgName, gst, panNo, brand_image, payment_gateway]
        );
        return rows[0] || [];
    },

    /**
     * Get delivery persons
     * @param {string} userid - User ID
     * @returns {Promise<Array>} Delivery persons list
     */
    async getDeliveryPersons(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_all_delivery_person(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get organization details
     * @param {string} userid - User ID
     * @returns {Promise<Array>} Organization details
     */
    async getOrganizationDetails(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_organization_details(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Add delivery person
     * @param {string} userid - User ID
     * @param {string} contactName - Contact name
     * @param {string} contactNumber - Contact number
     * @param {string} location - Location
     * @returns {Promise<Array>} Add response
     */
    async addDeliveryPersons(userid, contactName, contactNumber, location) {
        const [rows] = await db.query(
            'CALL sp_anlook_add_delivery_person(?, ?, ?, ?)',
            [userid, contactName, contactNumber, location]
        );
        return rows[0] || [];
    },

    /**
     * Block WhatsApp user
     * @param {string} userid - User ID
     * @param {string} mobile - Mobile to block
     * @param {string} name - Name of user
     * @returns {Promise<Array>} Block response
     */
    async blockWhatsappUser(userid, mobile, name) {
        const [rows] = await db.query(
            'CALL sp_anlook_block_wa_user(?, ?, ?)',
            [userid, mobile, name]
        );
        return rows[0] || [];
    },

    /**
     * Unblock WhatsApp user
     * @param {string} userid - User ID
     * @param {string} mobile - Mobile to unblock
     * @returns {Promise<Array>} Unblock response
     */
    async unBlockWhatsappUser(userid, mobile) {
        const [rows] = await db.query(
            'CALL sp_anlook_unblock_wa_user(?, ?)',
            [userid, mobile]
        );
        return rows[0] || [];
    },

    /**
     * Get blocked WhatsApp users
     * @param {string} userid - User ID
     * @returns {Promise<Array>} Blocked users list
     */
    async getBlockedWhatsappUser(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_block_wa_user(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Send support chat message
     * @param {string} mobile - Mobile number
     * @param {string} message - Message content
     * @param {string} type - Message type
     * @returns {Promise<Array>} Send response
     */
    async sendSupportChatUser(mobile, message, type) {
        const [rows] = await db.query(
            'CALL sp_anlook_send_support_chat(?, ?, ?)',
            [mobile, message, type]
        );
        return rows[0] || [];
    },

    /**
     * Get support chat messages
     * @param {string} mobile - Mobile number
     * @param {string} user - User identifier
     * @returns {Promise<Array>} Chat messages
     */
    async getSupportChatUser(mobile, user) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_all_support_chats(?, ?)',
            [mobile, user]
        );
        return rows[0] || [];
    },

    /**
     * Get app version
     * @param {string} userid - User ID
     * @returns {Promise<Array>} App version info
     */
    async getAppVersion(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_app_version_response(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Submit free trial plan form
     * @param {string} firstName - First name
     * @param {string} lastName - Last name
     * @param {string} countryCode - Country code
     * @param {string} mobileNo - Mobile number
     * @param {string} emailId - Email ID
     * @param {string} businessName - Business name
     * @param {string} website - Website URL
     * @param {string} location - Location
     * @param {string} industry - Industry type
     * @param {string} employeeSize - Employee size range
     * @returns {Promise<Array>} Submission response
     */
    async submitFreeTrialPlanForm(firstName, lastName, countryCode, mobileNo, emailId, businessName, website, location, industry, employeeSize) {
        const [rows] = await db.query(
            'CALL sp_anlook_trial_plan_form_submission(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [firstName, lastName, countryCode, mobileNo, emailId, businessName, website, location, industry, employeeSize]
        );
        return rows[0] || [];
    },

    /**
     * Start trial plan
     * @param {string} userid - User ID
     * @returns {Promise<Array>} Trial start response
     */
    async startTrialPlan(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_start_trial_plan(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get POS access V1
     * @param {string} userid - User ID
     * @param {string} role - User role
     * @returns {Promise<Array>} POS access info
     */
    async getPosAccessV1(userid, role) {
        const [rows] = await db.query(
            'CALL sp_anlook_pos_get_access_v1(?, ?)',
            [userid, role]
        );
        return rows[0] || [];
    },

    /**
     * Submit business onboarding form
     * Serializes PrimaryGoal and CurrentChannels arrays to JSON before passing to SP
     * @param {Object} formData - Business onboarding form data
     * @returns {Promise<Array>} Submission response
     */
    async addBusinessOnboardingForm(formData) {
        // Serialize List<string> to JSON before passing to SP (matches C# logic)
        const primaryGoalJson = formData.primaryGoal && formData.primaryGoal.length > 0
            ? JSON.stringify(formData.primaryGoal)
            : null;

        const currentChannelsJson = formData.currentChannels && formData.currentChannels.length > 0
            ? JSON.stringify(formData.currentChannels)
            : null;

        const [rows] = await db.query(
            'CALL sp_business_onboarding_form_submission(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                formData.businessType,
                formData.businessName,
                formData.industry,
                formData.businessSize,
                formData.restaurantType || null,
                formData.cuisineType || null,
                formData.diningStyle || null,
                formData.averageTicket || null,
                formData.productCategory || null,
                formData.averageOrderValue || null,
                formData.shippingModel || null,
                formData.serviceType || null,
                formData.serviceArea || null,
                formData.bookingSystem || null,
                primaryGoalJson,
                currentChannelsJson,
                formData.monthlyBudget,
                formData.targetAudience,
                formData.contactName,
                formData.email,
                formData.phone,
                formData.website || null,
                formData.hearAboutUs || null
            ]
        );
        return rows[0] || [];
    }
};

module.exports = UserServices;
