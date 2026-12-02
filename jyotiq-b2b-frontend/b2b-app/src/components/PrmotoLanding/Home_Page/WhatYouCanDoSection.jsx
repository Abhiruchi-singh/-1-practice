import React, { useRef, useState, useEffect } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";
import "./WhatYouCanDoSection.css";
import {
  FaWhatsapp, FaChartLine, FaShoppingCart, FaUsers, FaCalendarAlt, FaCheckCircle,
  FaArrowRight, FaArrowUp, FaClock, FaBolt, FaSync, FaUser, FaCalendar, FaMicrophone, FaChartBar
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";

import whatsappAutomationImg from "../images/whatsapp_automation.png";
import campaignManagementImg from "../images/campaign_management.png";
import catalogueDashboardImg from "../images/catalogue_dashboard.png";
import crmDashboardImg from "../images/crm_dashboard.png";
import bookingManagementImg from "../images/booking_management.png";
import aiCallingImg from "../images/ai_calling.png";
import analyticsDashboardImg from "../images/analytics_dashboard.png";

const WhatYouCanDoSection = () => {
  const navigate = useNavigate();
  const targetRef = useRef(null);

  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setIsMobile(window.innerWidth <= 768);
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ["start 100px", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  const [scrollPoints, setScrollPoints] = useState([0, 1]);
  const [xValues, setXValues] = useState(["0px", "0px"]);

  useEffect(() => {
    const updateDimensions = () => {
      const card = document.querySelector('.WhatYouCanDoSection-card-wrapper');
      if (card) {
        const cardWidth = card.getBoundingClientRect().width;
        // The gap is 20vw on mobile (<=768px) and 15vw on desktop
        const isMobileView = window.innerWidth <= 768;
        const gap = window.innerWidth * (isMobileView ? 0.2 : 0.15);
        const stepSize = -(cardWidth + gap);
        
        const newScrollPoints = [];
        const newXValues = [];
        
        // 7 cards -> 7 center points at 0/6, 1/6, 2/6, 3/6, 4/6, 5/6, 6/6
        // We create a "pause zone" of +/- 0.04 around each center where the card stays perfectly still.
        for (let i = 0; i < 7; i++) {
          const center = i / 6;
          const startPause = Math.max(0, center - 0.04);
          const endPause = Math.min(1, center + 0.04);
          
          newScrollPoints.push(startPause, endPause);
          newXValues.push(`${i * stepSize}px`, `${i * stepSize}px`);
        }
        
        setScrollPoints(newScrollPoints);
        setXValues(newXValues);
      }
    };
    
    // Initial calculation (slight delay ensures DOM is fully rendered)
    setTimeout(updateDimensions, 50);
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, []);

  // Stepped translation mapped to the precise pixel distances
  const x = useTransform(smoothProgress, scrollPoints, xValues);

  const phases = [
    {
      id: 1,
      number: "01",
      title: "WhatsApp Automation",
      tagline: "Engage customers where they are",
      icon: <FaWhatsapp />,
      description:
        "Automate conversations with smart auto-replies and run broadcast campaigns directly via WhatsApp Business API.",
      image: whatsappAutomationImg,
      features: [
        "Direct WhatsApp Business API integration",
        "AI-powered conversations that understand context",
        "Multi-agent inbox for seamless team collaboration",
        "Official WhatsApp template & media management",
      ],
      stats: [
        { value: "3x", label: "Open Rates", icon: <FaArrowUp /> },
        { value: "24/7", label: "Engagement", icon: <FaClock /> },
      ],
      color: "#22c55e",
      gradient: "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)",
    },
    {
      id: 2,
      number: "02",
      title: "Campaign Management",
      tagline: "Reach the right audience at the right time",
      icon: <FaChartLine />,
      description:
        "Launch targeted broadcasts across SMS, Email, and WhatsApp. Import bulk lists and schedule campaigns from a single dashboard.",
      image: campaignManagementImg,
      features: [
        "Multi-channel broadcast (Email/SMS/WhatsApp)",
        "Bulk contact imports via CSV/Excel",
        "AI-powered send time optimization",
        "Live campaign delivery and read analytics",
      ],
      stats: [
        { value: "88%", label: "Avg. Delivery", icon: <FaBolt /> },
        { value: "10k+", label: "Msgs/Minute", icon: <FaSync /> },
      ],
      color: "#6366f1",
      gradient: "linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)",
    },
    {
      id: 3,
      number: "03",
      title: "Catalogue & Orders",
      tagline: "Sell directly within conversations",
      icon: <FaShoppingCart />,
      description:
        "Centralize your digital catalogue and streamline sales. Offer seamless checkout with integrated online payments.",
      image: catalogueDashboardImg,
      features: [
        "Centralized digital service catalogue",
        "One-click seamless checkout experience",
        "Integrated online payment collection",
        "Automated payment reminders",
      ],
      stats: [
        { value: "40%", label: "Sales Increase", icon: <FaArrowUp /> },
        { value: "0", label: "Friction", icon: <FaCheckCircle /> },
      ],
      color: "#f59e0b",
      gradient: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
    },
    {
      id: 4,
      number: "04",
      title: "CRM & Contacts",
      tagline: "Know your customers better",
      icon: <FaUsers />,
      description:
        "Manage customer relationships in one place. Segment audiences, discover leads, and reply instantly from a unified inbox.",
      image: crmDashboardImg,
      features: [
        "Integrated WhatsApp Client Chat inbox",
        "Bulk contact upload & smart segmentation",
        "Location-based lead discovery",
        "Comprehensive interaction history",
      ],
      stats: [
        { value: "360°", label: "Client View", icon: <FaUser /> },
        { value: "100%", label: "Data Security", icon: <FaCheckCircle /> },
      ],
      color: "#ec4899",
      gradient: "linear-gradient(135deg, #ec4899 0%, #db2777 100%)",
    },
    {
      id: 5,
      number: "05",
      title: "Booking Management",
      tagline: "Simplify your scheduling",
      icon: <FaCalendarAlt />,
      description:
        "Let clients self-book via a seamless calendar interface. Effortlessly manage staff availability and monitor booking revenue.",
      image: bookingManagementImg,
      features: [
        "24/7 client self-scheduling portal",
        "Two-way calendar synchronization",
        "Booking revenue and status analytics",
        "Automated reminders & follow-ups",
      ],
      stats: [
        { value: "24/7", label: "Booking", icon: <FaCalendar /> },
        { value: "0", label: "Conflicts", icon: <FaCheckCircle /> },
      ],
      color: "#14b8a6",
      gradient: "linear-gradient(135deg, #14b8a6 0%, #0d9488 100%)",
    },
    {
      id: 6,
      number: "06",
      title: "AI Calling",
      tagline: "Automate calls with human-like voice AI",
      icon: <FaMicrophone />,
      description:
        "Scale reach with intelligent voice bots that handle conversations and book appointments naturally.",
      image: aiCallingImg,
      features: [
        "Human-like conversational AI",
        "Automated calendar booking",
        "Objection handling & FAQs",
        "24/7 scalable calling",
      ],
      stats: [
        { value: "5x", label: "Call Volume", icon: <FaArrowUp /> },
        { value: "24/7", label: "Availability", icon: <FaSync /> },
      ],
      color: "#3b82f6",
      gradient: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
    },
    {
      id: 7,
      number: "07",
      title: "Analytics & Reports",
      tagline: "Data-driven decisions made easy",
      icon: <FaChartBar />,
      description:
        "Visualize business performance in real-time. Track campaign success, delivery rates, and revenue in one intuitive dashboard.",
      image: analyticsDashboardImg,
      features: [
        "Real-time visual dashboards",
        "Multi-channel campaign delivery metrics",
        "Booking and session revenue tracking",
        "Custom exportable reports",
      ],
      stats: [
        { value: "2x", label: "ROI Growth", icon: <FaArrowUp /> },
        { value: "100%", label: "Visibility", icon: <FaCheckCircle /> },
      ],
      color: "#06b6d4",
      gradient: "linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)",
    },
  ];

  return (
    <section className="WhatYouCanDoSection-main-container">
      <div id="what-you-can-do-section" ref={targetRef} className="WhatYouCanDoSection-scroll-container">
        {phases.map((_, i) => (
          <div key={i} className="WhatYouCanDoSection-snap-point" style={{ top: `${i * 100}vh` }} />
        ))}
        <div className="WhatYouCanDoSection-sticky">
          {/* Section Header */}
          <div className="WhatYouCanDoSection-header-fixed">
            <h2 className="WhatYouCanDoSection-title">
              One platform.{" "}
              <span className="WhatYouCanDoSection-gradient-text">
                Every workflow.
              </span>
            </h2>
            <p className="WhatYouCanDoSection-subtitle">
              Everything you need to engage, convert, and grow — unified in one place.
            </p>
          </div>

        {/* Horizontal Scroll Track */}
        <motion.div style={{ x }} className="WhatYouCanDoSection-track">
          {phases.map((phaseData) => (
            <div key={phaseData.id} className="WhatYouCanDoSection-card-wrapper">
              <div className="WhatYouCanDoSection-details" style={{ '--phase-color': phaseData.color, '--phase-gradient': phaseData.gradient }}>
                <div className="WhatYouCanDoSection-details-grid">
                  {/* Left: Content */}
                <div className="WhatYouCanDoSection-details-left">
                  <span
                    className="WhatYouCanDoSection-details-tagline"
                    style={{ color: phaseData.color }}
                  >
                    {phaseData.tagline}
                  </span>
                  
                  <div className="WhatYouCanDoSection-details-title-row">
                    <div
                      className="WhatYouCanDoSection-details-icon-inline"
                      style={{ background: phaseData.gradient }}
                    >
                      {phaseData.icon}
                    </div>
                    <h3 className="WhatYouCanDoSection-details-title">
                      {phaseData.title}
                    </h3>
                  </div>

                  <p className="WhatYouCanDoSection-details-desc">
                    {phaseData.description}
                  </p>

                  <div className="WhatYouCanDoSection-features-container">
                    <ul className="WhatYouCanDoSection-features-list">
                      {phaseData.features.map((feature, index) => (
                        <li
                          key={index}
                          className="WhatYouCanDoSection-feature-item"
                        >
                          <div>
                            <FaCheckCircle
                              className="WhatYouCanDoSection-feature-icon"
                              style={{ color: phaseData.color }}
                            />
                          </div>
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    className="WhatYouCanDoSection-details-cta"
                    style={{ background: phaseData.gradient }}
                    onClick={() => navigate("/onboarding")}
                  >
                    <span>Get Started</span>
                    <FaArrowRight />
                  </button>
                </div>

                {/* Right: Visual + Stats */}
                <div className="WhatYouCanDoSection-details-right">
                  <div className="WhatYouCanDoSection-image-wrapper">
                    <div
                      className="WhatYouCanDoSection-image-glow"
                      style={{ background: phaseData.gradient }}
                    />
                    <img
                      src={phaseData.image}
                      alt={phaseData.title}
                      className="WhatYouCanDoSection-image"
                    />
                    <div 
                      className="WhatYouCanDoSection-image-badge"
                      style={{ background: phaseData.gradient }}
                    >
                      {phaseData.number}
                    </div>
                  </div>

                  <div className="WhatYouCanDoSection-stats-row">
                    {phaseData.stats.map((stat, index) => (
                      <div
                        key={index}
                        className="WhatYouCanDoSection-stat-card"
                        style={{ borderColor: `${phaseData.color}40` }}
                      >
                        <div className="WhatYouCanDoSection-stat-value-row">
                          <span
                            className="WhatYouCanDoSection-stat-icon"
                            style={{ color: phaseData.color }}
                          >
                            {stat.icon}
                          </span>
                          <span
                            className="WhatYouCanDoSection-stat-value"
                            style={{ color: phaseData.color }}
                          >
                            {stat.value}
                          </span>
                        </div>
                        <span className="WhatYouCanDoSection-stat-label">
                          {stat.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            </div>
          ))}
        </motion.div>
        </div>
      </div>
    </section>
  );
};

export default WhatYouCanDoSection;
