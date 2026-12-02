# Prmoto Chatbot Builder — Complete API Reference
Base URL: https://beta.prmoto.com/api/Chatbot
Authorization: Basic dXNlcjpwYXNz
Content-Type: application/json

═══════════════════════════════════════════════════════════
FLOWS
═══════════════════════════════════════════════════════════

──────────────────────────────────────────────────────────
1. CREATE FLOW
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/createFlow' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "phone_number_id": "1020569384461562",
  "flow_name": "Aadesh Sharma Astrology",
  "welcome_message": "[E:8J+Zjw==] Welcome to Aadesh Sharma Astrology!",
  "fallback_message": "Sorry, I did not understand. Please type Hi to start. [E:8J+Zjw==]"
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Flow Created Successfully",
  "data": { "flow_id": 1 }
}

RESPONSE (error):
{
  "responseCode": "01",
  "responseMessage": "userid, phone_number_id and flow_name are required",
  "data": null
}

──────────────────────────────────────────────────────────
2. GET FLOWS
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/getFlows' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001"
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Flows Fetched Successfully",
  "data": [
    {
      "id": 1,
      "fk_client_id": 1,
      "phone_number_id": "1020569384461562",
      "flow_name": "Aadesh Sharma Astrology",
      "welcome_message": "🙏 Welcome to Aadesh Sharma Astrology!",
      "fallback_message": "Sorry, I did not understand. Please type Hi to start. 🙏",
      "is_active": 1,
      "created_at": "2026-03-16T10:00:00.000Z",
      "updated_at": "2026-03-16T10:00:00.000Z",
      "node_count": 5,
      "session_count": 120
    }
  ]
}

RESPONSE (no data):
{
  "responseCode": "01",
  "responseMessage": "No Flows Found",
  "data": null
}

──────────────────────────────────────────────────────────
3. UPDATE FLOW
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/updateFlow' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "flow_id": 1,
  "flow_name": "Aadesh Sharma Astrology V2",
  "welcome_message": "[E:8J+Zjw==] Welcome! How can I help you today?",
  "fallback_message": "Sorry, I did not understand. [E:8J+YlA==] Type Hi to restart.",
  "is_active": 1
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Flow Updated Successfully",
  "data": null
}

RESPONSE (error):
{
  "responseCode": "01",
  "responseMessage": "Flow Not Found",
  "data": null
}

──────────────────────────────────────────────────────────
4. DELETE FLOW
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/deleteFlow' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "flow_id": 1
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Flow Deleted Successfully",
  "data": null
}

RESPONSE (error):
{
  "responseCode": "01",
  "responseMessage": "Flow Not Found",
  "data": null
}


═══════════════════════════════════════════════════════════
NODES
═══════════════════════════════════════════════════════════

──────────────────────────────────────────────────────────
5. CREATE NODE
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/createNode' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "flow_id": 1,
  "node_key": "welcome",
  "label": "Welcome Menu",
  "trigger_keywords": ["hi","hello","hey","hii","start","namaste"],
  "trigger_button_ids": [],
  "parent_node_id": null,
  "is_root": true,
  "is_fallback": false,
  "sort_order": 1
}'

NOTE — node_key naming convention:
  Root nodes    : "welcome", "main_menu"
  Child nodes   : "vastu_info", "astrology_info", "book_appointment"
  Fallback node : "fallback"  (is_fallback: true)

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Node Created Successfully",
  "data": { "node_id": 1 }
}

RESPONSE (duplicate key):
{
  "responseCode": "01",
  "responseMessage": "Node key already exists in this flow",
  "data": null
}

──────────────────────────────────────────────────────────
6. GET NODES
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/getNodes' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "flow_id": 1
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Nodes Fetched Successfully",
  "data": [
    {
      "id": 1,
      "flow_id": 1,
      "node_key": "welcome",
      "label": "Welcome Menu",
      "trigger_keywords": ["hi","hello","hey","hii","start","namaste"],
      "trigger_button_ids": [],
      "parent_node_id": null,
      "is_root": 1,
      "is_fallback": 0,
      "sort_order": 1,
      "is_active": 1,
      "created_at": "2026-03-16T10:00:00.000Z",
      "response_count": 2
    },
    {
      "id": 2,
      "flow_id": 1,
      "node_key": "vastu_info",
      "label": "Vastu Info",
      "trigger_keywords": [],
      "trigger_button_ids": ["vastu-btn","vastu-consultancy-selection-v3"],
      "parent_node_id": 1,
      "is_root": 0,
      "is_fallback": 0,
      "sort_order": 2,
      "is_active": 1,
      "created_at": "2026-03-16T10:01:00.000Z",
      "response_count": 2
    },
    {
      "id": 5,
      "flow_id": 1,
      "node_key": "fallback",
      "label": "Fallback",
      "trigger_keywords": [],
      "trigger_button_ids": [],
      "parent_node_id": null,
      "is_root": 0,
      "is_fallback": 1,
      "sort_order": 99,
      "is_active": 1,
      "created_at": "2026-03-16T10:05:00.000Z",
      "response_count": 1
    }
  ]
}

──────────────────────────────────────────────────────────
7. UPDATE NODE
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/updateNode' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "node_id": 1,
  "node_key": "welcome",
  "label": "Welcome Menu Updated",
  "trigger_keywords": ["hi","hello","hey","hii","start","namaste","jai hind"],
  "trigger_button_ids": [],
  "parent_node_id": null,
  "is_root": true,
  "is_fallback": false,
  "sort_order": 1,
  "is_active": 1
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Node Updated Successfully",
  "data": null
}

──────────────────────────────────────────────────────────
8. DELETE NODE
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/deleteNode' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "node_id": 2
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Node Deleted Successfully",
  "data": null
}


═══════════════════════════════════════════════════════════
NODE RESPONSES
response_type options: text | interactive_buttons | interactive_list | template | image | payment_link
═══════════════════════════════════════════════════════════

──────────────────────────────────────────────────────────
9. CREATE NODE RESPONSE — type: text
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/createNodeResponse' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "node_id": 1,
  "sort_order": 1,
  "response_type": "text",
  "response_config": {
    "body": "[E:8J+Zjw==] Namaste {{contact_name}}!\n\nWelcome to *Aadesh Sharma Astrology*.\n\nHow can I help you today?"
  }
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Response Created Successfully",
  "data": { "response_id": 1 }
}

──────────────────────────────────────────────────────────
10. CREATE NODE RESPONSE — type: interactive_buttons (max 3 buttons)
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/createNodeResponse' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "node_id": 1,
  "sort_order": 2,
  "response_type": "interactive_buttons",
  "response_config": {
    "header": "Our Services",
    "body": "Please choose a service [E:8J+Rhw==]",
    "footer": "Powered by Prmoto",
    "buttons": [
      { "id": "astrology-btn",        "title": "[E:8J+Urg==] Astrology" },
      { "id": "vastu-btn",            "title": "[E:8J+PoA==] Vastu" },
      { "id": "book-appointment-btn", "title": "[E:8J+ThQ==] Book Appointment" }
    ]
  }
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Response Created Successfully",
  "data": { "response_id": 2 }
}

──────────────────────────────────────────────────────────
11. CREATE NODE RESPONSE — type: interactive_list (max 10 rows per section)
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/createNodeResponse' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "node_id": 2,
  "sort_order": 1,
  "response_type": "interactive_list",
  "response_config": {
    "body": "Please select your preferred slot",
    "button_text": "View Slots",
    "footer": "Tap to select",
    "sections": [
      {
        "title": "Morning",
        "rows": [
          { "id": "slot-10am", "title": "10:00 AM", "description": "Available" },
          { "id": "slot-11am", "title": "11:00 AM", "description": "Available" }
        ]
      },
      {
        "title": "Evening",
        "rows": [
          { "id": "slot-5pm", "title": "05:00 PM", "description": "Available" },
          { "id": "slot-6pm", "title": "06:00 PM", "description": "Available" }
        ]
      }
    ]
  }
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Response Created Successfully",
  "data": { "response_id": 3 }
}

──────────────────────────────────────────────────────────
12. CREATE NODE RESPONSE — type: template
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/createNodeResponse' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "node_id": 3,
  "sort_order": 1,
  "response_type": "template",
  "response_config": {
    "template_name": "welcome_msg",
    "language_code": "en",
    "header_params": [],
    "body_params": ["{{contact_name}}"]
  }
}'

──────────────────────────────────────────────────────────
13. CREATE NODE RESPONSE — type: image
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/createNodeResponse' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "node_id": 4,
  "sort_order": 1,
  "response_type": "image",
  "response_config": {
    "image_url": "https://example.com/services_brochure.jpg",
    "caption": "Our Services [E:8J+MlA==] — Astrology, Vastu, Numerology and more."
  }
}'

──────────────────────────────────────────────────────────
14. CREATE NODE RESPONSE — type: payment_link
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/createNodeResponse' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "node_id": 5,
  "sort_order": 1,
  "response_type": "payment_link",
  "response_config": {
    "body": "Dear {{contact_name}}, please pay [E:e2Ftb3VudH0=] using the link below:\n\n{{payment_link}}\n\nThank you! [E:8J+Zjw==]"
  }
}'

──────────────────────────────────────────────────────────
15. GET NODE RESPONSES
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/getNodeResponses' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "node_id": 1
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Responses Fetched Successfully",
  "data": [
    {
      "id": 1,
      "node_id": 1,
      "sort_order": 1,
      "response_type": "text",
      "response_config": {
        "body": "🙏 Namaste {{contact_name}}!\n\nWelcome to *Aadesh Sharma Astrology*.\n\nHow can I help you today?"
      },
      "is_active": 1,
      "created_at": "2026-03-16T10:00:00.000Z"
    },
    {
      "id": 2,
      "node_id": 1,
      "sort_order": 2,
      "response_type": "interactive_buttons",
      "response_config": {
        "header": "Our Services",
        "body": "Please choose a service 👇",
        "footer": "Powered by Prmoto",
        "buttons": [
          { "id": "astrology-btn",        "title": "🔮 Astrology" },
          { "id": "vastu-btn",            "title": "🏠 Vastu" },
          { "id": "book-appointment-btn", "title": "📅 Book Appointment" }
        ]
      },
      "is_active": 1,
      "created_at": "2026-03-16T10:00:00.000Z"
    }
  ]
}

──────────────────────────────────────────────────────────
16. UPDATE NODE RESPONSE
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/updateNodeResponse' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "response_id": 1,
  "sort_order": 1,
  "response_type": "text",
  "response_config": {
    "body": "[E:8J+Zjw==] Hello {{contact_name}}! Welcome back to *Aadesh Sharma Astrology*."
  },
  "is_active": 1
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Response Updated Successfully",
  "data": null
}

──────────────────────────────────────────────────────────
17. DELETE NODE RESPONSE
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/deleteNodeResponse' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "response_id": 1
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Response Deleted Successfully",
  "data": null
}


═══════════════════════════════════════════════════════════
BUILDER — LOAD FULL FLOW
═══════════════════════════════════════════════════════════

──────────────────────────────────────────────────────────
18. GET FULL FLOW (use this to load entire chatbot in builder UI)
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/getFullFlow' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "flow_id": 1
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Flow Fetched Successfully",
  "data": {
    "flow": {
      "id": 1,
      "fk_client_id": 1,
      "phone_number_id": "1020569384461562",
      "flow_name": "Aadesh Sharma Astrology",
      "welcome_message": "🙏 Welcome to Aadesh Sharma Astrology!",
      "fallback_message": "Sorry, I did not understand. Type Hi to restart. 🙏",
      "is_active": 1,
      "created_at": "2026-03-16T10:00:00.000Z",
      "updated_at": "2026-03-16T10:00:00.000Z"
    },
    "nodes": [
      {
        "id": 1,
        "flow_id": 1,
        "node_key": "welcome",
        "label": "Welcome Menu",
        "trigger_keywords": ["hi","hello","hey","hii","start","namaste"],
        "trigger_button_ids": [],
        "parent_node_id": null,
        "is_root": 1,
        "is_fallback": 0,
        "sort_order": 1,
        "is_active": 1,
        "responses": [
          {
            "id": 1,
            "node_id": 1,
            "sort_order": 1,
            "response_type": "text",
            "response_config": {
              "body": "🙏 Namaste {{contact_name}}!\n\nWelcome to *Aadesh Sharma Astrology*."
            },
            "is_active": 1
          },
          {
            "id": 2,
            "node_id": 1,
            "sort_order": 2,
            "response_type": "interactive_buttons",
            "response_config": {
              "body": "Please choose a service 👇",
              "footer": "Powered by Prmoto",
              "buttons": [
                { "id": "astrology-btn",        "title": "🔮 Astrology" },
                { "id": "vastu-btn",            "title": "🏠 Vastu" },
                { "id": "book-appointment-btn", "title": "📅 Book Appointment" }
              ]
            },
            "is_active": 1
          }
        ]
      },
      {
        "id": 2,
        "flow_id": 1,
        "node_key": "vastu_info",
        "label": "Vastu Info",
        "trigger_keywords": [],
        "trigger_button_ids": ["vastu-btn","vastu-consultancy-selection-v3"],
        "parent_node_id": 1,
        "is_root": 0,
        "is_fallback": 0,
        "sort_order": 2,
        "is_active": 1,
        "responses": [
          {
            "id": 3,
            "node_id": 2,
            "sort_order": 1,
            "response_type": "text",
            "response_config": {
              "body": "🏠 *Vastu Consultancy*\n\n✅ Home Vastu\n✅ Office Vastu\n✅ Factory Vastu"
            },
            "is_active": 1
          }
        ]
      },
      {
        "id": 5,
        "flow_id": 1,
        "node_key": "fallback",
        "label": "Fallback",
        "trigger_keywords": [],
        "trigger_button_ids": [],
        "parent_node_id": null,
        "is_root": 0,
        "is_fallback": 1,
        "sort_order": 99,
        "is_active": 1,
        "responses": [
          {
            "id": 8,
            "node_id": 5,
            "sort_order": 1,
            "response_type": "text",
            "response_config": {
              "body": "Sorry {{contact_name}}, I did not understand. 😔\n\nType *Hi* to start again. 🙏"
            },
            "is_active": 1
          }
        ]
      }
    ]
  }
}


═══════════════════════════════════════════════════════════
SESSIONS & ANALYTICS
═══════════════════════════════════════════════════════════

──────────────────────────────────────────────────────────
19. GET SESSIONS
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/getSessions' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "flow_id": 1,
  "start_date": "2026-03-01",
  "end_date": "2026-03-31"
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Sessions Fetched Successfully",
  "data": [
    {
      "id": 1,
      "phone_number_id": "1020569384461562",
      "contact_wa_id": "919168805979",
      "contact_name": "Suhas S Suryavanshi",
      "flow_id": 1,
      "flow_name": "Aadesh Sharma Astrology",
      "current_node_id": 3,
      "current_node_label": "Book Appointment",
      "last_message_at": "2026-03-16T18:30:00.000Z",
      "is_active": 1,
      "created_at": "2026-03-16T10:00:00.000Z",
      "message_count": 12
    }
  ]
}

──────────────────────────────────────────────────────────
20. GET SESSION MESSAGES (chat history of one user)
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/getSessionMessages' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "session_id": 1
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Messages Fetched Successfully",
  "data": [
    {
      "id": 1,
      "session_id": 1,
      "direction": "inbound",
      "message_type": "text",
      "message_content": { "body": "Hi", "button_id": null },
      "wa_message_id": "wamid.HBgMOTE5...",
      "created_at": "2026-03-16T10:00:00.000Z"
    },
    {
      "id": 2,
      "session_id": 1,
      "direction": "outbound",
      "message_type": "text",
      "message_content": {
        "body": "🙏 Namaste Suhas!\n\nWelcome to *Aadesh Sharma Astrology*."
      },
      "wa_message_id": null,
      "created_at": "2026-03-16T10:00:01.000Z"
    },
    {
      "id": 3,
      "session_id": 1,
      "direction": "outbound",
      "message_type": "interactive_buttons",
      "message_content": {
        "body": "Please choose a service 👇",
        "buttons": [
          { "id": "astrology-btn", "title": "🔮 Astrology" },
          { "id": "vastu-btn",     "title": "🏠 Vastu" }
        ]
      },
      "wa_message_id": null,
      "created_at": "2026-03-16T10:00:02.000Z"
    },
    {
      "id": 4,
      "session_id": 1,
      "direction": "inbound",
      "message_type": "interactive",
      "message_content": { "body": "Vastu", "button_id": "vastu-btn" },
      "wa_message_id": "wamid.HBgMOTE5...",
      "created_at": "2026-03-16T10:01:00.000Z"
    }
  ]
}

──────────────────────────────────────────────────────────
21. GET FLOW ANALYTICS
──────────────────────────────────────────────────────────
curl --location 'https://beta.prmoto.com/api/Chatbot/getFlowAnalytics' \
--header 'Content-Type: application/json' \
--header 'Authorization: Basic dXNlcjpwYXNz' \
--data '{
  "userid": "A1001",
  "flow_id": 1
}'

RESPONSE (success):
{
  "responseCode": "00",
  "responseMessage": "Analytics Fetched Successfully",
  "data": [
    {
      "node_id": 1,
      "node_key": "welcome",
      "label": "Welcome Menu",
      "is_root": 1,
      "is_fallback": 0,
      "total_sessions_reached": 120,
      "today_count": 8,
      "last_7_days": 45
    },
    {
      "node_id": 2,
      "node_key": "vastu_info",
      "label": "Vastu Info",
      "is_root": 0,
      "is_fallback": 0,
      "total_sessions_reached": 54,
      "today_count": 3,
      "last_7_days": 20
    },
    {
      "node_id": 5,
      "node_key": "fallback",
      "label": "Fallback",
      "is_root": 0,
      "is_fallback": 1,
      "total_sessions_reached": 12,
      "today_count": 1,
      "last_7_days": 5
    }
  ]
}


═══════════════════════════════════════════════════════════
COMMON ERROR RESPONSES (all APIs)
═══════════════════════════════════════════════════════════

Invalid User:
{ "responseCode": "01", "responseMessage": "Invalid User", "data": null }

Missing required fields:
{ "responseCode": "01", "responseMessage": "userid and flow_id are required", "data": null }

Server / DB error:
{ "responseCode": "02", "responseMessage": "<error message>", "data": null }

Unauthorized:
{ "responseCode": "401", "responseMessage": "UnAuthorized", "data": null }


═══════════════════════════════════════════════════════════
VARIABLE REFERENCE
═══════════════════════════════════════════════════════════

{{contact_name}}   → WhatsApp display name of the user
{{wa_id}}          → WhatsApp number of the user (e.g. 919168805979)
{{business_name}}  → flow_name of the chatbot
{{amount}}         → from session_data (set programmatically)
{{payment_link}}   → from session_data (set programmatically)

EMOJI ENCODING REFERENCE:
  🙏  → [E:8J+Zjw==]
  👇  → [E:8J+Rhw==]
  🔮  → [E:8J+Urg==]
  🏠  → [E:8J+PoA==]
  📅  → [E:8J+ThQ==]
  ✅  → [E:4pyF]
  😔  → [E:8J+YlA==]
  ⭐  → [E:4pmu]
  💰  → [E:8J+SsA==]
  📞  → [E:8J+Tng==]
  🎉  → [E:8J+OiQ==]

response_type values:
  text                → plain WhatsApp text message
  interactive_buttons → reply buttons (max 3)
  interactive_list    → scrollable list (max 10 rows per section)
  template            → approved WhatsApp template
  image               → image with optional caption
  payment_link        → text message with payment URL
