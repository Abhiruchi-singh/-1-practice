// modules/catalog-customizer/catalog-customizer.repository.js

const { callProcedure } = require('../../infrastructure/database/stored-procedure');
const pool = require('../../config/db');
const { randomUUID } = require('crypto');

// ── INTERNAL HELPER ────────────────────────────────────────────
const _parseJson = (value, fallback) => {
    if (value === null || value === undefined) return fallback;
    if (typeof value === 'object') return value;
    try { return JSON.parse(value); } catch { return fallback; }
};

const CatalogCustomizerRepository = {

    // ── CONFIG CRUD ────────────────────────────────────────────

    async createConfig(tenantId, catalogId, payload, connection) {
        const {
            name, topbar_bg_color, topbar_text_color, topbar_show_logo,
            topbar_show_name, topbar_logo_url, topbar_brand_name,
            topbar_font_family, topbar_font_size, primary_color,
            secondary_color, background_color, card_bg_color,
            body_font_family, border_radius, button_border_radius,
            stepper_style, stepper_active_color, stepper_done_color,
            stepper_inactive_color, show_stepper, pay_button_text,
            pay_button_color, show_order_summary, payment_note,
        } = payload;

        console.log(payload);
        

        const [result] = await callProcedure(
            'create_catalog_customizer_config',
            [tenantId, catalogId, name,
                topbar_bg_color, topbar_text_color,
                topbar_show_logo ? 1 : 0,
                topbar_show_name ? 1 : 0,
                topbar_logo_url || null,
                topbar_brand_name || null,
                topbar_font_family, topbar_font_size,
                primary_color, secondary_color, background_color, card_bg_color,
                body_font_family, border_radius, button_border_radius,
                stepper_style,
                stepper_active_color, stepper_done_color, stepper_inactive_color,
                show_stepper ? 1 : 0,
                pay_button_text, pay_button_color,
                show_order_summary ? 1 : 0,
                payment_note || null],
            connection
        );
        return result[0] || null;
    },

    async updateConfig(configId, tenantId, payload) {
        const allowed = [
            'name', 'topbar_bg_color', 'topbar_text_color', 'topbar_show_logo',
            'topbar_show_name', 'topbar_logo_url', 'topbar_brand_name',
            'topbar_font_family', 'topbar_font_size', 'primary_color',
            'secondary_color', 'background_color', 'card_bg_color',
            'body_font_family', 'border_radius', 'button_border_radius',
            'stepper_style', 'stepper_active_color', 'stepper_done_color',
            'stepper_inactive_color', 'show_stepper', 'pay_button_text',
            'pay_button_color', 'show_order_summary', 'payment_note',
        ];
        const boolFields = ['topbar_show_logo', 'topbar_show_name', 'show_stepper', 'show_order_summary'];

        const fields = Object.keys(payload).filter(k => allowed.includes(k));
        if (!fields.length) return null;

        const setClause = fields.map(f => `${f} = ?`).join(', ');
        const values = [
            ...fields.map(f => boolFields.includes(f) ? (payload[f] ? 1 : 0) : payload[f]),
            configId,
            tenantId,
        ];

        await pool.query(
            `UPDATE catalog_customizer_configs
             SET ${setClause}, updated_at = CURRENT_TIMESTAMP
             WHERE id = ? AND tenant_id = ?`,
            values
        );

        const [rows] = await pool.query(
            `SELECT * FROM catalog_customizer_configs
             WHERE id = ? AND tenant_id = ? LIMIT 1`,
            [configId, tenantId]
        );
        return rows[0] || null;
    },

    async getConfigByCatalog(catalogId, tenantId) {
        const [rows] = await pool.query(
            `SELECT * FROM catalog_customizer_configs
             WHERE catalog_id = ? AND tenant_id = ? AND is_active = 1
             LIMIT 1`,
            [catalogId, tenantId]
        );
        return rows[0] || null;
    },

    async getFullConfig(catalogId, tenantId) {
        const [results] = await pool.query(
            `CALL get_catalog_customizer_full(?, ?)`,
            [catalogId, tenantId]
        );
        const resultRow = results[0]?.[0];
        if (!resultRow) return null;

        const raw = resultRow.result;
        if (!raw) return null;

        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;

        if (parsed?.flows) {
            parsed.flows.forEach(f => {
                f.steps?.forEach(s => {
                    if (Array.isArray(s.form_fields)) {
                        s.form_fields.sort((a, b) => a.field_order - b.field_order);
                    }
                });
            });
        }
        return parsed;
    },

    async deleteConfig(configId, tenantId) {
        const [result] = await pool.query(
            `UPDATE catalog_customizer_configs
             SET is_active = 0, updated_at = CURRENT_TIMESTAMP
             WHERE id = ? AND tenant_id = ?`,
            [configId, tenantId]
        );
        return result.affectedRows > 0 ? { id: configId } : null;
    },

    // ── FLOW CRUD ──────────────────────────────────────────────

    async upsertFlow(configId, flowId, name, description, isDefault, steps, connection) {
        const result = await callProcedure(
            'upsert_catalog_flow',
            [configId, flowId || null, name, description, isDefault ? 1 : 0, JSON.stringify(steps)],
            connection
        );

        console.log(result[0]);

        return result[0]?.[0].flow_id || null;
    },

    async getFlowsByConfig(configId) {
        const [flows] = await pool.query(
            `SELECT * FROM catalog_customizer_flows
             WHERE config_id = ?
             ORDER BY is_default DESC, created_at ASC`,
            [configId]
        );

        for (const flow of flows) {
            const [steps] = await pool.query(
                `SELECT * FROM catalog_customizer_steps
                 WHERE flow_id = ? ORDER BY step_order ASC`,
                [flow.id]
            );
            steps.forEach(s => {
                s.display_config = _parseJson(s.display_config, {});
                s.capture_fields = _parseJson(s.capture_fields, []);
                s.url_params_to_next = _parseJson(s.url_params_to_next, []);
                s.summary_fields = _parseJson(s.summary_fields, []);
            });
            flow.steps = steps;
        }

        return flows;
    },

    async getFlowById(flowId) {
        const [flows] = await pool.query(
            `SELECT * FROM catalog_customizer_flows WHERE id = ? LIMIT 1`,
            [flowId]
        );
        if (!flows.length) return null;

        const flow = flows[0];

        const [steps] = await pool.query(
            `SELECT * FROM catalog_customizer_steps
             WHERE flow_id = ? ORDER BY step_order ASC`,
            [flowId]
        );

        for (const step of steps) {
            const [fields] = await pool.query(
                `SELECT * FROM catalog_customizer_form_fields
                 WHERE step_id = ? ORDER BY field_order ASC`,
                [step.id]
            );
            fields.forEach(f => {
                f.validation_rules = _parseJson(f.validation_rules, {});
                f.options = _parseJson(f.options, []);
            });
            step.form_fields = fields;
            step.display_config = _parseJson(step.display_config, {});
            step.capture_fields = _parseJson(step.capture_fields, []);
            step.url_params_to_next = _parseJson(step.url_params_to_next, []);
            step.summary_fields = _parseJson(step.summary_fields, []);
        }

        flow.steps = steps;
        return flow;
    },

    async deleteFlow(flowId, configId) {
        const [result] = await pool.query(
            `DELETE FROM catalog_customizer_flows WHERE id = ? AND config_id = ?`,
            [flowId, configId]
        );
        return result.affectedRows > 0 ? { id: flowId } : null;
    },

    async cloneFlow(sourceFlowId, newName, connection) {
        await callProcedure(
            'clone_catalog_flow',
            [sourceFlowId, newName],
            connection
        );

        const queryFn = connection
            ? (sql) => connection.query(sql)
            : (sql) => pool.query(sql);

        const [rows] = await queryFn(`SELECT @out_flow_id AS flow_id`);
        return rows[0]?.flow_id || null;
    },

    async setDefaultFlow(flowId, configId) {
        await pool.query(
            `UPDATE catalog_customizer_flows
             SET is_default = 0
             WHERE config_id = ?`,
            [configId]
        );
        await pool.query(
            `UPDATE catalog_customizer_flows
             SET is_default = 1, updated_at = CURRENT_TIMESTAMP
             WHERE id = ? AND config_id = ?`,
            [flowId, configId]
        );
        const [rows] = await pool.query(
            `SELECT * FROM catalog_customizer_flows WHERE id = ? LIMIT 1`,
            [flowId]
        );
        return rows[0] || null;
    },

    // ── STEP CRUD ──────────────────────────────────────────────

    async getStepRender(flowId, stepOrder) {
        const [results] = await pool.query(
            `CALL get_catalog_step_render(?, ?)`,
            [flowId, parseInt(stepOrder, 10)]
        );

        const resultRow = results[0]?.[0];
        if (!resultRow) return null;

        const raw = resultRow.result;
        if (!raw) return null;

        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;

        if (Array.isArray(parsed?.form_fields)) {
            parsed.form_fields.sort((a, b) => a.field_order - b.field_order);
        }
        return parsed;
    },

    async updateStep(stepId, flowId, payload) {
        const allowed = [
            'step_label', 'is_optional', 'display_config',
            'capture_fields', 'url_params_to_next',
            'show_summary_card', 'summary_fields',
        ];
        const jsonFields = ['display_config', 'capture_fields', 'url_params_to_next', 'summary_fields'];
        const boolFields = ['is_optional', 'show_summary_card'];

        const fields = Object.keys(payload).filter(k => allowed.includes(k));
        if (!fields.length) return null;

        const setClause = fields.map(f => `${f} = ?`).join(', ');
        const values = [
            ...fields.map(f => {
                if (jsonFields.includes(f)) return JSON.stringify(payload[f]);
                if (boolFields.includes(f)) return payload[f] ? 1 : 0;
                return payload[f];
            }),
            stepId,
            flowId,
        ];

        await pool.query(
            `UPDATE catalog_customizer_steps
             SET ${setClause}, updated_at = CURRENT_TIMESTAMP
             WHERE id = ? AND flow_id = ?`,
            values
        );

        const [rows] = await pool.query(
            `SELECT * FROM catalog_customizer_steps WHERE id = ? LIMIT 1`,
            [stepId]
        );
        if (!rows[0]) return null;

        const step = rows[0];
        step.display_config = _parseJson(step.display_config, {});
        step.capture_fields = _parseJson(step.capture_fields, []);
        step.url_params_to_next = _parseJson(step.url_params_to_next, []);
        step.summary_fields = _parseJson(step.summary_fields, []);
        return step;
    },

    async reorderSteps(flowId, stepIds, connection) {
        await callProcedure(
            'reorder_catalog_steps',
            [flowId, stepIds.join(',')],
            connection
        );
        return true;
    },

    // ── FORM FIELDS CRUD ───────────────────────────────────────

    async getFormFields(stepId) {
        const [rows] = await pool.query(
            `SELECT * FROM catalog_customizer_form_fields
             WHERE step_id = ? ORDER BY field_order ASC`,
            [stepId]
        );
        return rows.map(f => ({
            ...f,
            validation_rules: _parseJson(f.validation_rules, {}),
            options: _parseJson(f.options, []),
        }));
    },

    async upsertFormField(stepId, fieldData) {
        const {
            field_key, field_label, field_type, placeholder,
            is_required, is_visible, field_order, default_value,
            validation_rules, options, section_label, section_icon,
            grid_cols, carry_in_url_param,
        } = fieldData;

        await pool.query(
            `INSERT INTO catalog_customizer_form_fields (
                id, step_id, field_key, field_label, field_type, placeholder,
                is_required, is_visible, field_order, default_value,
                validation_rules, \`options\`, section_label, section_icon,
                grid_cols, carry_in_url_param
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            ON DUPLICATE KEY UPDATE
                field_label        = VALUES(field_label),
                field_type         = VALUES(field_type),
                placeholder        = VALUES(placeholder),
                is_required        = VALUES(is_required),
                is_visible         = VALUES(is_visible),
                field_order        = VALUES(field_order),
                default_value      = VALUES(default_value),
                validation_rules   = VALUES(validation_rules),
                \`options\`        = VALUES(\`options\`),
                section_label      = VALUES(section_label),
                section_icon       = VALUES(section_icon),
                grid_cols          = VALUES(grid_cols),
                carry_in_url_param = VALUES(carry_in_url_param),
                updated_at         = CURRENT_TIMESTAMP`,
            [
                stepId, field_key, field_label, field_type,
                placeholder || null,
                is_required ? 1 : 0,
                is_visible !== false ? 1 : 0,
                field_order,
                default_value || null,
                JSON.stringify(validation_rules || {}),
                JSON.stringify(options || []),
                section_label || null,
                section_icon || null,
                grid_cols || 1,
                carry_in_url_param ? 1 : 0,
            ]
        );

        const [rows] = await pool.query(
            `SELECT * FROM catalog_customizer_form_fields
             WHERE step_id = ? AND field_key = ? LIMIT 1`,
            [stepId, field_key]
        );
        if (!rows[0]) return null;

        const row = rows[0];
        row.validation_rules = _parseJson(row.validation_rules, {});
        row.options = _parseJson(row.options, []);
        return row;
    },

    async deleteFormField(fieldId, stepId) {
        const [result] = await pool.query(
            `DELETE FROM catalog_customizer_form_fields
             WHERE id = ? AND step_id = ?`,
            [fieldId, stepId]
        );
        return result.affectedRows > 0 ? { id: fieldId } : null;
    },

    async bulkUpsertFormFields(stepId, fields) {
        await pool.query(
            `DELETE FROM catalog_customizer_form_fields WHERE step_id = ?`,
            [stepId]
        );
        const results = [];
        for (const f of fields) {
            results.push(await this.upsertFormField(stepId, f));
        }
        return results;
    },

    // ── PRESETS ────────────────────────────────────────────────

    async getPresetTemplates() {
        return FLOW_PRESETS;
    },
};

// ── BUILT-IN FLOW PRESETS ──────────────────────────────────────

const FLOW_PRESETS = [
    {
        id: 'preset_astrologer',
        name: 'Astrologer / Consultant',
        description: 'Service → Package → Schedule → Personal Details (with birth info) → Payment',
        steps: [
            {
                step_order: 1, step_type: 'service_selection', step_label: 'Service',
                display_config: { show_image: true, show_description: true, show_package_count: true, layout: 'list' },
                capture_fields: ['service_id', 'service_name', 'service_image'],
                url_params_to_next: ['service_id'],
                show_summary_card: false,
            },
            {
                step_order: 2, step_type: 'package_selection', step_label: 'Package',
                display_config: { show_original_price: true, show_discount_badge: true, show_duration: true, layout: 'list' },
                capture_fields: ['package_id', 'package_name', 'amount', 'duration'],
                url_params_to_next: ['service_id', 'package_id', 'amount'],
                show_summary_card: true,
                summary_fields: ['service_name', 'package_name'],
            },
            {
                step_order: 3, step_type: 'schedule', step_label: 'Schedule',
                display_config: { show_booking_summary: true, time_slot_interval: 30, time_format: 'HH:mm', show_morning: true, show_afternoon: true, show_evening: true },
                capture_fields: ['scheduled_date', 'scheduled_time'],
                url_params_to_next: ['service_id', 'package_id', 'amount', 'scheduled_date', 'scheduled_time'],
                show_summary_card: true,
                summary_fields: ['service_name', 'package_name', 'amount'],
            },
            {
                step_order: 4, step_type: 'personal_details', step_label: 'Details',
                display_config: { show_section_icons: true },
                capture_fields: ['full_name', 'mobile', 'email', 'date_of_birth', 'time_of_birth', 'place_of_birth', 'gender', 'notes'],
                url_params_to_next: ['service_id', 'package_id', 'amount', 'scheduled_date', 'scheduled_time'],
                show_summary_card: true,
                summary_fields: ['service_name', 'package_name', 'amount', 'scheduled_date', 'scheduled_time'],
                form_fields: [
                    { field_key: 'full_name', field_label: 'Full Name', field_type: 'text', placeholder: 'Your name', is_required: true, field_order: 1, grid_cols: 2, section_label: '👤 Client Details' },
                    { field_key: 'mobile', field_label: 'Mobile', field_type: 'tel', placeholder: '91XXXXXXXXXX', is_required: true, field_order: 2, grid_cols: 2, carry_in_url_param: true },
                    { field_key: 'email', field_label: 'Email', field_type: 'email', placeholder: 'email@example.com', is_required: false, field_order: 3, grid_cols: 1 },
                    { field_key: 'date_of_birth', field_label: 'Date of Birth', field_type: 'date', is_required: true, field_order: 4, grid_cols: 2, section_label: '🌟 Birth Details' },
                    { field_key: 'time_of_birth', field_label: 'Time of Birth', field_type: 'time', is_required: true, field_order: 5, grid_cols: 2 },
                    { field_key: 'place_of_birth', field_label: 'Place of Birth', field_type: 'text', placeholder: 'City, State, Country', is_required: true, field_order: 6, grid_cols: 2 },
                    { field_key: 'gender', field_label: 'Gender', field_type: 'select', is_required: true, field_order: 7, grid_cols: 2, options: [{ label: 'Male', value: 'male' }, { label: 'Female', value: 'female' }, { label: 'Other', value: 'other' }] },
                    { field_key: 'notes', field_label: 'Questions / Notes', field_type: 'textarea', placeholder: 'Any specific questions for this session...', is_required: false, field_order: 8, grid_cols: 1 },
                ],
            },
            {
                step_order: 5, step_type: 'payment', step_label: 'Payment',
                display_config: { show_card_icon: true, show_service_breakdown: true },
                capture_fields: [],
                url_params_to_next: [],
                show_summary_card: false,
            },
        ],
    },
    {
        id: 'preset_restaurant',
        name: 'Restaurant / Food Delivery',
        description: 'Service → Package → Schedule → Personal Details (with delivery address) → Payment',
        steps: [
            {
                step_order: 1, step_type: 'service_selection', step_label: 'Service',
                display_config: { show_image: true, show_description: true, layout: 'grid' },
                capture_fields: ['service_id', 'service_name'],
                url_params_to_next: ['service_id'],
                show_summary_card: false,
            },
            {
                step_order: 2, step_type: 'package_selection', step_label: 'Package',
                display_config: { show_original_price: true, show_discount_badge: true, layout: 'list' },
                capture_fields: ['package_id', 'package_name', 'amount'],
                url_params_to_next: ['service_id', 'package_id', 'amount'],
                show_summary_card: true,
                summary_fields: ['service_name', 'package_name', 'amount'],
            },
            {
                step_order: 3, step_type: 'schedule', step_label: 'Schedule',
                display_config: { show_booking_summary: true, time_slot_interval: 15, time_format: 'HH:mm' },
                capture_fields: ['scheduled_date', 'scheduled_time'],
                url_params_to_next: ['service_id', 'package_id', 'amount', 'scheduled_date', 'scheduled_time'],
                show_summary_card: true,
                summary_fields: ['service_name', 'package_name', 'amount'],
            },
            {
                step_order: 4, step_type: 'personal_details', step_label: 'Details',
                display_config: { show_section_icons: true },
                capture_fields: ['full_name', 'mobile', 'email', 'delivery_address'],
                url_params_to_next: ['service_id', 'package_id', 'amount', 'scheduled_date', 'scheduled_time'],
                show_summary_card: true,
                summary_fields: ['service_name', 'package_name', 'amount', 'scheduled_date', 'scheduled_time'],
                form_fields: [
                    { field_key: 'full_name', field_label: 'Full Name', field_type: 'text', placeholder: 'Your name', is_required: true, field_order: 1, grid_cols: 2, section_label: '👤 Contact Details' },
                    { field_key: 'mobile', field_label: 'Mobile', field_type: 'tel', is_required: true, field_order: 2, grid_cols: 2, carry_in_url_param: true },
                    { field_key: 'email', field_label: 'Email', field_type: 'email', is_required: false, field_order: 3, grid_cols: 1 },
                    { field_key: 'delivery_address', field_label: 'Delivery Address', field_type: 'textarea', placeholder: 'Full delivery address', is_required: true, field_order: 4, grid_cols: 1, section_label: '📦 Delivery' },
                ],
            },
            {
                step_order: 5, step_type: 'payment', step_label: 'Payment',
                display_config: { show_card_icon: true, show_service_breakdown: true },
                capture_fields: [],
                url_params_to_next: [],
                show_summary_card: false,
            },
        ],
    },
    {
        id: 'preset_organization',
        name: 'Organization with Providers',
        description: 'Service → Sub Service → Provider → Package → Schedule → Details → Payment',
        steps: [
            {
                step_order: 1, step_type: 'service_selection', step_label: 'Service',
                display_config: { show_image: true, layout: 'list' },
                capture_fields: ['service_id', 'service_name'],
                url_params_to_next: ['service_id'],
                show_summary_card: false,
            },
            {
                step_order: 2, step_type: 'sub_service_selection', step_label: 'Category',
                display_config: { show_image: true, layout: 'grid' },
                capture_fields: ['sub_service_id', 'sub_service_name'],
                url_params_to_next: ['service_id', 'sub_service_id'],
                show_summary_card: false,
            },
            {
                step_order: 3, step_type: 'provider_selection', step_label: 'Provider',
                display_config: { show_avatar: true, show_bio: true, layout: 'grid' },
                capture_fields: ['provider_id', 'provider_name'],
                url_params_to_next: ['service_id', 'sub_service_id', 'provider_id'],
                show_summary_card: false,
            },
            {
                step_order: 4, step_type: 'package_selection', step_label: 'Package',
                display_config: { show_original_price: true, show_discount_badge: true, layout: 'list' },
                capture_fields: ['package_id', 'package_name', 'amount'],
                url_params_to_next: ['service_id', 'sub_service_id', 'provider_id', 'package_id', 'amount'],
                show_summary_card: true,
                summary_fields: ['service_name', 'provider_name'],
            },
            {
                step_order: 5, step_type: 'schedule', step_label: 'Schedule',
                display_config: { show_booking_summary: true, time_slot_interval: 30 },
                capture_fields: ['scheduled_date', 'scheduled_time'],
                url_params_to_next: ['service_id', 'sub_service_id', 'provider_id', 'package_id', 'amount', 'scheduled_date', 'scheduled_time'],
                show_summary_card: true,
                summary_fields: ['service_name', 'provider_name', 'package_name', 'amount'],
            },
            {
                step_order: 6, step_type: 'personal_details', step_label: 'Details',
                display_config: {},
                capture_fields: ['full_name', 'mobile', 'email'],
                url_params_to_next: ['service_id', 'sub_service_id', 'provider_id', 'package_id', 'amount', 'scheduled_date', 'scheduled_time'],
                show_summary_card: true,
                summary_fields: ['service_name', 'provider_name', 'package_name', 'amount', 'scheduled_date', 'scheduled_time'],
                form_fields: [
                    { field_key: 'full_name', field_label: 'Full Name', field_type: 'text', is_required: true, field_order: 1, grid_cols: 2 },
                    { field_key: 'mobile', field_label: 'Mobile', field_type: 'tel', is_required: true, field_order: 2, grid_cols: 2, carry_in_url_param: true },
                    { field_key: 'email', field_label: 'Email', field_type: 'email', is_required: false, field_order: 3, grid_cols: 1 },
                ],
            },
            {
                step_order: 7, step_type: 'payment', step_label: 'Payment',
                display_config: { show_service_breakdown: true },
                capture_fields: [],
                url_params_to_next: [],
                show_summary_card: false,
            },
        ],
    },
];

module.exports = CatalogCustomizerRepository;