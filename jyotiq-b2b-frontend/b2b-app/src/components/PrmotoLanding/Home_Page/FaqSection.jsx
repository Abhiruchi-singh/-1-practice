import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { HiQuestionMarkCircle, HiChevronDown, HiArrowRight } from "react-icons/hi2";
import "./FaqSection.css";

const FAQ_ITEMS = [
  {
    question: "What is GrovIT and who is it built for?",
    answer:
      "GrovIT is an AI-powered SaaS platform designed to drive marketing-led growth for businesses. Whether you're a solopreneur, startup, SME, enterprise, or government agency, GrovIT offers tailored solutions — from personal brand building and client management to enterprise-grade automation with dedicated support.",
  },
  {
    question: "What features does the platform include?",
    answer:
      "GrovIT brings everything into one place: WhatsApp marketing and automation, multi-channel campaign management, catalogue and order management, CRM with real-time client chat, booking and appointment scheduling, and review management. All features are backed by AI for smarter, faster results.",
  },
  {
    question: "How does WhatsApp automation help my business?",
    answer:
      "GrovIT lets you run automated WhatsApp campaigns, set up AI-powered auto-replies, manage multi-agent chat support, and track campaign performance in real time. Businesses typically see up to 85% response rates and can handle 10,000+ messages per day without manual effort.",
  },
  {
    question: "How much does GrovIT cost?",
    answer:
      "Plans start from ₹4,799 per month and include unlimited campaigns, advanced analytics, priority support, and custom integrations. Visit our pricing page to compare plans for solopreneurs, startups, corporates, and enterprises.",
    link: { label: "View Pricing", href: "/pricing" },
  },
  {
    question: "How quickly can I get started?",
    answer:
      "You can launch in as little as 5 minutes. Choose your growth path, complete onboarding, and start with ready-made templates for campaigns, WhatsApp flows, and booking pages. Our team also provides setup assistance and training.",
    link: { label: "Get Started", href: "/onboarding" },
  },
];

const FaqSection = () => {
  const navigate = useNavigate();
  const [openIndex, setOpenIndex] = useState(0);

  const toggleItem = (index) => {
    setOpenIndex((prev) => (prev === index ? -1 : index));
  };

  const handleLink = (href) => (e) => {
    e.stopPropagation();
    navigate(href);
  };

  return (
    <section className="FaqSection" aria-labelledby="faq-section-title">
      <div className="container-fluid px-4 px-lg-5">
        <div className="FaqSection-header">
          <div className="FaqSection-badge">
            <HiQuestionMarkCircle className="FaqSection-badge-icon" />
            <span>GOT QUESTIONS?</span>
          </div>
          <h2 id="faq-section-title" className="FaqSection-title">
            Frequently Asked{" "}
            <span className="FaqSection-gradient-text">Questions</span>
          </h2>
          <p className="FaqSection-subtitle">
            Everything you need to know about GrovIT — from features and pricing
            to security and getting started.
          </p>
        </div>

        <div className="FaqSection-layout">
          <div className="FaqSection-list" role="list">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openIndex === index;
              const panelId = `faq-panel-${index}`;
              const triggerId = `faq-trigger-${index}`;

              return (
                <div
                  key={item.question}
                  className={`FaqSection-item ${isOpen ? "open" : ""}`}
                  role="listitem"
                >
                  <button
                    id={triggerId}
                    type="button"
                    className="FaqSection-trigger"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(index)}
                  >
                    <span className="FaqSection-question">{item.question}</span>
                    <span className="FaqSection-chevron" aria-hidden="true">
                      <HiChevronDown />
                    </span>
                  </button>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    aria-hidden={!isOpen}
                    className="FaqSection-panel"
                  >
                    <div className="FaqSection-panel-inner">
                      <p className="FaqSection-answer">{item.answer}</p>
                      {item.link && (
                        <button
                          type="button"
                          className="FaqSection-link"
                          onClick={handleLink(item.link.href)}
                        >
                          {item.link.label}
                          <HiArrowRight />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="FaqSection-sidebar">
            <div className="FaqSection-help-card">
              <div className="FaqSection-help-icon">💬</div>
              <h3 className="FaqSection-help-title">Still have questions?</h3>
              <p className="FaqSection-help-text">
                Our team is here to help you find the right plan and get the
                most out of GrovIT.
              </p>
              <div className="FaqSection-help-contacts">
                <a href="mailto:support@grovit.com" className="FaqSection-contact">
                  <i className="bi bi-envelope-fill" />
                  support@grovit.com
                </a>
                <a href="tel:+919211225862" className="FaqSection-contact">
                  <i className="bi bi-telephone-fill" />
                  +91 9211225862
                </a>
              </div>
              <button
                type="button"
                className="FaqSection-help-btn"
                onClick={() => navigate("/contact")}
              >
                Talk to Sales
                <HiArrowRight />
              </button>
            </div>

            <div className="FaqSection-stats-card">
              <div className="FaqSection-stat">
                <span className="FaqSection-stat-value">100+</span>
                <span className="FaqSection-stat-label">Active Users</span>
              </div>
              <div className="FaqSection-stat-divider" />
              <div className="FaqSection-stat">
                <span className="FaqSection-stat-value">98%</span>
                <span className="FaqSection-stat-label">Satisfaction</span>
              </div>
              <div className="FaqSection-stat-divider" />
              <div className="FaqSection-stat">
                <span className="FaqSection-stat-value">24/7</span>
                <span className="FaqSection-stat-label">Support</span>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <div className="FaqSection-bg-shape FaqSection-bg-shape-1" />
      <div className="FaqSection-bg-shape FaqSection-bg-shape-2" />
    </section>
  );
};

export default FaqSection;
