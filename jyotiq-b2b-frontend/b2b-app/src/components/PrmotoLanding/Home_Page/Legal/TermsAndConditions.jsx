import React from "react";
import "./Legal.css";
import { FaFileContract, FaCalendarAlt, FaEnvelope, FaPhone, FaMapMarkerAlt } from "react-icons/fa";
import Navbar from "../Navbar";

const sections = [
  { id: "acceptance", title: "Acceptance of Terms" },
  { id: "eligibility", title: "Eligibility" },
  { id: "account", title: "Account Registration" },
  { id: "services", title: "Our Services" },
  { id: "acceptable-use", title: "Acceptable Use Policy" },
  { id: "whatsapp-policy", title: "WhatsApp Messaging Policy" },
  { id: "subscription", title: "Subscription & Billing" },
  { id: "ip", title: "Intellectual Property" },
  { id: "liability", title: "Limitation of Liability" },
  { id: "termination", title: "Termination" },
  { id: "governing-law", title: "Governing Law" },
  { id: "contact", title: "Contact Us" },
];

const TermsAndConditions = () => {
  return (
    <>
      <Navbar />
      <div className="Legal">

        {/* Hero */}
        <section className="Legal-hero">
          <div className="Legal-hero-bg" />
          <div className="container-fluid px-4 px-lg-5">
            <div className="Legal-hero-content">
              <span className="Legal-badge"><FaFileContract /> Terms & Conditions</span>
              <h1 className="Legal-hero-title">
                Clear Terms,{" "}
                <span className="Legal-gradient-text">No Surprises</span>
              </h1>
              <p style={{ color: "#64748b", fontSize: "0.9375rem", maxWidth: 580, margin: "0 auto" }}>
                Please read these Terms and Conditions carefully before using the GrovIT
                platform. By accessing or using our services, you agree to be bound by these terms.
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

            {/* Sidebar */}
            <aside className="Legal-sidebar">
              <div className="Legal-toc">
                <div className="Legal-toc-title">Table of Contents</div>
                <ul className="Legal-toc-list">
                  {sections.map((s) => (
                    <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>
                  ))}
                </ul>
              </div>
            </aside>

            {/* Content */}
            <div className="Legal-content">

              <div className="Legal-highlight">
                <p>
                  These Terms and Conditions ("Terms") govern your use of the GrovIT platform
                  operated by GrovIT Technologies Pvt. Ltd. ("GrovIT", "we", "us"). By
                  registering an account or using any GrovIT service, you agree to these Terms in full.
                </p>
              </div>

              {/* 1 */}
              <div className="Legal-section" id="acceptance">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">1</span>
                  Acceptance of Terms
                </h2>
                <p>
                  By accessing the GrovIT website (grovit.in) or using any of our services,
                  you confirm that you have read, understood, and agree to be bound by these
                  Terms and our Privacy Policy.
                </p>
                <p>
                  If you are using GrovIT on behalf of a business or organisation, you
                  represent and warrant that you have the authority to bind that entity to
                  these Terms.
                </p>
              </div>

              {/* 2 */}
              <div className="Legal-section" id="eligibility">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">2</span>
                  Eligibility
                </h2>
                <p>To use GrovIT, you must:</p>
                <ul className="Legal-list">
                  <li>Be at least 18 years of age</li>
                  <li>Be a legally registered business or an individual acting in a commercial capacity</li>
                  <li>Have the legal capacity to enter into a binding contract under applicable law</li>
                  <li>Not be prohibited from using our services under any applicable law</li>
                </ul>
                <p>GrovIT reserves the right to refuse service to anyone who does not meet these requirements.</p>
              </div>

              {/* 3 */}
              <div className="Legal-section" id="account">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">3</span>
                  Account Registration
                </h2>
                <p>When you create an account on GrovIT, you agree to:</p>
                <ul className="Legal-list">
                  <li>Provide accurate, current, and complete information</li>
                  <li>Keep your account credentials confidential and not share them with others</li>
                  <li>Notify us immediately at support@grovit.in of any unauthorised access</li>
                  <li>Be responsible for all activity that occurs under your account</li>
                  <li>Maintain only one account per business entity</li>
                </ul>
                <div className="Legal-warning">
                  <p>⚠️ GrovIT will never ask for your password via email or phone. Do not share your login credentials with anyone claiming to be GrovIT support.</p>
                </div>
              </div>

              {/* 4 */}
              <div className="Legal-section" id="services">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">4</span>
                  Our Services
                </h2>
                <p>GrovIT provides an all-in-one business automation platform comprising the following modules:</p>
                <div className="Legal-table-wrapper">
                  <table className="Legal-table">
                    <thead>
                      <tr><th>Module</th><th>Description</th></tr>
                    </thead>
                    <tbody>
                      <tr><td>WhatsApp Automation</td><td>AI-powered chat flows, campaigns, and multi-agent inbox via official WhatsApp Business API</td></tr>
                      <tr><td>Campaign Automation</td><td>Multi-channel campaign scheduling, A/B testing, and analytics</td></tr>
                      <tr><td>Catalogue & Orders</td><td>Product catalogue management, one-click checkout, and order tracking</td></tr>
                      <tr><td>Review Management</td><td>Aggregated review monitoring, response tools, and sentiment analysis</td></tr>
                      <tr><td>Booking Management</td><td>Online booking pages, availability management, and automated reminders</td></tr>
                      <tr><td>Content Management</td><td>Content calendar, multi-platform scheduling, and performance analytics</td></tr>
                    </tbody>
                  </table>
                </div>
                <p>
                  Service availability is subject to your active subscription plan. GrovIT
                  reserves the right to modify, update, or discontinue any feature with
                  reasonable prior notice.
                </p>
              </div>

              {/* 5 */}
              <div className="Legal-section" id="acceptable-use">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">5</span>
                  Acceptable Use Policy
                </h2>
                <p>You agree NOT to use GrovIT to:</p>
                <ul className="Legal-list">
                  <li>Send spam, unsolicited messages, or bulk messages without proper recipient consent</li>
                  <li>Distribute malware, viruses, or any harmful code</li>
                  <li>Engage in phishing, fraud, or deceptive practices</li>
                  <li>Violate any applicable local, national, or international law or regulation</li>
                  <li>Infringe on the intellectual property rights of any third party</li>
                  <li>Harass, threaten, or harm any individual or group</li>
                  <li>Reverse engineer, decompile, or attempt to extract the source code of GrovIT</li>
                  <li>Use automated scripts to scrape or extract data from the platform</li>
                  <li>Resell or white-label GrovIT services without a written agreement</li>
                </ul>
                <p>Violation of this policy may result in immediate suspension or permanent termination of your account without refund.</p>
              </div>

              {/* 6 */}
              <div className="Legal-section" id="whatsapp-policy">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">6</span>
                  WhatsApp Messaging Policy
                </h2>
                <p>
                  GrovIT operates as an official Meta Business Solution Provider. All WhatsApp
                  messaging through our platform must comply with Meta's WhatsApp Business
                  and Commerce Policies. Specifically, you must:
                </p>
                <ul className="Legal-list">
                  <li>Obtain explicit opt-in consent from all recipients before sending WhatsApp messages</li>
                  <li>Provide a clear and easy opt-out mechanism in every campaign</li>
                  <li>Only send approved message templates for marketing campaigns</li>
                  <li>Not send prohibited content including adult content, gambling, weapons, or regulated substances</li>
                  <li>Maintain your WhatsApp Business Account in good standing with Meta</li>
                </ul>
                <div className="Legal-warning">
                  <p>⚠️ GrovIT is not responsible for suspension of your WhatsApp Business Account by Meta due to policy violations. Such suspensions do not entitle you to a refund.</p>
                </div>
              </div>

              {/* 7 */}
              <div className="Legal-section" id="subscription">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">7</span>
                  Subscription & Billing
                </h2>
                <p>GrovIT offers monthly and annual subscription plans. By subscribing, you agree that:</p>
                <ul className="Legal-list">
                  <li>Subscription fees are billed in advance at the start of each billing cycle</li>
                  <li>All prices are in Indian Rupees (INR) and inclusive of applicable taxes</li>
                  <li>Plan upgrades take effect immediately; downgrades take effect at the next billing cycle</li>
                  <li>Failed payments may result in service suspension after a 3-day grace period</li>
                  <li>Annual plans are non-transferable and cannot be paused</li>
                </ul>
                <p>For detailed refund terms, please refer to our <a href="/refund-policy" style={{color:"#6366f1", fontWeight:700}}>Refund Policy</a>.</p>
              </div>

              {/* 8 */}
              <div className="Legal-section" id="ip">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">8</span>
                  Intellectual Property
                </h2>
                <p>
                  All content, software, designs, trademarks, logos, and technology on the
                  GrovIT platform are the exclusive intellectual property of GrovIT
                  Technologies Pvt. Ltd. and are protected under applicable IP laws.
                </p>
                <p>
                  You retain full ownership of the content, data, and customer information
                  you upload to GrovIT. By uploading content, you grant GrovIT a limited,
                  non-exclusive licence to process and display that content solely for the
                  purpose of delivering our services to you.
                </p>
                <p>You must not use GrovIT's brand, logo, or trademarks without prior written consent.</p>
              </div>

              {/* 9 */}
              <div className="Legal-section" id="liability">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">9</span>
                  Limitation of Liability
                </h2>
                <p>
                  To the maximum extent permitted by applicable law, GrovIT shall not be
                  liable for any indirect, incidental, special, consequential, or punitive
                  damages arising from your use of the platform, including but not limited to:
                </p>
                <ul className="Legal-list">
                  <li>Loss of business, revenue, or profits</li>
                  <li>Loss of data or system downtime</li>
                  <li>WhatsApp account suspension by Meta</li>
                  <li>Failure of third-party integrations</li>
                  <li>Unauthorised access to your account resulting from your own negligence</li>
                </ul>
                <p>
                  Our total liability for any claim arising from the use of GrovIT shall
                  not exceed the total fees paid by you in the three months preceding the claim.
                </p>
              </div>

              {/* 10 */}
              <div className="Legal-section" id="termination">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">10</span>
                  Termination
                </h2>
                <p>
                  You may cancel your GrovIT account at any time from your account settings.
                  Upon cancellation, your subscription will remain active until the end of
                  the current billing period.
                </p>
                <p>
                  GrovIT reserves the right to suspend or terminate your account immediately
                  without notice if you violate these Terms, engage in fraudulent activity,
                  or cause harm to other users or the platform.
                </p>
                <p>
                  Upon termination, your data will be retained for 90 days before permanent
                  deletion, allowing you to export your data.
                </p>
              </div>

              {/* 11 */}
              <div className="Legal-section" id="governing-law">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">11</span>
                  Governing Law
                </h2>
                <p>
                  These Terms shall be governed by and construed in accordance with the
                  laws of India. Any disputes arising from or in connection with these Terms
                  shall be subject to the exclusive jurisdiction of the courts in Pune,
                  Maharashtra, India.
                </p>
                <p>
                  We encourage resolution of disputes through direct communication first.
                  Contact us at legal@grovit.in before initiating any formal proceedings.
                </p>
              </div>

              {/* 12 */}
              <div className="Legal-section" id="contact">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">12</span>
                  Contact Us
                </h2>
                <p>For questions about these Terms, reach out to our legal team:</p>
                <div className="Legal-contact-card">
                  <h4>GrovIT Legal Team</h4>
                  <p>We aim to respond to all legal enquiries within 5 business days.</p>
                  <div className="Legal-contact-info">
                    <div className="Legal-contact-info-item"><FaEnvelope /> legal@grovit.in</div>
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

export default TermsAndConditions;
