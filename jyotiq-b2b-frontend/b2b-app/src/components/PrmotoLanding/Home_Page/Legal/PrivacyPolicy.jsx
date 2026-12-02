import React from "react";
import "./Legal.css";
import { FaShieldAlt, FaCalendarAlt, FaEnvelope, FaPhone, FaMapMarkerAlt } from "react-icons/fa";
import Navbar from "../Navbar";

const sections = [
  { id: "information-collect", title: "Information We Collect" },
  { id: "how-we-use", title: "How We Use Your Information" },
  { id: "sharing", title: "Sharing of Information" },
  { id: "data-storage", title: "Data Storage & Security" },
  { id: "cookies", title: "Cookies & Tracking" },
  { id: "whatsapp", title: "WhatsApp Data" },
  { id: "your-rights", title: "Your Rights" },
  { id: "third-party", title: "Third-Party Services" },
  { id: "children", title: "Children's Privacy" },
  { id: "changes", title: "Changes to This Policy" },
  { id: "contact", title: "Contact Us" },
];

const PrivacyPolicy = () => {
  return (
    <>
      <Navbar />
      <div className="Legal">

        {/* Hero */}
        <section className="Legal-hero">
          <div className="Legal-hero-bg" />
          <div className="container-fluid px-4 px-lg-5">
            <div className="Legal-hero-content">
              <span className="Legal-badge"><FaShieldAlt /> Privacy Policy</span>
              <h1 className="Legal-hero-title">
                Your Privacy,{" "}
                <span className="Legal-gradient-text">Our Responsibility</span>
              </h1>
              <p style={{ color: "#64748b", fontSize: "0.9375rem", maxWidth: 580, margin: "0 auto" }}>
                We are committed to protecting your personal data and being transparent about
                how we collect, use, and safeguard your information.
              </p>
              <div className="Legal-hero-meta">
                <span className="Legal-hero-meta-item">
                  <FaCalendarAlt className="meta-icon" /> Effective: May 1, 2026
                </span>
                <span className="Legal-hero-meta-item">
                  <FaCalendarAlt className="meta-icon" /> Last Updated: May 8, 2026
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Body */}
        <section className="Legal-body">
          <div className="Legal-layout">

            {/* Sidebar TOC */}
            <aside className="Legal-sidebar">
              <div className="Legal-toc">
                <div className="Legal-toc-title">Table of Contents</div>
                <ul className="Legal-toc-list">
                  {sections.map((s) => (
                    <li key={s.id}>
                      <a href={`#${s.id}`}>{s.title}</a>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>

            {/* Content */}
            <div className="Legal-content">

              <div className="Legal-highlight">
                <p>
                  This Privacy Policy applies to GrovIT ("we", "us", "our") and governs how we
                  collect, process, and protect the personal information of users who access
                  our platform at grovit.in or use any of our services.
                </p>
              </div>

              {/* 1 */}
              <div className="Legal-section" id="information-collect">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">1</span>
                  Information We Collect
                </h2>
                <p>We collect information you provide directly and information generated through your use of our platform:</p>
                <p><strong>Account & Identity Information</strong></p>
                <ul className="Legal-list">
                  <li>Full name, email address, and phone number</li>
                  <li>Business name, GST number, and billing address</li>
                  <li>Password (stored in encrypted form)</li>
                  <li>Profile picture or logo (if uploaded)</li>
                </ul>
                <p><strong>Usage & Platform Data</strong></p>
                <ul className="Legal-list">
                  <li>Campaign data, message content, and automation flows you create</li>
                  <li>WhatsApp contact lists and customer data you upload</li>
                  <li>Orders, catalogue items, booking slots, and review responses</li>
                  <li>Log data including IP address, browser type, and device information</li>
                  <li>Feature usage patterns and session duration</li>
                </ul>
                <p><strong>Payment Information</strong></p>
                <ul className="Legal-list">
                  <li>Transaction IDs and billing history (we do not store card details)</li>
                  <li>Payment processed via Razorpay — governed by their privacy policy</li>
                </ul>
              </div>

              {/* 2 */}
              <div className="Legal-section" id="how-we-use">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">2</span>
                  How We Use Your Information
                </h2>
                <p>We use your data to provide, improve, and secure the GrovIT platform:</p>
                <ul className="Legal-list">
                  <li>Create and manage your GrovIT account</li>
                  <li>Deliver all platform services including WhatsApp automation, campaigns, bookings, reviews, and order management</li>
                  <li>Process payments and send invoices</li>
                  <li>Send transactional emails and platform notifications</li>
                  <li>Provide customer support and respond to queries</li>
                  <li>Analyse usage to improve product features</li>
                  <li>Detect and prevent fraud or misuse</li>
                  <li>Comply with legal and regulatory obligations</li>
                </ul>
                <div className="Legal-highlight">
                  <p>We do not sell your personal data to third parties. Your data is never used for advertising purposes outside the GrovIT platform.</p>
                </div>
              </div>

              {/* 3 */}
              <div className="Legal-section" id="sharing">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">3</span>
                  Sharing of Information
                </h2>
                <p>We share your data only in the following limited circumstances:</p>
                <div className="Legal-table-wrapper">
                  <table className="Legal-table">
                    <thead>
                      <tr>
                        <th>Recipient</th>
                        <th>Purpose</th>
                        <th>Safeguard</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr><td>Meta / WhatsApp Business API</td><td>Send & receive WhatsApp messages</td><td>Meta Business Policy</td></tr>
                      <tr><td>Razorpay</td><td>Payment processing</td><td>PCI-DSS compliant</td></tr>
                      <tr><td>AWS / Google Cloud</td><td>Infrastructure & data hosting</td><td>ISO 27001 certified</td></tr>
                      <tr><td>Intercom / Support Tools</td><td>Customer support</td><td>DPA in place</td></tr>
                      <tr><td>Legal Authorities</td><td>Compliance with court orders</td><td>Only when legally required</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 4 */}
              <div className="Legal-section" id="data-storage">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">4</span>
                  Data Storage & Security
                </h2>
                <p>
                  Your data is stored on secure cloud servers located in India. We implement
                  industry-standard security measures including:
                </p>
                <ul className="Legal-list">
                  <li>256-bit SSL/TLS encryption for all data in transit</li>
                  <li>AES-256 encryption for sensitive data at rest</li>
                  <li>Regular third-party security audits and penetration testing</li>
                  <li>Role-based access control for our internal team</li>
                  <li>Automated daily backups with point-in-time recovery</li>
                </ul>
                <p>
                  We retain your account data for the duration of your subscription and for
                  up to 90 days after account closure, after which it is permanently deleted
                  unless legally required to retain it longer.
                </p>
              </div>

              {/* 5 */}
              <div className="Legal-section" id="cookies">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">5</span>
                  Cookies & Tracking
                </h2>
                <p>GrovIT uses cookies and similar technologies to:</p>
                <ul className="Legal-list">
                  <li>Keep you logged in and maintain session state</li>
                  <li>Remember your preferences and settings</li>
                  <li>Analyse platform usage through anonymised analytics</li>
                  <li>Measure the performance of our marketing pages</li>
                </ul>
                <p>
                  You can control cookie settings through your browser. Disabling essential
                  cookies may affect platform functionality. We do not use third-party
                  advertising cookies on the GrovIT dashboard.
                </p>
              </div>

              {/* 6 */}
              <div className="Legal-section" id="whatsapp">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">6</span>
                  WhatsApp Data
                </h2>
                <p>
                  GrovIT is an official Meta Business Solution Provider. When you use our
                  WhatsApp automation features:
                </p>
                <ul className="Legal-list">
                  <li>Your customer contact lists are stored securely on our servers</li>
                  <li>Message content is transmitted via Meta's official WhatsApp Business API</li>
                  <li>Message logs are retained for 12 months for analytics purposes</li>
                  <li>You are solely responsible for obtaining consent from your customers before messaging them</li>
                  <li>Bulk messaging must comply with WhatsApp's Commerce and Business Policy</li>
                </ul>
                <div className="Legal-warning">
                  <p>⚠️ Sending unsolicited messages through GrovIT violates our Terms of Service and may result in immediate account suspension.</p>
                </div>
              </div>

              {/* 7 */}
              <div className="Legal-section" id="your-rights">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">7</span>
                  Your Rights
                </h2>
                <p>As a GrovIT user, you have the following rights over your personal data:</p>
                <ul className="Legal-list">
                  <li><strong>Access:</strong> Request a copy of the data we hold about you</li>
                  <li><strong>Correction:</strong> Update inaccurate or incomplete data</li>
                  <li><strong>Deletion:</strong> Request erasure of your data (subject to legal retention requirements)</li>
                  <li><strong>Portability:</strong> Export your data in a machine-readable format</li>
                  <li><strong>Objection:</strong> Object to processing of your data for specific purposes</li>
                  <li><strong>Restriction:</strong> Request limited processing in certain circumstances</li>
                </ul>
                <p>To exercise any of these rights, contact us at <strong>privacy@grovit.in</strong>. We will respond within 30 days.</p>
              </div>

              {/* 8 */}
              <div className="Legal-section" id="third-party">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">8</span>
                  Third-Party Services
                </h2>
                <p>
                  GrovIT integrates with third-party services to provide full functionality.
                  These integrations have their own privacy policies:
                </p>
                <ul className="Legal-list">
                  <li>Meta / WhatsApp Business API</li>
                  <li>Google Analytics (anonymised, no personal data)</li>
                  <li>Razorpay Payment Gateway</li>
                  <li>Amazon Web Services (data hosting)</li>
                  <li>Twilio (SMS delivery)</li>
                </ul>
                <p>We are not responsible for the privacy practices of these third-party services.</p>
              </div>

              {/* 9 */}
              <div className="Legal-section" id="children">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">9</span>
                  Children's Privacy
                </h2>
                <p>
                  GrovIT is a business platform intended for users aged 18 and above. We do not
                  knowingly collect personal data from minors. If we become aware that a minor
                  has created an account, we will delete it promptly. Please contact
                  privacy@grovit.in if you believe a minor's data has been submitted.
                </p>
              </div>

              {/* 10 */}
              <div className="Legal-section" id="changes">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">10</span>
                  Changes to This Policy
                </h2>
                <p>
                  We may update this Privacy Policy from time to time. When we make material
                  changes, we will notify you via email and an in-platform notification at least
                  14 days before the changes take effect. Continued use of GrovIT after the
                  effective date constitutes your acceptance of the revised policy.
                </p>
              </div>

              {/* 11 */}
              <div className="Legal-section" id="contact">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">11</span>
                  Contact Us
                </h2>
                <p>For any privacy-related questions, requests, or concerns, reach out to us:</p>
                <div className="Legal-contact-card">
                  <h4>GrovIT Privacy Team</h4>
                  <p>We're committed to addressing your concerns promptly and transparently.</p>
                  <div className="Legal-contact-info">
                    <div className="Legal-contact-info-item"><FaEnvelope /> privacy@grovit.in</div>
                    <div className="Legal-contact-info-item"><FaPhone /> +91 98765 43210</div>
                    <div className="Legal-contact-info-item"><FaMapMarkerAlt /> GrovIT Technologies Pvt. Ltd., Pune, Maharashtra, India</div>
                  </div>
                </div>
              </div>

              <a href="#top" className="Legal-back-top">↑ Back to top</a>
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default PrivacyPolicy;
