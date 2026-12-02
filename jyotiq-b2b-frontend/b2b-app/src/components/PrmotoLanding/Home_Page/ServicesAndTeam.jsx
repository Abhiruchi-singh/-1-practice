import React, { useState } from "react";
import { motion } from "framer-motion";
import "./ServicesAndTeam.css";
import { FaCheck, FaCalendarAlt, FaWhatsapp, FaUsers, FaRobot, FaChartBar, FaInbox } from "react-icons/fa";

import digitalMarketingImg from "../images/hero_section_6.png";
import socialMediaImg from "../images/hero_section_5.png";
import brandingImg from "../images/hero_section_4.png";
import aiImg from "../images/hero_section_3.webp";
import analyticsImg from "../images/blog_1.png";
import inboxImg from "../images/blog_2.png";

const ServicesAndTeam = () => {
  const [activeService, setActiveService] = useState(0);

  const services = [
    {
      id: 1,
      icon: <FaWhatsapp />,
      title: "WhatsApp Management",
      shortDesc:
        "Automate conversations & drive customer engagement at scale",
      fullDesc:
        "Leverage the power of WhatsApp to connect with customers at scale. From AI-powered automated replies to multi-agent support and smart campaign tracking, we help your business communicate faster and smarter.",
      image: digitalMarketingImg,
      color: "#10b981",
      gradient: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
      features: [
        "AI-Powered Auto Replies",
        "Multi-Agent Chat Support",
        "Campaign Broadcast",
        "Real-Time Analytics",
      ],
      stats: { value: "85%", label: "Response Rate" },
    },
    {
      id: 2,
      icon: <FaCalendarAlt />,
      title: "Booking Management",
      shortDesc: "Streamline appointments & reduce no-shows",
      fullDesc:
        "Give customers the convenience of 24/7 self-booking while your team stays organized. Automated WhatsApp and SMS reminders, staff scheduling, and real-time availability keep your calendar running smoothly.",
      image: socialMediaImg,
      color: "#8b5cf6",
      gradient: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
      features: [
        "Online Booking Page",
        "Automated Reminders",
        "Staff Scheduling",
        "No-Show Reduction",
      ],
      stats: { value: "40%", label: "No-Shows Reduced" },
    },
    {
      id: 3,
      icon: <FaUsers />,
      title: "CRM",
      shortDesc: "Manage contacts, discover leads & chat in real time",
      fullDesc:
        "Centralize your customer relationships in one place. Upload contacts in bulk via Excel or CSV, discover local business leads, segment with groups and tags, and reply instantly from your real-time client chat.",
      image: brandingImg,
      color: "#ec4899",
      gradient: "linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)",
      features: [
        "Bulk Contact Upload",
        "Location-Based Lead Discovery",
        "Audience Groups, Tags & Filters",
        "Real-Time Client Chat",
      ],
      stats: { value: "3x", label: "Faster Engagement" },
    },
    {
      id: 4,
      icon: <FaRobot />,
      title: "AI Automation",
      shortDesc: "Save time with intelligent workflows & bots",
      fullDesc:
        "Put your repetitive tasks on autopilot. From intelligent lead scoring to 24/7 AI chatbots, let technology handle the heavy lifting so your team can focus on closing deals.",
      image: aiImg,
      color: "#3b82f6",
      gradient: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
      features: [
        "24/7 Chatbots",
        "Smart Lead Scoring",
        "Automated Workflows",
        "Instant Responses",
      ],
      stats: { value: "60%", label: "Time Saved" },
    },
    {
      id: 5,
      icon: <FaChartBar />,
      title: "Analytics & Reports",
      shortDesc: "Make data-driven decisions with ease",
      fullDesc:
        "Get a clear view of your business performance. Track campaign metrics, monitor team response times, and identify growth opportunities with intuitive, real-time dashboards.",
      image: analyticsImg,
      color: "#f59e0b",
      gradient: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
      features: [
        "Real-time Dashboards",
        "Campaign Tracking",
        "Team Performance",
        "Custom Reports",
      ],
      stats: { value: "2x", label: "ROI Growth" },
    },
    {
      id: 6,
      icon: <FaInbox />,
      title: "Omni-Channel Inbox",
      shortDesc: "All your customer messages in one place",
      fullDesc:
        "Never miss a message again. Centralize WhatsApp, Instagram, SMS, and Email into a single, collaborative inbox for your entire support and sales team.",
      image: inboxImg,
      color: "#06b6d4",
      gradient: "linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)",
      features: [
        "Unified Dashboard",
        "Team Collaboration",
        "Cross-channel Sync",
        "Quick Replies",
      ],
      stats: { value: "0", label: "Missed Messages" },
    },
  ];

  return (
    <section className="ServicesAndTeam-services">
      <div className="ServicesAndTeam-container">
        {/* Header */}
        <motion.div
          className="ServicesAndTeam-header"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="ServicesAndTeam-badge">
            <span className="ServicesAndTeam-badge-dot" />
            <span>FULL-SERVICE SOLUTIONS</span>
          </div>
          <h2 className="ServicesAndTeam-title">
            Everything you need to{" "}
            <span className="ServicesAndTeam-gradient-text">grow faster</span>
          </h2>
          <p className="ServicesAndTeam-subtitle">
            Comprehensive tools designed to elevate your brand and drive
            measurable results across every customer touchpoint.
          </p>
        </motion.div>

        {/* Services Grid */}
        <div className="ServicesAndTeam-grid">
          {services.map((service, idx) => (
            <motion.div
              key={service.id}
              className={`ServicesAndTeam-service-card ${
                activeService === idx ? "active" : ""
              }`}
              onMouseEnter={() => setActiveService(idx)}
              style={{
                "--service-color": service.color,
                "--service-gradient": service.gradient,
              }}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.12 }}
            >
              {/* Image Section */}
              <div className="ServicesAndTeam-service-image">
                <img src={service.image} alt={service.title} />
                <div
                  className="ServicesAndTeam-service-overlay"
                  style={{ background: service.gradient }}
                />

                {/* Stats Badge */}
                <div className="ServicesAndTeam-service-stats">
                  <span className="ServicesAndTeam-stats-value">
                    {service.stats.value}
                  </span>
                  <span className="ServicesAndTeam-stats-label">
                    {service.stats.label}
                  </span>
                </div>
              </div>

              {/* Content */}
              <div className="ServicesAndTeam-service-content">
                <div
                  className="ServicesAndTeam-service-icon"
                  style={{ background: service.gradient }}
                >
                  {service.icon}
                </div>

                <h3 className="ServicesAndTeam-service-title">
                  {service.title}
                </h3>
                <p className="ServicesAndTeam-service-desc">
                  {service.shortDesc}
                </p>

                {/* Features List */}
                <ul className="ServicesAndTeam-service-features">
                  {service.features.map((feature, i) => (
                    <li key={i}>
                      <FaCheck style={{ color: service.color }} />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Decorative Corner */}
              <div className="ServicesAndTeam-service-corner" />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ServicesAndTeam;
