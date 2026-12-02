module.exports = {
  // Checklists defining which properties/fields are required for completeness
  minimumChecklist: {
    business_profile: {
      required: ['industry', 'brand_tone']
    },
    audience_segments: {
      required: ['segment_name', 'demographics', 'pain_points']
    },
    business_details: {
      required_any: ['product_catalog', 'usps']
    }
  }
};
