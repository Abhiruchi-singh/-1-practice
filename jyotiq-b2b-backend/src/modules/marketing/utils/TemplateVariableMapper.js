// TemplateVariableMapper.js

class TemplateVariableMapper {
    /**
     * Convert named placeholders in components to numeric {{1}}, {{2}}, ...
     * Returns { components, variableOrder, originalBody }
     */
    static toMetaComponents(components) {
        if (!Array.isArray(components)) {
            return { components, variableOrder: [], originalBody: null };
        }

        let variableOrder = [];
        let originalBody = null;

        // IMPORTANT: single escaping, as real JS code:
        const placeholderRegex = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

        const newComponents = components.map(component => {
            if (component.type !== 'BODY' || typeof component.text !== 'string') {
                return { ...component };
            }

            if (originalBody === null) {
                originalBody = component.text;
            }

            let bodyText = component.text;
            const seen = new Set();

            let match;
            while ((match = placeholderRegex.exec(bodyText)) !== null) {
                const varName = match[1];
                if (!seen.has(varName)) {
                    seen.add(varName);
                    variableOrder.push(varName);
                }
            }

            const mappedText = bodyText.replace(placeholderRegex, (_full, varName) => {
                const index = variableOrder.indexOf(varName);
                if (index === -1) return `{{${varName}}}`;
                return `{{${index + 1}}}`;
            });

            const newComponent = { ...component, text: mappedText };

            if (component.example) {
                newComponent.example = component.example;
            }

            return newComponent;
        });

        return { components: newComponents, variableOrder, originalBody };
    }

    static toMetaValues(variableOrder, namedValues) {
        if (!Array.isArray(variableOrder)) return [];
        if (!namedValues || typeof namedValues !== 'object') return [];

        return variableOrder.map(name => {
            if (!(name in namedValues)) {
                return null;
            }
            return namedValues[name];
        });
    }

    /**
     * Extract positional variables {{1}}, {{2}}, etc.
     */
    static extractPositionalVariablesFromComponents(components) {
        if (!Array.isArray(components)) return [];

        const placeholderRegex = /\{\{\s*(\d+)\s*\}\}/g;
        const seen = new Set();
        const order = [];

        for (const comp of components) {
            if (!comp || typeof comp.text !== 'string') continue;

            let match;
            while ((match = placeholderRegex.exec(comp.text)) !== null) {
                const indexStr = match[1];
                if (!seen.has(indexStr)) {
                    seen.add(indexStr);
                    order.push(indexStr);
                }
            }
        }

        return order; // ['1', '2', '3']
    }

    /**
     * Build frontend-friendly template objects using DB mapping when available.
     * dbVariableMap shape: { [templateName]: { originalBody, variableOrder } }
     */
    static mapMetaTemplatesForFrontend(templates, dbVariableMap = {}) {
        if (!Array.isArray(templates)) return templates;

        return templates.map(tpl => {
            const mapping = tpl.name ? dbVariableMap[tpl.name] : null;
            const hasMapping =
                mapping &&
                Array.isArray(mapping.variableOrder) &&
                mapping.variableOrder.length > 0;

            // If no components, just return as is
            if (!Array.isArray(tpl.components)) {
                return tpl;
            }

            const newComponents = tpl.components.map(comp => {
                const copyComp = { ...comp };

                // Only attach to BODY (you can extend to HEADER TEXT if needed)
                if (copyComp.type === 'BODY' && typeof copyComp.text === 'string') {
                    // First, get positional vars for this component
                    const positionalVars =
                        TemplateVariableMapper.extractPositionalVariablesFromComponents([copyComp]);
                    // Fallback names if no DB mapping
                    let variableNames = positionalVars.map(idx => `var_${idx}`);

                    if (hasMapping) {
                        variableNames = mapping.variableOrder;
                        copyComp.named_text = mapping.originalBody || null;
                    }

                    copyComp.variables = variableNames;
                }

                return copyComp;
            });

            return {
                ...tpl,
                components: newComponents
            };
        });
    }
}

module.exports = TemplateVariableMapper;