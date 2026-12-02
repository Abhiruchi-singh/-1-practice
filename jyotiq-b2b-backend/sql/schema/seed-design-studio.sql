-- Seed mock profiles for Design Studio testing

-- 1. Complete Profile for Tenant 1 (Happy Path Testing)
CALL sp_ds_upsert_business_profile(
    1, -- tenant_id
    'Astrology & Wellness', -- industry
    'Empathetic, Insightful, Professional', -- brand_tone
    '{"primary": "#4A154B", "secondary": "#FFF", "accent": "#FFC107"}', -- brand_colors
    'https://astroraag.com/assets/logo.png', -- logo_url
    'en', -- default_language
    
    'Young Professionals', -- segment_name
    '{"age_range": "22-35", "location": "Urban India", "occupation": "Tech/Corporate"}', -- demographics
    '{"interests": ["astrology", "mindfulness", "career guidance", "meditation"]}', -- psychographics
    '{"challenges": ["work-life balance", "career growth uncertainty", "relationship anxiety"]}', -- pain_points
    '["whatsapp", "instagram"]', -- preferred_channels
    
    '[{"id": "prod_001", "name": "Premium Career Horoscope Report", "price": 499, "currency": "INR"}]', -- product_catalog
    '["Vedic astrology combined with modern analytical guidance", "Experienced certified astrologers", "24-hour turnaround time"]', -- usps
    '[{"id": "off_001", "title": "20% off on first career consult", "code": "CAREER20"}]', -- offers
    'https://astroraag.com', -- website_url
    '{"instagram": "@astroraaga", "facebook": "astroraaga"}', -- social_handles
    
    '[{"id": "camp_001", "name": "New Year Horoscopes 2026", "performance": "4.8% CTR"}]', -- past_campaigns
    '{"average_ctr": "4.2%", "leads_generated": 1200}', -- performance_metrics
    '{"weekly_themes": ["Monday Motivation", "Wednesday Wisdom", "Friday Forecast"]}', -- content_calendar
    
    '["Minimalist Gold", "Vibrant Purple Accent"]', -- preferred_templates
    '["superstitious", "magic", "fortune telling"]', -- excluded_terms
    'Mystical, clean, modern graphics with gold accents', -- image_style
    'https://astroraag.com/guidelines.pdf' -- brand_guidelines_url
);

-- 2. Partial Profile for Tenant 2 (Clarification Flow Testing)
CALL sp_ds_upsert_business_profile(
    2, -- tenant_id
    'Fitness & Nutrition', -- industry
    'Energetic, Direct, Motivating', -- brand_tone
    '{"primary": "#E0FE00", "secondary": "#1E1E1E"}', -- brand_colors
    NULL, -- logo_url
    'en', -- default_language
    
    'Busy Parents', -- segment_name
    '{"age_range": "30-50", "has_children": true}', -- demographics
    '{"interests": ["quick workouts", "healthy family meals"]}', -- psychographics
    '{"challenges": ["lack of time", "low energy"]}', -- pain_points
    '["whatsapp", "email"]', -- preferred_channels
    
    NULL, -- product_catalog
    NULL, -- usps
    NULL, -- offers
    NULL, -- website_url
    NULL, -- social_handles
    
    NULL, -- past_campaigns
    NULL, -- performance_metrics
    NULL, -- content_calendar
    
    NULL, -- preferred_templates
    NULL, -- excluded_terms
    NULL, -- image_style
    NULL -- brand_guidelines_url
);
