/**
 * WhatsApp Messaging Compliance Guidelines
 *
 * Static informational content displayed during template creation
 * and campaign launch. Pure data — no logic.
 *
 * Source: WhatsApp Business Messaging Policy
 * https://whatsappbusiness.com/policy/
 */

const complianceGuidelines = [
    {
        id: 1,
        title: 'Opt-In Consent Required',
        description: 'The recipient should have provided appropriate opt-in consent before receiving messages.'
    },
    {
        id: 2,
        title: 'Use Templates For Approved Purpose',
        description: 'Approved templates must only be used for their designated purpose.'
    },
    {
        id: 3,
        title: 'No Misleading Or Deceptive Content',
        description: 'Content must not be misleading, deceptive, fraudulent, or manipulative.'
    },
    {
        id: 4,
        title: 'No Impersonation',
        description: 'The business must not impersonate another business or mislead users.'
    },
    {
        id: 5,
        title: 'Provide Clear Value',
        description: 'Marketing messages should provide clear value to the recipient.'
    },
    {
        id: 6,
        title: 'Clear Opt-Out Method',
        description: 'Users must have a clear way to opt out of receiving messages.'
    },
    {
        id: 7,
        title: 'Honor Opt-Out Requests',
        description: 'Opt-out requests must be honored promptly.'
    },
    {
        id: 8,
        title: 'No Unauthorized Or Random Contacts',
        description: 'Sending campaigns to unauthorized or random contacts can create enforcement risk.'
    },
    {
        id: 9,
        title: 'Approval Does Not Replace Consent',
        description: 'Template approval does not eliminate the requirement for recipient consent.'
    }
];

module.exports = complianceGuidelines;
