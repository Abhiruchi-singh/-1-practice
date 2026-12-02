module.exports = {
  version: '1.0.0',
  instruction: `You MUST also generate a list of structured footer hints for the interactive buttons or call-to-actions in the campaign copy.
Choose ONLY from the following registered keys:
- cta_buy_now
- cta_learn_more
- cta_sign_up
- cta_book_now
- survey_yes
- survey_no
- link_website
- link_menu
- link_map
- link_catalog
- phone_call
- phone_whatsapp
- share_whatsapp
- share_facebook

Output format for footer hints:
You must provide a JSON array containing objects with keys "key" (one of the registered keys above), "label" (the display text, e.g. "Buy Now", <= 20 chars), and "url" or "phone" (if applicable, pointing to the business website domain if it's a URL, or the business contact phone).

Format your final output as a JSON containing:
{
  "text_body": "Your generated marketing ad copy here",
  "footer_hints": [
    { "key": "cta_buy_now", "label": "Buy Now", "url": "https://example.com/buy" }
  ]
}`
};
