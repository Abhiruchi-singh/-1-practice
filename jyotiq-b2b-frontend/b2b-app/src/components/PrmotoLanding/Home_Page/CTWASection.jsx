import React from "react";
import { motion } from "framer-motion";
import { FaCheckCircle, FaBullhorn, FaChartLine, FaComments, FaWhatsapp } from "react-icons/fa";
import "./CTWASection.css";

const CTWASection = () => {
  const features = [
    "One-click WhatsApp ad creation",
    "Real-time campaign analytics",
    "Automated lead qualification",
    "Seamless CRM integration",
  ];

  const metrics = [
    { value: "4X", label: "LESS CACS", color: "#6366f1" },
    { value: "3X", label: "MORE ROI", color: "#0076c0" },
    { value: "85%", label: "HIGHER RESPONSE RATE", color: "#10b981" },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: "easeOut" },
    },
  };

  return (
    <section className="ctwa-section">
      <div className="ctwa-container">
        {/* Section Header */}
        <motion.div
          className="ctwa-header"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <span className="ctwa-badge">CTWA Campaigns</span>
          <h2 className="ctwa-headline">
            Acquire, engage, and qualify leads with{" "}
            <span className="ctwa-gradient">personalized CTWA campaigns</span>{" "}
            at scale
          </h2>
        </motion.div>

        {/* Content Grid */}
        <div className="ctwa-grid">
          {/* Left Content */}
          <motion.div
            className="ctwa-content"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            <motion.div className="ctwa-features" variants={itemVariants}>
              {features.map((feature, index) => (
                <motion.div
                  key={index}
                  className="ctwa-feature-item"
                  variants={itemVariants}
                >
                  <FaCheckCircle className="ctwa-feature-icon" />
                  <span>{feature}</span>
                </motion.div>
              ))}
            </motion.div>

            <motion.div className="ctwa-metrics" variants={itemVariants}>
              {metrics.map((metric, index) => (
                <motion.div
                  key={index}
                  className="ctwa-metric-card"
                  variants={itemVariants}
                >
                  <div className="ctwa-metric-value" style={{ color: metric.color }}>
                    {metric.value}
                  </div>
                  <div className="ctwa-metric-label">{metric.label}</div>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>

          {/* Right Visual */}
          <motion.div
            className="ctwa-visual"
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <div className="ctwa-phone-mockup">
              <div className="ctwa-phone-header">
                <div className="ctwa-phone-notch"></div>
                <div className="ctwa-phone-status">
                  <span className="ctwa-phone-time">9:41</span>
                  <div className="ctwa-phone-icons">
                    <div className="ctwa-phone-signal"></div>
                    <div className="ctwa-phone-wifi"></div>
                    <div className="ctwa-phone-battery"></div>
                  </div>
                </div>
              </div>
              
              <div className="ctwa-phone-screen">
                {/* Ad Banner */}
                <div className="ctwa-ad-banner">
                  <div className="ctwa-ad-content">
                    <div className="ctwa-ad-icon">
                      <FaBullhorn />
                    </div>
                    <div className="ctwa-ad-text">
                      <div className="ctwa-ad-title">Special Offer!</div>
                      <div className="ctwa-ad-desc">Get 20% off on your first order</div>
                    </div>
                  </div>
                </div>

                {/* Chat Interface */}
                <div className="ctwa-chat-interface">
                  <div className="ctwa-chat-message ctwa-chat--received">
                    <div className="ctwa-chat-bubble">
                      <div className="ctwa-chat-header">
                        <div className="ctwa-chat-avatar">
                          <FaWhatsapp />
                        </div>
                        <div className="ctwa-chat-info">
                          <div className="ctwa-chat-name">Business Name</div>
                          <div className="ctwa-chat-time">2:30 PM</div>
                        </div>
                      </div>
                      <div className="ctwa-chat-body">
                        Hi! Thanks for clicking our ad. Here's your exclusive 20% discount code: SAVE20
                      </div>
                    </div>
                  </div>

                  <div className="ctwa-chat-message ctwa-chat--sent">
                    <div className="ctwa-chat-bubble">
                      <div className="ctwa-chat-body">
                        Thank you! I'll use this right away
                      </div>
                    </div>
                  </div>

                  <div className="ctwa-chat-message ctwa-chat--received">
                    <div className="ctwa-chat-bubble">
                      <div className="ctwa-chat-header">
                        <div className="ctwa-chat-avatar">
                          <FaWhatsapp />
                        </div>
                        <div className="ctwa-chat-info">
                          <div className="ctwa-chat-name">Business Name</div>
                          <div className="ctwa-chat-time">2:31 PM</div>
                        </div>
                      </div>
                      <div className="ctwa-chat-body">
                        Great! Let us know if you need any help with your order 😊
                      </div>
                    </div>
                  </div>
                </div>

                {/* CTA Button */}
                <div className="ctwa-chat-cta">
                  <button className="ctwa-cta-button">
                    <FaComments />
                    <span>Start Chat</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default CTWASection;