import React, { useState, useEffect, useRef } from "react";
import { useInView, animate } from "framer-motion";
import { useNavigate } from "react-router-dom";
import "./Solutions.css";
import {
  FaWhatsapp, FaInbox,
  FaChartLine,
  FaShoppingCart,
  FaRocket,
  FaBullhorn,
  FaUsers,
  FaCalendarAlt,
  FaFileAlt,
  FaMicrophone,
  FaChartBar,
} from "react-icons/fa";
import Navbar from "./Navbar";
import LandingVideoSection from "./LandingVideoSection";
import Footer from "./Footer";

import whatsappAutomationImg from "../images/whatsapp_automation.png";
import campaignManagementImg from "../images/campaign_management.png";
import catalogueDashboardImg from "../images/catalogue_dashboard.png";
import crmDashboardImg from "../images/crm_dashboard.png";
import bookingManagementImg from "../images/booking_management.png";
import analyticsDashboardImg from "../images/analytics_dashboard.png";
import aiCallingImg from "../images/ai_calling.png";

const AnimatedNumber = ({ from = 0, to, duration = 0.5, suffix = "", prefix = "" }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.5 });

  useEffect(() => {
    if (isInView) {
      const controls = animate(from, to, {
        duration,
        ease: "easeOut",
        onUpdate(value) {
          if (ref.current) {
            ref.current.textContent = `${prefix}${Math.round(value)}${suffix}`;
          }
        },
      });
      return () => controls.stop();
    }
  }, [isInView, from, to, duration, prefix, suffix]);

  return <span ref={ref}>{prefix}{from}{suffix}</span>;
};

const Solutions = () => {
  const navigate = useNavigate();
  const [hoveredCard, setHoveredCard] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const solutions = [
    {
      id: 1,
      number: "01",
      icon: <FaInbox />,
      title: "Omni Channel Inbox",
      description: "Manage all customer conversations from a single, unified interface",
      color: "#10B981",
      bgColor: "rgba(16, 185, 129, 0.1)",
      image: whatsappAutomationImg,
      features: [
        "Unified messaging dashboard",
        "Multi-agent support",
        "Cross-channel context",
      ],
    },
    {
      id: 2,
      number: "02",
      icon: <FaChartLine />,
      title: "Campaign Automation",
      description: "Streamline your marketing across all channels",
      color: "#8b5cf6",
      bgColor: "rgba(139, 92, 246, 0.1)",
      image: campaignManagementImg,
      features: [
        "Schedule and optimise across channels",
        "Best send times and content",
        "PR and marketing baked in",
      ],
    },
    {
      id: 3,
      number: "03",
      icon: <FaShoppingCart />,
      title: "Catalogue & Order Management",
      description: "Seamless product and order operations",
      color: "#f59e0b",
      bgColor: "rgba(245, 158, 11, 0.1)",
      image: catalogueDashboardImg,
      features: [
        "Centralised product catalogue",
        "Seamless checkout",
        "Integrated order tracking",
      ],
    },
    {
      id: 4,
      number: "04",
      icon: <FaUsers />,
      title: "CRM",
      description: "Manage contacts, discover leads & chat in real time",
      color: "#ec4899",
      bgColor: "rgba(236, 72, 153, 0.1)",
      image: crmDashboardImg,
      features: [
        "Bulk Contact Upload via Excel/CSV",
        "Location-Based Lead Discovery",
        "Audience Groups, Tags & Filters",
        "Real-Time Client Chat",
      ],
    },
    {
      id: 5,
      number: "05",
      icon: <FaCalendarAlt />,
      title: "Booking Management",
      description: "Streamline appointments and cut no-shows",
      color: "#6366f1",
      bgColor: "rgba(99, 102, 241, 0.1)",
      image: bookingManagementImg,
      features: [
        "Online booking with real-time availability",
        "Automated WhatsApp & SMS reminders",
        "Staff scheduling & no-show reduction",
      ],
    },
    {
      id: 6,
      number: "06",
      icon: <FaFileAlt />,
      title: "Content Management",
      description: "Create, schedule and manage content across all platforms",
      color: "#06b6d4",
      bgColor: "rgba(6, 182, 212, 0.1)",
      image: analyticsDashboardImg,
      features: [
        "Centralised content calendar",
        "Multi-platform post scheduling",
        "Performance tracking & analytics",
      ],
    },
    {
      id: 7,
      number: "07",
      icon: <FaMicrophone />,
      title: "AI Calling",
      description: "Scale reach with intelligent voice bots that handle conversations and book appointments naturally.",
      color: "#3b82f6",
      bgColor: "rgba(59, 130, 246, 0.1)",
      image: aiCallingImg,
      features: [
        "Human-like conversational AI",
        "Automated calendar booking",
        "Objection handling & FAQs",
        "24/7 scalable calling",
      ],
    },
    {
      id: 8,
      number: "08",
      icon: <FaChartBar />,
      title: "Analytics & Reports",
      description: "Visualize business performance in real-time. Track campaign success, delivery rates, and revenue in one intuitive dashboard.",
      color: "#06b6d4",
      bgColor: "rgba(6, 182, 212, 0.1)",
      image: analyticsDashboardImg,
      features: [
        "Real-time visual dashboards",
        "Multi-channel campaign delivery metrics",
        "Booking and session revenue tracking",
        "Custom exportable reports",
      ],
    },
  ];

  const additionalFeatures = [
    {
      icon: <FaRocket />,
      title: "Growth at Scale",
      description: "Built to grow with your business from startup to enterprise",
    },
    {
      icon: <FaBullhorn />,
      title: "Marketing Excellence",
      description: "Automation-powered marketing that delivers real results",
    },
    {
      icon: <FaUsers />,
      title: "Customer First",
      description: "Tools designed to enhance customer experience and loyalty",
    },
  ];

  return (
    <>
      <Navbar />
      <div className="Solutions">

        {/* Video Section */}
        <section className="Solutions-video" style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
            <div style={{ width: '100%', overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.1)' }}>
              <LandingVideoSection 
                forcePlay={true} 
                loop={true} 
                showCTA={false}
              />
            </div>
        </section>

        {/* Main Solutions Cards */}
        <section className="Solutions-cards-section">
          <div className="container-fluid px-4 px-lg-5">
            <div style={{ textAlign: 'center', marginBottom: '3rem', marginTop: '2rem' }}>
              <h2 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '1rem', color: '#1e293b' }}>
                Powerful Tools for Complete Automation
              </h2>
              <p style={{ fontSize: '1.2rem', color: '#64748b', maxWidth: '800px', margin: '0 auto' }}>
                Discover how our suite of automated solutions can transform your customer engagement, streamline operations, and drive unmatched growth.
              </p>
            </div>
            <div className="Solutions-cards-grid">
              {solutions.map((solution) => (
                <div
                  key={solution.id}
                  onMouseEnter={() => setHoveredCard(solution.id)}
                  onMouseLeave={() => setHoveredCard(null)}
                >
                  <div
                    className={`Solutions-card ${hoveredCard === solution.id ? "hovered" : ""}`}
                    style={{
                      borderColor: solution.color,
                      background: "#ffffff",
                    }}
                  >
                    {/* Card Header */}
                    <div className="Solutions-card-header">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, paddingRight: '0.5rem' }}>
                        <span
                          className="Solutions-card-number"
                          style={{ color: solution.color, fontSize: '2rem' }}
                        >
                          {solution.number}
                        </span>
                        <h3 className="Solutions-card-title" style={{ margin: 0 }}>{solution.title}</h3>
                      </div>
                      <div
                        className="Solutions-card-icon"
                        style={{
                          background: solution.color,
                          boxShadow: `0 6px 16px ${solution.color}40`,
                        }}
                      >
                        {solution.icon}
                      </div>
                    </div>

                    <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <div style={{ opacity: hoveredCard === solution.id ? 0 : 1, transition: 'opacity 0.3s ease', display: 'flex', flexDirection: 'column', flex: 1 }}>
                        {/* Card Content */}
                        <p className="Solutions-card-description">
                          {solution.description}
                        </p>

                        {/* Features List */}
                        <ul className="Solutions-card-features">
                          {solution.features.map((feature, index) => (
                            <li key={index}>
                              <span
                                className="Solutions-feature-icon"
                                style={{ background: solution.color }}
                              >
                                ✓
                              </span>
                              <span>{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Hover Image Reveal */}
                      <div style={{
                          position: 'absolute',
                          top: 0, left: 0, right: 0, bottom: 0,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          opacity: hoveredCard === solution.id ? 1 : 0,
                          transform: hoveredCard === solution.id ? 'translateY(0)' : 'translateY(20px)',
                          transition: 'all 0.4s ease',
                          pointerEvents: 'none'
                      }}>
                          <img src={solution.image} alt={solution.title} style={{ width: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: '8px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }} />
                      </div>
                    </div>

                    {/* CTA Button */}
                    {/* <button
                      className="Solutions-card-btn"
                      style={{
                        background: solution.color,
                        boxShadow: `0 3px 10px ${solution.color}40`,
                      }}
                    >
                      <span>Learn More</span>
                      <i className="bi bi-arrow-right"></i>
                    </button> */}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Additional Features Section */}
        <section className="Solutions-additional">
          <div className="container-fluid px-4 px-lg-5">
            <div className="Solutions-additional-header">
              <h2 className="Solutions-section-title">Why Choose GrovIT?</h2>
              <p className="Solutions-section-subtitle">
                Comprehensive solutions designed for modern businesses
              </p>
            </div>
            <div className="Solutions-features-grid">
              {additionalFeatures.map((feature, index) => (
                <div key={index} className="Solutions-feature-card">
                  <div className="Solutions-feature-card-icon">
                    {feature.icon}
                  </div>
                  <h4 className="Solutions-feature-card-title">
                    {feature.title}
                  </h4>
                  <p className="Solutions-feature-card-desc">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="Solutions-cta">
          <div className="container-fluid px-4 px-lg-5">
            <div className="Solutions-cta-card">
              <div className="Solutions-cta-content">
                <h2 className="Solutions-cta-title">
                  Ready to Transform Your Business?
                </h2>
                <p className="Solutions-cta-subtitle">
                  Join 10+ businesses growing with GrovIT's powerful
                  automation platform
                </p>
                <div className="Solutions-cta-actions">
                  <button className="Solutions-cta-btn-primary" onClick={() => navigate("/pricing")}>
                    Get Started Free
                    <i className="bi bi-arrow-right ms-2"></i>
                  </button>
                  <button className="Solutions-cta-btn-secondary" onClick={() => navigate("/contact")}>
                    Book a Demo
                  </button>
                </div>
              </div>
              <div className="Solutions-cta-stats">
                <div className="Solutions-stat">
                  <div className="Solutions-stat-value">
                    <AnimatedNumber to={100} suffix="+" />
                  </div>
                  <div className="Solutions-stat-label">Users</div>
                </div>
                <div className="Solutions-stat">
                  <div className="Solutions-stat-value">
                    <AnimatedNumber to={98} suffix="%" />
                  </div>
                  <div className="Solutions-stat-label">Satisfaction Rate</div>
                </div>
                <div className="Solutions-stat">
                  <div className="Solutions-stat-value">
                    <AnimatedNumber to={24} suffix="/7" />
                  </div>
                  <div className="Solutions-stat-label">Support</div>
                </div>
              </div>
            </div>
          </div>
        </section>
        
        <Footer />
      </div>
    </>
  );
};

export default Solutions;