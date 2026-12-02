import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import "./WhoYouAreSection.css";
import {
  HiBuildingOffice2,
  HiShieldCheck,
  HiBriefcase,
  HiBolt,
  HiCube,
  HiArrowRight,
  HiCheckCircle,
} from "react-icons/hi2";
import { useNavigate } from "react-router-dom";

const WhoYouAreSection = () => {
  const navigate = useNavigate();
  const [selectedType, setSelectedType] = useState("professional");

  const userTypes = [
    {
      id: "professional",
      icon: HiBriefcase,
      color: "#0076c0",
      gradient: "linear-gradient(135deg, #0076c0 0%, #06b6d4 100%)",
      title: "Solopreneur",
      subtitle: "Independent Professionals",
      description:
        "Build your personal brand and automate client engagement effortlessly.",
      features: [
        "Personal brand building",
        "Client relationship management",
        "Automated scheduling",
        "Portfolio showcase",
        "Payment integration",
        "Smart follow-ups",
      ],
    },
    {
      id: "startup",
      icon: HiBolt,
      color: "#ec4899",
      gradient: "linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)",
      title: "Startup",
      subtitle: "Early-Stage Companies",
      description:
        "Launch fast and scale faster with startup-friendly marketing tools.",
      features: [
        "Quick setup templates",
        "Growth hacking tools",
        "A/B testing platform",
        "Investor-ready analytics",
        "Cost-effective pricing",
        "Scalable infrastructure",
      ],
    },
    {
      id: "corporate",
      icon: HiBuildingOffice2,
      color: "#6366f1",
      gradient: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
      title: "SME / Corporate",
      subtitle: "Small & Medium Enterprises",
      description:
        "Scale your marketing with AI-powered automation and data-driven insights.",
      features: [
        "Advanced campaign automation",
        "Real-time analytics dashboard",
        "Multi-channel marketing",
        "Customer segmentation",
        "ROI tracking & reporting",
        "Team collaboration tools",
      ],
    },
    {
      id: "enterprise",
      icon: HiCube,
      color: "#f59e0b",
      gradient: "linear-gradient(135deg, #f59e0b 0%, #f97316 100%)",
      title: "Enterprise",
      subtitle: "Large Organizations",
      description:
        "Enterprise-grade platform with unlimited scale and dedicated support.",
      features: [
        "Custom integrations",
        "SOC 2 compliance",
        "Dedicated account manager",
        "White-label options",
        "Advanced API access",
        "Priority support 24/7",
      ],
    },
    {
      id: "government",
      icon: HiShieldCheck,
      color: "#8b5cf6",
      gradient: "linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)",
      title: "Government",
      subtitle: "Public Sector Organizations",
      description:
        "Secure, compliant communication platform for efficient public engagement.",
      features: [
        "End-to-end encryption",
        "GDPR & compliance ready",
        "Public engagement tools",
        "Audit-ready reporting",
        "Multi-language support",
        "Emergency broadcasting",
      ],
    },
  ];

  const selected = userTypes.find((type) => type.id === selectedType);

  return (
    <section className="WhoYouAreSection">
      <div className="WhoYouAreSection-container">
        {/* Section Header */}
        <motion.div
          className="WhoYouAreSection-header"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >

          <h2 className="WhoYouAreSection-title">
            Tailored for{" "}
            <span className="WhoYouAreSection-gradient-text">your growth</span>
          </h2>
          <p className="WhoYouAreSection-subtitle">
            Whether you're a solopreneur or an enterprise, GrovIT adapts to your
            needs with the right tools and automation for your scale.
          </p>
        </motion.div>

        {/* User Type Selector */}
        <motion.div
          className="WhoYouAreSection-selector"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          {userTypes.map((type) => {
            const IconComponent = type.icon;
            return (
              <button
                key={type.id}
                className={`WhoYouAreSection-selector-card ${
                  selectedType === type.id ? "active" : ""
                }`}
                onClick={() => setSelectedType(type.id)}
                style={{
                  "--type-color": type.color,
                  "--type-gradient": type.gradient,
                }}
              >
                <div className="WhoYouAreSection-selector-icon">
                  <IconComponent />
                </div>
                <div className="WhoYouAreSection-selector-text">
                  <h4>{type.title}</h4>
                  <p>{type.subtitle}</p>
                </div>
                <div
                  className={`WhoYouAreSection-selector-indicator ${
                    selectedType === type.id ? "active" : ""
                  }`}
                />
              </button>
            );
          })}
        </motion.div>

        {/* Selected Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedType}
            className="WhoYouAreSection-content-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            <div className="WhoYouAreSection-content-grid">
              {/* Left: Overview */}
              <div className="WhoYouAreSection-content-left">
                <div className="WhoYouAreSection-content-header-group">
                  <div
                    className="WhoYouAreSection-content-icon"
                    style={{ background: selected.gradient }}
                  >
                    {React.createElement(selected.icon)}
                  </div>
                  <div className="WhoYouAreSection-content-title-wrapper">
                    <span
                      className="WhoYouAreSection-content-label"
                      style={{ color: selected.color }}
                    >
                      {selected.subtitle}
                    </span>
                    <h3 className="WhoYouAreSection-content-title">
                      {selected.title}
                    </h3>
                  </div>
                </div>
                <p className="WhoYouAreSection-content-desc">
                  {selected.description}
                </p>
                <button
                  className="WhoYouAreSection-content-cta"
                  style={{ background: selected.gradient }}
                  onClick={() => navigate("/onboarding")}
                >
                  Get Started
                  <HiArrowRight />
                </button>
              </div>

              {/* Right: Features */}
              <div className="WhoYouAreSection-content-right">
                <h4 className="WhoYouAreSection-features-heading">
                  What you get
                </h4>
                <div className="WhoYouAreSection-features-grid">
                  {selected.features.map((feature, index) => (
                    <motion.div
                      key={index}
                      className="WhoYouAreSection-feature-chip"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.3, delay: index * 0.05 }}
                    >
                      <div
                        className="WhoYouAreSection-feature-check"
                        style={{ background: selected.gradient }}
                      >
                        <HiCheckCircle />
                      </div>
                      <span>{feature}</span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};

export default WhoYouAreSection;
