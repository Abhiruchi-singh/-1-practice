import React from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import "./StatsAndBrands.css";
import heroImage from "../images/hero_section_3.webp";

const StatsAndBrands = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: "📊",
      title: "Data-Driven Strategies",
      desc: "Make informed decisions with real-time analytics and reporting",
    },
    {
      icon: "🎯",
      title: "Targeted Campaigns",
      desc: "Reach the right audience at the right time with smart segmentation",
    },
    {
      icon: "⚡",
      title: "Fast Results",
      desc: "See measurable growth in weeks, not months with automated workflows",
    },
  ];

  const trustStats = [
    { number: "10+", label: "Businesses" },
    { number: "100+", label: "Active Users" },
    { number: "3x", label: "Average ROI" },
  ];

  return (
    <section className="StatsAndBrands-hero">
      <div className="StatsAndBrands-container">
        <div className="StatsAndBrands-grid">
          {/* Image Column */}
          <motion.div
            className="StatsAndBrands-visual"
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
          >
            <div className="StatsAndBrands-image-card">
              <div className="StatsAndBrands-image-glow" />
              <img src={heroImage} alt="Social Media Marketing" />

              {/* Floating Badge */}
              <motion.div
                className="StatsAndBrands-floating-badge"
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.4 }}
              >
                <div className="StatsAndBrands-badge-icon">✓</div>
                <div className="StatsAndBrands-badge-content">
                  <span className="StatsAndBrands-badge-title">
                    Active Campaign
                  </span>
                  <span className="StatsAndBrands-badge-subtitle">
                    Running Successfully
                  </span>
                </div>
              </motion.div>
            </div>
          </motion.div>

          {/* Content Column */}
          <motion.div
            className="StatsAndBrands-content"
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
          >
            <div className="StatsAndBrands-badge">
              <span className="StatsAndBrands-badge-dot" />
              <span>SOCIAL MEDIA GROWTH</span>
            </div>

            <h2 className="StatsAndBrands-title">
              Results-driven marketing for{" "}
              <span className="StatsAndBrands-gradient-text">
                modern businesses
              </span>
            </h2>

            <p className="StatsAndBrands-description">
              Our team of experts specializes in enhancing your online presence,
              ensuring that your brand not only gets noticed but also converts.
              From strategy to execution, we help you grow.
            </p>

            {/* Feature Points */}
            <div className="StatsAndBrands-features">
              {features.map((feature, index) => (
                <motion.div
                  key={index}
                  className="StatsAndBrands-feature-item"
                  initial={{ opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <div className="StatsAndBrands-feature-icon">
                    {feature.icon}
                  </div>
                  <div className="StatsAndBrands-feature-text">
                    <strong>{feature.title}</strong>
                    <p>{feature.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <button
              className="StatsAndBrands-cta-btn"
              onClick={() => navigate("/onboarding")}
            >
              Boost My Social Media
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path
                  d="M4 10H16M16 10L10 4M16 10L10 16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {/* Trust Indicators */}
            <div className="StatsAndBrands-trust">
              {trustStats.map((stat, index) => (
                <React.Fragment key={index}>
                  <div className="StatsAndBrands-trust-item">
                    <span className="StatsAndBrands-trust-number">
                      {stat.number}
                    </span>
                    <span className="StatsAndBrands-trust-label">
                      {stat.label}
                    </span>
                  </div>
                  {index < trustStats.length - 1 && (
                    <div className="StatsAndBrands-trust-divider" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default StatsAndBrands;
