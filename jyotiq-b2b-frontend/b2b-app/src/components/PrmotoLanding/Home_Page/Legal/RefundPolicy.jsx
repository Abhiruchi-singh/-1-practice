import React from "react";
import "./Legal.css";
import { FaUndoAlt, FaCalendarAlt, FaEnvelope } from "react-icons/fa";
import Navbar from "../Navbar";

const sections = [
  { id: "overview", title: "Overview" },
  { id: "monthly-plans", title: "Monthly Plan Refunds" },
  { id: "annual-plans", title: "Annual Plan Refunds" },
  { id: "free-trial", title: "Free Trial Policy" },
  { id: "eligible-refunds", title: "Eligible Refund Scenarios" },
  { id: "non-refundable", title: "Non-Refundable Scenarios" },
  { id: "whatsapp-credits", title: "WhatsApp Message Credits" },
  { id: "process", title: "How to Request a Refund" },
  { id: "timeline", title: "Refund Timeline" },
  { id: "disputes", title: "Billing Disputes" },
  { id: "contact", title: "Contact Us" },
];

const RefundPolicy = () => {
  return (
    <>
      <Navbar />
      <div className="Legal">

        {/* Hero */}
        <section className="Legal-hero">
          <div className="Legal-hero-bg" />
          <div className="container-fluid px-4 px-lg-5">
            <div className="Legal-hero-content">
              <span className="Legal-badge"><FaUndoAlt /> Refund Policy</span>
              <h1 className="Legal-hero-title">
                Fair Refunds,{" "}
                <span className="Legal-gradient-text">Zero Hassle</span>
              </h1>
              <p style={{ color: "#64748b", fontSize: "0.9375rem", maxWidth: 580, margin: "0 auto" }}>
                We want you to be completely satisfied with GrovIT. If something isn't right,
                we'll work with you to make it right — and our refund process is simple and transparent.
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
                  This Refund Policy applies to all paid subscriptions and add-on purchases
                  made on the GrovIT platform. Please read this policy carefully before
                  subscribing. All refund decisions are at the sole discretion of GrovIT.
                </p>
              </div>

              {/* 1 */}
              <div className="Legal-section" id="overview">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">1</span>
                  Overview
                </h2>
                <p>
                  GrovIT offers subscription-based pricing for its all-in-one marketing
                  automation platform. Since our services are delivered digitally and
                  immediately upon subscription, refunds are generally not provided once
                  a billing cycle has commenced — except in the specific circumstances
                  outlined below.
                </p>
                <div className="Legal-success">
                  <p>✓ We offer a 14-day free trial on all plans. No credit card is required. We strongly encourage you to evaluate GrovIT thoroughly during your trial before subscribing.</p>
                </div>
              </div>

              {/* 2 */}
              <div className="Legal-section" id="monthly-plans">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">2</span>
                  Monthly Plan Refunds
                </h2>
                <p>For monthly subscriptions:</p>
                <ul className="Legal-list">
                  <li>Monthly plans are <strong>non-refundable</strong> once the billing cycle has started</li>
                  <li>You may cancel your monthly plan at any time from account settings</li>
                  <li>Upon cancellation, your account remains active until the end of the current billing month</li>
                  <li>No partial refunds are issued for unused days in a monthly plan</li>
                </ul>
                <div className="Legal-highlight">
                  <p>Example: If you are billed on the 1st of the month and cancel on the 10th, your account remains active until the 31st. No refund is issued for the remaining 21 days.</p>
                </div>
              </div>

              {/* 3 */}
              <div className="Legal-section" id="annual-plans">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">3</span>
                  Annual Plan Refunds
                </h2>
                <p>For annual subscriptions, the following refund schedule applies:</p>
                <div className="Legal-table-wrapper">
                  <table className="Legal-table">
                    <thead>
                      <tr>
                        <th>Time Since Purchase</th>
                        <th>Refund Eligibility</th>
                        <th>Amount Refunded</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Within 7 days</td>
                        <td>✓ Eligible (if &lt;100 messages sent)</td>
                        <td>100% of plan amount</td>
                      </tr>
                      <tr>
                        <td>8–30 days</td>
                        <td>✓ Eligible (service failure only)</td>
                        <td>Pro-rata for unused months</td>
                      </tr>
                      <tr>
                        <td>31–90 days</td>
                        <td>⚠️ Case-by-case basis</td>
                        <td>Partial at GrovIT's discretion</td>
                      </tr>
                      <tr>
                        <td>After 90 days</td>
                        <td>✗ Not eligible</td>
                        <td>No refund</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p>
                  Annual plan refunds within the 7-day window require that fewer than 100
                  WhatsApp messages have been sent and no campaign has been published to
                  more than 500 contacts.
                </p>
              </div>

              {/* 4 */}
              <div className="Legal-section" id="free-trial">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">4</span>
                  Free Trial Policy
                </h2>
                <p>GrovIT provides a <strong>14-day free trial</strong> on all plans with the following conditions:</p>
                <ul className="Legal-list">
                  <li>No credit card or payment information required to start the trial</li>
                  <li>Full access to all features included in the selected plan tier</li>
                  <li>Trial automatically ends after 14 days — no automatic charge</li>
                  <li>You must manually upgrade to a paid plan to continue after the trial</li>
                  <li>Trial accounts are limited to 500 WhatsApp messages and 100 contacts</li>
                </ul>
                <div className="Legal-success">
                  <p>✓ Because we offer a full free trial, no refunds are provided for charges made after the trial period ends and a subscription is manually activated.</p>
                </div>
              </div>

              {/* 5 */}
              <div className="Legal-section" id="eligible-refunds">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">5</span>
                  Eligible Refund Scenarios
                </h2>
                <p>You may be entitled to a full or partial refund in the following circumstances:</p>
                <ul className="Legal-list">
                  <li><strong>Duplicate Charge:</strong> You were charged more than once for the same subscription period</li>
                  <li><strong>Technical Failure:</strong> Core platform features were completely unavailable for more than 72 consecutive hours due to GrovIT's fault</li>
                  <li><strong>Annual Plan — 7-Day Window:</strong> You request a refund within 7 days of your first annual payment and meet the usage conditions above</li>
                  <li><strong>Unauthorised Charge:</strong> A subscription was initiated on your account without your authorisation (subject to investigation)</li>
                  <li><strong>Plan Mismatch:</strong> You were charged for a higher plan than the one you selected, verified by our billing records</li>
                </ul>
                <p>All refund requests must be submitted within 30 days of the charge in question.</p>
              </div>

              {/* 6 */}
              <div className="Legal-section" id="non-refundable">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">6</span>
                  Non-Refundable Scenarios
                </h2>
                <p>Refunds will <strong>not</strong> be issued in the following cases:</p>
                <ul className="Legal-list">
                  <li>Cancellation after the free trial when a paid plan has been actively used</li>
                  <li>Account suspension or termination due to violation of our Terms of Service</li>
                  <li>WhatsApp account suspension by Meta due to policy violations on your part</li>
                  <li>Dissatisfaction with campaign results or ROI</li>
                  <li>Forgetting to cancel before the next billing cycle</li>
                  <li>Third-party integration failures outside GrovIT's control (Meta outages, SMS gateway downtime)</li>
                  <li>Add-on purchases such as extra WhatsApp message credits once they have been partially used</li>
                  <li>Requests made more than 30 days after the charge</li>
                </ul>
                <div className="Legal-warning">
                  <p>⚠️ We strongly recommend cancelling your subscription at least 24 hours before your next renewal date to avoid being charged for the next cycle.</p>
                </div>
              </div>

              {/* 7 */}
              <div className="Legal-section" id="whatsapp-credits">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">7</span>
                  WhatsApp Message Credits
                </h2>
                <p>
                  WhatsApp message credits are purchased separately as add-ons and are
                  subject to the following terms:
                </p>
                <ul className="Legal-list">
                  <li>Credits are valid for 12 months from the date of purchase</li>
                  <li>Unused credits at the end of your subscription are <strong>non-refundable</strong></li>
                  <li>Credits consumed (even partially) are <strong>non-refundable</strong></li>
                  <li>Credits purchased erroneously may be refunded only if zero credits have been used, within 48 hours of purchase</li>
                  <li>Credit pricing is subject to Meta's WhatsApp Business API pricing and may change</li>
                </ul>
              </div>

              {/* 8 */}
              <div className="Legal-section" id="process">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">8</span>
                  How to Request a Refund
                </h2>
                <p>To submit a refund request, follow these steps:</p>
                <ul className="Legal-list">
                  <li><strong>Step 1:</strong> Email us at <strong>support@grovit.ai</strong> with the subject line "Refund Request — [Your Account Email]"</li>
                  <li><strong>Step 2:</strong> Include your registered email address, Order/Invoice ID, subscription plan, date of charge, and reason for the refund request</li>
                  <li><strong>Step 3:</strong> Our billing team will acknowledge your request within 1 business day</li>
                  <li><strong>Step 4:</strong> We may request additional information to verify your claim</li>
                  <li><strong>Step 5:</strong> A decision will be communicated within 5–7 business days</li>
                </ul>
                <div className="Legal-highlight">
                  <p>💡 Tip: You can find your Invoice ID in your GrovIT dashboard under Settings → Billing → Invoice History.</p>
                </div>
              </div>

              {/* 9 */}
              <div className="Legal-section" id="timeline">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">9</span>
                  Refund Timeline
                </h2>
                <p>Once a refund is approved, the timeline for receiving your funds is as follows:</p>
                <div className="Legal-table-wrapper">
                  <table className="Legal-table">
                    <thead>
                      <tr>
                        <th>Payment Method</th>
                        <th>Refund Timeline</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr><td>Credit / Debit Card</td><td>5–10 business days</td></tr>
                      <tr><td>UPI / Net Banking</td><td>3–5 business days</td></tr>
                      <tr><td>Wallet (Paytm, PhonePe)</td><td>1–3 business days</td></tr>
                      <tr><td>GrovIT Platform Credits</td><td>Instant (applied to your account)</td></tr>
                    </tbody>
                  </table>
                </div>
                <p>
                  Refunds are processed through Razorpay back to the original payment
                  method. GrovIT does not issue refunds via bank transfer or cheque.
                </p>
              </div>

              {/* 10 */}
              <div className="Legal-section" id="disputes">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">10</span>
                  Billing Disputes
                </h2>
                <p>
                  If you believe there is an error in your billing, please contact us at
                  support@grovit.ai within 30 days of the charge. We will investigate and
                  respond within 5 business days.
                </p>
                <p>
                  If you raise a chargeback or payment dispute with your bank before
                  contacting us, your account may be suspended pending resolution. We
                  encourage resolving billing issues directly with us first, as we are
                  committed to fair outcomes.
                </p>
                <p>
                  Accounts with active chargebacks will have their data preserved for
                  90 days pending dispute resolution.
                </p>
              </div>

              {/* 11 */}
              <div className="Legal-section" id="contact">
                <h2 className="Legal-section-heading">
                  <span className="Legal-section-number">11</span>
                  Contact Us
                </h2>
                <p>For refund requests, billing queries, or payment issues, contact our billing team:</p>
                <div className="Legal-contact-card">
                  <h4>GrovIT Billing Support</h4>
                  <p>Our billing team is available Monday–Saturday, 9 AM to 6 PM IST. We aim to resolve all billing queries within 2 business days.</p>
                  <div className="Legal-contact-info">
                    <div className="Legal-contact-info-item"><FaEnvelope /> support@grovit.ai</div>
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

export default RefundPolicy;
