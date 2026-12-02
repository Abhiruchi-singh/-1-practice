import React from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { FaArrowRight, FaCheckCircle } from "react-icons/fa";
import "./FinalCTA.css";

const FinalCTA = () => {
  const navigate = useNavigate();

  const benefits = [
    "No credit card required",
    "Setup in 5 minutes",
    "Cancel anytime",
  ];

  return (
    <section className="FinalCTA">
      <div className="FinalCTA-container">
        <motion.div
          className="FinalCTA-card"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
        >
          {/* Background decorations */}
          <div className="FinalCTA-bg-glow FinalCTA-bg-glow--1" />
          <div className="FinalCTA-bg-glow FinalCTA-bg-glow--2" />
          <div className="FinalCTA-grid-pattern" />

          <div className="FinalCTA-content">
            <motion.div
              className="FinalCTA-badge"
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <span className="FinalCTA-badge-dot" />
              <span>GET STARTED TODAY</span>
            </motion.div>

            <motion.h2
              className="FinalCTA-title"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              Ready to turn conversations
              <br />
              into revenue?
            </motion.h2>

            <motion.p
              className="FinalCTA-subtitle"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              Join growing businesses using GrovIT to automate marketing,
              engage customers, and drive measurable growth — all from one
              platform.
            </motion.p>

            <motion.div
              className="FinalCTA-ctas"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <button
                className="FinalCTA-btn FinalCTA-btn--primary"
                onClick={() => navigate("/onboarding")}
              >
                <span>Get Started Free</span>
                <FaArrowRight />
              </button>
              <button
                className="FinalCTA-btn FinalCTA-btn--secondary"
                onClick={() => navigate("/contact")}
              >
                <span>Talk to Sales</span>
              </button>
            </motion.div>

            <motion.div
              className="FinalCTA-benefits"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              {benefits.map((benefit, i) => (
                <div key={i} className="FinalCTA-benefit">
                  <FaCheckCircle />
                  <span>{benefit}</span>
                </div>
              ))}
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default FinalCTA;
