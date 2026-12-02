import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import "./HeroSection3.css";
import {
  FaArrowRight,
  FaCheckCircle,
  FaStar,
  FaWhatsapp,
  FaBullhorn,
  FaCalendarAlt,
  FaCommentDots,
  FaRocket,
  FaPlay,
  FaUsers,
  FaChartLine,
} from "react-icons/fa";

const steps = [
  { left: "EMAIL", right: "CAMPAIGN" },
  { left: "SMS", right: "CAMPAIGN" },
  { left: "INSTA", right: "CAMPAIGN" },
  { left: "WHATSAPP", right: "CAMPAIGN" },
  { left: "WHATSAPP", right: "AUTOMATION" },
  { merged: "BOOKINGS" }
];

const AnimatedWord = ({ word }) => {
  return (
    <div style={{ position: 'relative', width: '100%', display: 'flex', justifyContent: 'center' }}>
      <AnimatePresence mode="popLayout">
        <motion.div
          key={word}
          initial={{ opacity: 0, rotateX: -90, y: '50%' }}
          animate={{ opacity: 1, rotateX: 0, y: '0%' }}
          exit={{ opacity: 0, rotateX: 90, y: '-50%' }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          style={{ 
            transformOrigin: 'center center', 
            whiteSpace: 'nowrap',
            width: '100%',
            textAlign: 'center'
          }}
          className="HeroSection3-headline-gradient"
        >
          {word}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

const DynamicHeroVisual = () => {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % steps.length);
    }, 2100); 
    return () => clearInterval(timer);
  }, []);

  const currentStep = steps[stepIndex];
  const isMerged = !!currentStep.merged;

  return (
    <div className="flex flex-col items-center justify-center w-full mb-8 z-10 relative text-center">
      <span className="text-black font-black" style={{ fontSize: 'clamp(1.5rem, 5vw, 2.8rem)', lineHeight: 1.1, letterSpacing: '-0.03em' }}>
        One platform for
      </span>
      
      <div className="flex items-start justify-center mt-2 relative" style={{ perspective: '1000px', width: '100%', maxWidth: '800px', fontSize: 'clamp(1.5rem, 5vw, 2.8rem)', fontWeight: 900, lineHeight: 1.1, letterSpacing: '-0.03em', height: '2.4em' }}>
        <AnimatePresence mode="popLayout">
          {!isMerged ? (
            <motion.div 
              key="split"
              initial={{ rotateX: -90, opacity: 0, y: '50%' }}
              animate={{ rotateX: 0, opacity: 1, y: '0%' }}
              exit={{ rotateX: 90, opacity: 0, y: '-50%' }}
              transition={{ duration: 0.6, ease: "easeInOut" }}
              className="w-full DynamicHeroVisual-grid"
              style={{ transformStyle: 'preserve-3d' }}
            >
              <div className="DynamicHeroVisual-left w-full flex justify-center">
                <AnimatedWord word={currentStep.left} />
              </div>
              <div className="DynamicHeroVisual-right w-full flex justify-center">
                <AnimatedWord word={currentStep.right} />
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="merged"
              initial={{ rotateX: -90, opacity: 0, y: '50%' }}
              animate={{ rotateX: 0, opacity: 1, y: '0%' }}
              exit={{ rotateX: 90, opacity: 0, y: '-50%' }}
              transition={{ duration: 0.6, ease: "easeInOut" }}
              className="flex items-center justify-center w-full"
              style={{ transformStyle: 'preserve-3d' }}
            >
              <span className="HeroSection3-headline-gradient uppercase" style={{ letterSpacing: '0.05em' }}>
                BOOKINGS
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

const HeroSection3 = () => {
  const navigate = useNavigate();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsVisible(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const trustItems = [
    "Rated 4.9/5",
    "Automation",
    "GDPR Compliant",
  ];

  const floatingCards = [
    {
      icon: <FaWhatsapp />,
      title: "WhatsApp Campaign",
      subtitle: "Sent successfully",
      value: "10,000+",
      color: "#25d366",
      position: "top-left",
    },
    {
      icon: <FaChartLine />,
      title: "Response Rate",
      subtitle: "This month",
      value: "85%",
      color: "#6366f1",
      position: "bottom-left",
    },
    {
      icon: <FaCalendarAlt />,
      title: "Bookings Today",
      subtitle: "Auto-scheduled",
      value: "24",
      color: "#8b5cf6",
      position: "top-right",
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.12, delayChildren: 0.1 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 24 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.23, 1, 0.32, 1] },
    },
  };

  return (
    <section className="HeroSection3">
      {/* Background decorations */}
      <div className="HeroSection3-bg-glow HeroSection3-bg-glow--1" />
      <div className="HeroSection3-bg-glow HeroSection3-bg-glow--2" />
      <div className="HeroSection3-grid-pattern" />

      <div className="HeroSection3-container">
        {/* Dynamic Visual Composition (Centered at the top of the entire hero section) */}
        <motion.div variants={itemVariants}>
          <DynamicHeroVisual />
        </motion.div>

        <div className="HeroSection3-grid mt-4">
          {/* Left Content */}
          <motion.div
            className="HeroSection3-left"
            variants={containerVariants}
            initial="hidden"
            animate={isVisible ? "visible" : "hidden"}
          >
            {/* Badge */}
            <motion.div className="HeroSection3-badge" variants={itemVariants}>
              <span className="HeroSection3-badge-pulse" />
              <FaRocket className="HeroSection3-badge-icon" />
              <span className="HeroSection3-badge-text">
                AI-Powered Marketing Platform
              </span>
            </motion.div>

            {/* Headline */}
            <motion.h1 className="HeroSection3-headline" variants={itemVariants} style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)', fontWeight: 800 }}>
              Turn Every Conversation
              <br />
              <span className="HeroSection3-headline-gradient">
                Into Revenue
              </span>
            </motion.h1>

            {/* Subheadline */}
            <motion.p
              className="HeroSection3-subheadline"
              variants={itemVariants}
            >
              The all-in-one platform for WhatsApp marketing, campaign
              automation, CRM, booking management, and catalogue operations.
              Engage customers, automate workflows, and grow faster — all from
              one place.
            </motion.p>

            {/* Email Input Form */}
            <motion.div
              className="HeroSection3-email-form"
              variants={itemVariants}
            >
              <div className="HeroSection3-email-input-wrapper">
                <input
                  type="email"
                  placeholder="Enter your email address"
                  className="HeroSection3-email-input"
                />
                <button className="HeroSection3-email-btn">
                  Boost My Brand
                  <FaArrowRight className="HeroSection3-email-btn-arrow" />
                </button>
              </div>
            </motion.div>

            {/* Trust Items */}
            <motion.div
              className="HeroSection3-trust"
              variants={itemVariants}
            >
              {trustItems.map((item, i) => (
                <div key={i} className="HeroSection3-trust-item">
                  <FaCheckCircle className="HeroSection3-trust-check" />
                  <span>{item}</span>
                </div>
              ))}
            </motion.div>

            {/* Social Proof */}
            <motion.div
              className="HeroSection3-social-proof"
              variants={itemVariants}
            >
              <div className="HeroSection3-social-proof-left">
                <div className="HeroSection3-avatars">
                  <div className="HeroSection3-avatar">
                    <img
                      src="https://i.pravatar.cc/150?img=12"
                      alt="User"
                      loading="lazy"
                    />
                  </div>
                  <div className="HeroSection3-avatar">
                    <img
                      src="https://i.pravatar.cc/150?img=32"
                      alt="User"
                      loading="lazy"
                    />
                  </div>
                  <div className="HeroSection3-avatar">
                    <img
                      src="https://i.pravatar.cc/150?img=45"
                      alt="User"
                      loading="lazy"
                    />
                  </div>
                  <div className="HeroSection3-avatar">
                    <img
                      src="https://i.pravatar.cc/150?img=5"
                      alt="User"
                      loading="lazy"
                    />
                  </div>
                  <div className="HeroSection3-avatar-more">+</div>
                </div>
                <div className="HeroSection3-social-proof-stars">
                  {[...Array(5)].map((_, i) => (
                    <FaStar key={i} />
                  ))}
                </div>
              </div>
              <div className="HeroSection3-social-proof-text">
                <p>
                  Trusted by growing businesses to drive marketing-led growth
                </p>
              </div>
            </motion.div>
          </motion.div>

          {/* Right Visual */}
          <motion.div
            className="HeroSection3-right"
            initial={{ opacity: 0, scale: 0.92, x: 40 }}
            animate={
              isVisible
                ? { opacity: 1, scale: 1, x: 0 }
                : { opacity: 0, scale: 0.92, x: 40 }
            }
            transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1], delay: 0.3 }}
            style={{ marginTop: '3rem' }}
          >
            {/* Main Dashboard Card */}
            <div className="HeroSection3-dashboard-card">
              <div className="HeroSection3-dashboard-header">
                <div className="HeroSection3-dashboard-dots">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="HeroSection3-dashboard-title">
                  GrovIT Dashboard
                </div>
              </div>
              <div className="HeroSection3-dashboard-body">
                {/* Stats Row */}
                <div className="HeroSection3-dashboard-stats">
                  <div className="HeroSection3-dashboard-stat">
                    <div className="HeroSection3-dashboard-stat-icon" style={{ background: "linear-gradient(135deg, #25d366, #10b981)" }}>
                      <FaWhatsapp />
                    </div>
                    <div>
                      <div className="HeroSection3-dashboard-stat-value">
                        10K+
                      </div>
                      <div className="HeroSection3-dashboard-stat-label">
                        Messages Sent
                      </div>
                    </div>
                  </div>
                  <div className="HeroSection3-dashboard-stat">
                    <div className="HeroSection3-dashboard-stat-icon" style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)" }}>
                      <FaChartLine />
                    </div>
                    <div>
                      <div className="HeroSection3-dashboard-stat-value">
                        85%
                      </div>
                      <div className="HeroSection3-dashboard-stat-label">
                        Response Rate
                      </div>
                    </div>
                  </div>
                </div>

                {/* Chart Area */}
                <div className="HeroSection3-dashboard-chart">
                  <div className="HeroSection3-dashboard-chart-header">
                    <span>Campaign Performance</span>
                    <span className="HeroSection3-dashboard-chart-badge">
                      Live
                    </span>
                  </div>
                  <div className="HeroSection3-dashboard-chart-bars">
                    {[40, 65, 50, 80, 60, 90, 75, 95, 70, 85, 60, 100].map(
                      (h, i) => (
                        <motion.div
                          key={i}
                          className="HeroSection3-dashboard-chart-bar"
                          initial={{ height: 0 }}
                          animate={isVisible ? { height: `${h}%` } : { height: 0 }}
                          transition={{
                            duration: 0.6,
                            delay: 0.8 + i * 0.05,
                            ease: "easeOut",
                          }}
                        />
                      )
                    )}
                  </div>
                </div>

                {/* Activity Feed */}
                <div className="HeroSection3-dashboard-activity">
                  <div className="HeroSection3-dashboard-activity-item">
                    <div
                      className="HeroSection3-dashboard-activity-icon"
                      style={{ background: "#25d366" }}
                    >
                      <FaWhatsapp />
                    </div>
                    <div className="HeroSection3-dashboard-activity-text">
                      <strong>New WhatsApp campaign launched</strong>
                      <span>2 minutes ago</span>
                    </div>
                  </div>
                  <div className="HeroSection3-dashboard-activity-item">
                    <div
                      className="HeroSection3-dashboard-activity-icon"
                      style={{ background: "#8b5cf6" }}
                    >
                      <FaCalendarAlt />
                    </div>
                    <div className="HeroSection3-dashboard-activity-text">
                      <strong>24 bookings auto-scheduled</strong>
                      <span>15 minutes ago</span>
                    </div>
                  </div>
                  <div className="HeroSection3-dashboard-activity-item">
                    <div
                      className="HeroSection3-dashboard-activity-icon"
                      style={{ background: "#f59e0b" }}
                    >
                      <FaCommentDots />
                    </div>
                    <div className="HeroSection3-dashboard-activity-text">
                      <strong>12 new reviews collected</strong>
                      <span>1 hour ago</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Cards */}
            {floatingCards.map((card, i) => (
              <motion.div
                key={i}
                className={`HeroSection3-float-card HeroSection3-float-card--${card.position}`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={
                  isVisible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }
                }
                transition={{ duration: 0.5, delay: 1 + i * 0.15 }}
              >
                <div
                  className="HeroSection3-float-card-icon"
                  style={{ background: card.color }}
                >
                  {card.icon}
                </div>
                <div className="HeroSection3-float-card-text">
                  <div className="HeroSection3-float-card-value">
                    {card.value}
                  </div>
                  <div className="HeroSection3-float-card-title">
                    {card.title}
                  </div>
                  <div className="HeroSection3-float-card-subtitle">
                    {card.subtitle}
                  </div>
                </div>
              </motion.div>
            ))}

            {/* Decorative glow ring */}
            <div className="HeroSection3-glow-ring" />
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection3;
