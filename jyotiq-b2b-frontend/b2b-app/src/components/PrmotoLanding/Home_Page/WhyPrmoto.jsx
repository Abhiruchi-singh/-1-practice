import React, { useState } from "react";
import "./WhyPrmoto.css";
import {
  FaRocket,
  FaChartLine,
  FaClock,
  FaUsers,
  FaLightbulb,
  FaShieldAlt,
  FaCloud,
  FaMobile,
  FaCheckCircle,
  FaTimesCircle,
  FaBolt,
  FaCogs,
  FaGlobe,
  FaHeadset,
  FaStar,
  FaRupeeSign,
  FaWhatsapp, FaInbox,
  FaShoppingCart,
  FaCommentDots,
  FaCalendarAlt,
  FaFileAlt,
  FaBullhorn,
  FaArrowRight,
} from "react-icons/fa";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { useNavigate } from "react-router-dom";

const WhyPrmoto = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("traditional");

  const keyBenefits = [
    {
      icon: <FaInbox />,
      title: "Omni Channel Inbox",
      description:
        "Manage all customer conversations across WhatsApp, Email, and Instagram from one unified dashboard.",
      color: "#10B981",
    },
    {
      icon: <FaRupeeSign />,
      title: "Reduce Costs by 40%",
      description:
        "Replace 6+ disconnected tools with one affordable all-in-one platform",
      color: "#6366f1",
    },
    {
      icon: <FaChartLine />,
      title: "3x Better ROI",
      description:
        "Data-driven campaigns with real-time analytics that deliver measurable results",
      color: "#f59e0b",
    },
    {
      icon: <FaUsers />,
      title: "Engage More Customers",
      description:
        "From bookings to reviews, manage every customer touchpoint in one place",
      color: "#ec4899",
    },
  ];

  const problems = [
    {
      problem: "Managing WhatsApp, campaigns, and orders on separate tools",
      solution: "One unified platform — WhatsApp, campaigns, orders & more",
      icon: <FaCogs />,
    },
    {
      problem: "Manually responding to every customer message",
      solution: "AI chatbot handles conversations and orders 24/7",
      icon: <FaWhatsapp />,
    },
    {
      problem: "No system to collect or manage customer reviews",
      solution: "Automated review requests and sentiment tracking",
      icon: <FaCommentDots />,
    },
    {
      problem: "Appointment no-shows costing time and revenue",
      solution: "Smart booking system with automated WhatsApp reminders",
      icon: <FaCalendarAlt />,
    },
    {
      problem: "Product catalogue scattered across platforms",
      solution: "Centralised catalogue with one-click checkout and order tracking",
      icon: <FaShoppingCart />,
    },
    {
      problem: "No consistent content strategy across channels",
      solution: "Content calendar with multi-platform scheduling and analytics",
      icon: <FaFileAlt />,
    },
  ];

  const platformAdvantages = [
    {
      icon: <FaInbox />,
      title: "Omni Channel Inbox",
      description:
        "Manage all customer conversations from a single, unified interface.",
      features: [
        "Unified messaging dashboard",
        "Multi-agent support",
        "Cross-channel context",
        "AI-powered quick replies",
      ],
    },
    {
      icon: <FaBullhorn />,
      title: "Campaign Automation",
      description:
        "Schedule, optimise, and run campaigns across all marketing channels with AI-powered timing.",
      features: [
        "Multi-channel orchestration",
        "AI send-time optimisation",
        "Advanced A/B testing",
        "Integrated PR workflows",
      ],
    },
    {
      icon: <FaShoppingCart />,
      title: "Catalogue & Orders",
      description:
        "Centralise your products and streamline orders with a seamless checkout and tracking experience.",
      features: [
        "Centralised product catalogue",
        "One-click checkout",
        "Real-time order tracking",
        "Inventory automation",
      ],
    },
    {
      icon: <FaCommentDots />,
      title: "Review Management",
      description:
        "Monitor, respond to, and leverage customer reviews across Google, Facebook, and more.",
      features: [
        "Aggregate all platform reviews",
        "AI-assisted response drafts",
        "Sentiment analysis & trends",
        "Automated review requests",
      ],
    },
    {
      icon: <FaCalendarAlt />,
      title: "Booking Management",
      description:
        "Let customers self-book 24/7 while automated reminders slash no-shows.",
      features: [
        "Real-time availability booking",
        "WhatsApp & SMS reminders",
        "Staff scheduling",
        "No-show reduction flows",
      ],
    },
    {
      icon: <FaFileAlt />,
      title: "Content Management",
      description:
        "Plan, create, and publish content across all platforms from a single content calendar.",
      features: [
        "Centralised content calendar",
        "Multi-platform scheduling",
        "Performance analytics",
        "Team collaboration tools",
      ],
    },
  ];

  const useCases = [
    {
      title: "Restaurant Owner",
      scenario: "Struggling with manual order taking and customer follow-ups",
      solution:
        "WhatsApp ordering automation, booking reminders, and review collection campaigns",
      result: "40% increase in repeat customers, 25% more orders",
      icon: "🍽️",
    },
    {
      title: "E-commerce Store",
      scenario: "High cart abandonment and scattered product catalogue",
      solution:
        "Centralised catalogue, automated cart recovery via WhatsApp, and campaign scheduling",
      result: "35% reduction in cart abandonment, 50% higher retention",
      icon: "🛒",
    },
    {
      title: "Service Business",
      scenario: "Appointment no-shows and poor online reputation",
      solution:
        "Smart booking system with WhatsApp reminders and automated review request flows",
      result: "90% reduction in no-shows, 4.8★ average rating in 60 days",
      icon: "💼",
    },
    {
      title: "Small Business Owner",
      scenario: "No time or budget for consistent content and marketing",
      solution:
        "Content calendar, AI campaign suggestions, and one-click multi-channel publishing",
      result: "3x ROI on marketing spend, 10+ hours saved weekly",
      icon: "🏪",
    },
  ];

  const comparisonData = {
    traditional: [
      { feature: "Setup Time", value: "2–4 weeks", icon: <FaTimesCircle /> },
      { feature: "Monthly Cost", value: "₹999–5000+", icon: <FaTimesCircle /> },
      { feature: "WhatsApp Automation", value: "Not included", icon: <FaTimesCircle /> },
      { feature: "Booking Management", value: "Separate tool", icon: <FaTimesCircle /> },
      { feature: "Review Management", value: "Manual only", icon: <FaTimesCircle /> },
      { feature: "Content Scheduling", value: "Another tool", icon: <FaTimesCircle /> },
      { feature: "Analytics", value: "Basic reports", icon: <FaTimesCircle /> },
      { feature: "Support", value: "Business hours only", icon: <FaTimesCircle /> },
    ],
    prmoto: [
      { feature: "Setup Time", value: "5–10 minutes", icon: <FaCheckCircle /> },
      { feature: "Monthly Cost", value: "Starting at ₹999", icon: <FaCheckCircle /> },
      { feature: "WhatsApp Automation", value: "Built-in Chatbots", icon: <FaCheckCircle /> },
      { feature: "Booking Management", value: "Fully integrated", icon: <FaCheckCircle /> },
      { feature: "Review Management", value: "Automated & tracked", icon: <FaCheckCircle /> },
      { feature: "Content Scheduling", value: "Multi-platform, 1 click", icon: <FaCheckCircle /> },
      { feature: "Analytics", value: "Real-time insights", icon: <FaCheckCircle /> },
      { feature: "Support", value: "24/7 Available", icon: <FaCheckCircle /> },
    ],
  };

  const stats = [
    { value: "10+", label: "Businesses", icon: <FaGlobe /> },
    { value: "100+", label: "Users", icon: <FaUsers /> },
    { value: "3x", label: "Average ROI", icon: <FaChartLine /> },
    { value: "40%", label: "Cost Reduction", icon: <FaRupeeSign /> },
  ];

  return (
    <>
      <Navbar />
      <div className="WhyPrmoto">

        {/* Hero Section */}
        <section className="WhyPrmoto-hero">
          <div className="container-fluid px-4 px-lg-5">
            <div className="row align-items-center">
              <div className="col-lg-6">
                <div className="WhyPrmoto-hero-content">
                  <span className="WhyPrmoto-badge">
                    <FaLightbulb /> WHY CHOOSE GrovIT
                  </span>
                  <h1 className="WhyPrmoto-hero-title">
                    Business Should not be a pain.{" "}
                    <span className="WhyPrmoto-gradient-text">
                      It Should be a passion.
                    </span>
                  </h1>
                  <p className="WhyPrmoto-hero-subtitle">
                    GrovIT brings WhatsApp automation, campaigns, orders,
                    bookings, reviews, and content management under one roof —
                    so you can grow without juggling tools.
                  </p>
                  <div className="WhyPrmoto-hero-stats">
                    {stats.map((stat, index) => (
                      <div key={index} className="WhyPrmoto-hero-stat flex gap-2 items-center">
                        <div className="WhyPrmoto-hero-stat-icon">
                          {stat.icon}
                        </div>
                        <div className="WhyPrmoto-hero-stat-value">
                          {stat.value}
                        <div className="WhyPrmoto-hero-stat-label">
                          {stat.label}
                        </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="col-lg-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6 p-4 md:p-8">
                  <div className="WhyPrmoto-grid-card">
                    <div className="WhyPrmoto-grid-card-icon"><FaInbox /></div>
                    <span>Omni Channel Inbox</span>
                  </div>
                  <div className="WhyPrmoto-grid-card">
                    <div className="WhyPrmoto-grid-card-icon"><FaCalendarAlt /></div>
                    <span>Smart Booking System</span>
                  </div>
                  <div className="WhyPrmoto-grid-card">
                    <div className="WhyPrmoto-grid-card-icon"><FaCommentDots /></div>
                    <span>Review Management</span>
                  </div>
                  <div className="WhyPrmoto-grid-card">
                    <div className="WhyPrmoto-grid-card-icon"><FaChartLine /></div>
                    <span>Real-Time Analytics</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="WhyPrmoto-hero-bg"></div>
        </section>

        {/* Key Benefits Section */}
        <section className="WhyPrmoto-benefits">
          <div className="container-fluid px-4 px-lg-5">
            <div className="WhyPrmoto-section-header">
              <h2 className="WhyPrmoto-section-title">
                Why Businesses Choose GrovIT
              </h2>
              <p className="WhyPrmoto-section-subtitle">
                Everything you need to acquire, engage, and retain customers —
                without switching between tools
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {keyBenefits.map((benefit, index) => (
                <div key={index} className="WhyPrmoto-benefit-card">
                  <div
                    className="WhyPrmoto-benefit-icon"
                    style={{ background: benefit.color }}
                  >
                    {benefit.icon}
                  </div>
                  <h3 className="WhyPrmoto-benefit-title">{benefit.title}</h3>
                  <p className="WhyPrmoto-benefit-desc">{benefit.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Problem Solution Section */}
        <section className="WhyPrmoto-problems-v3">
          <div className="WhyPrmoto-problems-v3-bg"></div>
          <div className="container-fluid px-4 px-lg-5" style={{ position: 'relative', zIndex: 2 }}>
            <div className="WhyPrmoto-section-header">
              <span className="WhyPrmoto-section-label">SOLVING REAL PROBLEMS</span>
              <h2 className="WhyPrmoto-section-title">
                From Pain Points to <span className="WhyPrmoto-gradient-text">Growth Points</span>
              </h2>
              <p className="WhyPrmoto-section-subtitle">
                We built each GrovIT module to directly solve a problem
                businesses face every day.
              </p>
            </div>
            
            <div className="WhyPrmoto-problems-grid-v2">
              {problems.map((item, index) => (
                <div key={index} className="WhyPrmoto-problem-card-v3 group">
                  <div className="WhyPrmoto-v3-icon-wrap">
                    {item.icon}
                  </div>
                  
                  <div className="WhyPrmoto-v3-problem">
                    <div className="WhyPrmoto-v3-label problem">
                      <FaTimesCircle /> Problem
                    </div>
                    <p className="WhyPrmoto-v3-text">{item.problem}</p>
                  </div>
                  
                  <div className="WhyPrmoto-v3-solution">
                    <div className="WhyPrmoto-v3-label solution">
                      <FaCheckCircle /> Solution
                    </div>
                    <p className="WhyPrmoto-v3-text solution">{item.solution}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Comparison Section */}
        <section className="WhyPrmoto-comparison">
          <div className="container-fluid px-4 px-lg-5">
            <div className="WhyPrmoto-section-header">
              <h2 className="WhyPrmoto-section-title">
                GrovIT vs Traditional Marketing Tools
              </h2>
              <p className="WhyPrmoto-section-subtitle">
                Stop paying for 6 tools when one does it all better
              </p>
            </div>
            <div className="WhyPrmoto-comparison-tabs">
              <button
                className={`WhyPrmoto-comparison-tab mx-2 ${activeTab === "traditional" ? "active" : ""}`}
                onClick={() => setActiveTab("traditional")}
              >
                Traditional Tools
              </button>
              <button
                className={`WhyPrmoto-comparison-tab ${activeTab === "prmoto" ? "active" : ""}`}
                onClick={() => setActiveTab("prmoto")}
              >
                GrovIT Platform
              </button>
            </div>
            <div className="WhyPrmoto-comparison-table">
              <div className="row">
                <div className="col-lg-6">
                  <div className="WhyPrmoto-comparison-column">
                    <h3 className="WhyPrmoto-comparison-column-title traditional">
                      Traditional Tools
                    </h3>
                    {comparisonData.traditional.map((item, index) => (
                      <div key={index} className="WhyPrmoto-comparison-row traditional">
                        <div className="WhyPrmoto-comparison-feature">{item.feature}</div>
                        <div className="WhyPrmoto-comparison-value">
                          <span className="WhyPrmoto-comparison-icon negative">{item.icon}</span>
                          <span>{item.value}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="col-lg-6">
                  <div className="WhyPrmoto-comparison-column featured">
                    <div className="WhyPrmoto-comparison-badge">Recommended</div>
                    <h3 className="WhyPrmoto-comparison-column-title prmoto">
                      GrovIT Platform
                    </h3>
                    {comparisonData.prmoto.map((item, index) => (
                      <div key={index} className="WhyPrmoto-comparison-row prmoto">
                        <div className="WhyPrmoto-comparison-feature">{item.feature}</div>
                        <div className="WhyPrmoto-comparison-value">
                          <span className="WhyPrmoto-comparison-icon positive">{item.icon}</span>
                          <span>{item.value}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Advantages — 6 modules */}
        <section className="WhyPrmoto-advantages">
          <div className="container-fluid px-4 px-lg-5">
            <div className="WhyPrmoto-section-header">
              <span className="WhyPrmoto-section-label">PLATFORM MODULES</span>
              <h2 className="WhyPrmoto-section-title">
                Everything in One Platform
              </h2>
              <p className="WhyPrmoto-section-subtitle">
                Six integrated modules that work together to grow your business
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {platformAdvantages.map((advantage, index) => (
                <div key={index} className="WhyPrmoto-advantage-card">
                  <div className="WhyPrmoto-advantage-icon">{advantage.icon}</div>
                  <h3 className="WhyPrmoto-advantage-title">{advantage.title}</h3>
                  <p className="WhyPrmoto-advantage-desc">{advantage.description}</p>
                  <ul className="WhyPrmoto-advantage-features">
                    {advantage.features.map((feature, idx) => (
                      <li key={idx}>
                        <FaCheckCircle />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Success Stories Section */}
        <section className="WhyPrmoto-success-stories">
          <div className="container-fluid px-4 px-lg-5">
            <div className="WhyPrmoto-section-header">
              <span className="WhyPrmoto-section-label">PROVEN RESULTS</span>
              <h2 className="WhyPrmoto-section-title">Real Success Stories</h2>
              <p className="WhyPrmoto-section-subtitle">
                See how businesses like yours are winning with GrovIT
              </p>
            </div>
            <div className="WhyPrmoto-story-grid">
              {useCases.map((useCase, index) => (
                <div key={index} className="WhyPrmoto-story-card">
                  <div className="WhyPrmoto-story-header">
                    <div className="WhyPrmoto-story-user">
                      <div className="WhyPrmoto-story-avatar">{useCase.icon}</div>
                      <div>
                        <span>Industry</span>
                        <h4>{useCase.title}</h4>
                      </div>
                    </div>
                    <div className="WhyPrmoto-story-metric">
                      <FaChartLine className="metric-icon" />
                      {useCase.result}
                    </div>
                  </div>
                  
                  <div className="WhyPrmoto-story-content">
                    <div className="WhyPrmoto-story-chunk before">
                      <h5>The Challenge</h5>
                      <p>{useCase.scenario}</p>
                    </div>
                    <div className="WhyPrmoto-story-chunk after">
                      <h5>The GrovIT Solution</h5>
                      <p>{useCase.solution}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="WhyPrmoto-cta">
          <div className="container-fluid px-4 px-lg-5">
            <div className="WhyPrmoto-cta-card">
              <div className="WhyPrmoto-cta-content">
                <div className="WhyPrmoto-cta-icon">
                  <FaRocket />
                </div>
                <h2 className="WhyPrmoto-cta-title">
                  Ready to Transform Your Business?
                </h2>
                <p className="WhyPrmoto-cta-subtitle">
                  Join 10+ businesses already growing with GrovIT's
                  all-in-one automation platform. Start your free trial today —
                  no credit card required.
                </p>
                <div className="WhyPrmoto-cta-actions">
                  <button
                    onClick={() => navigate("/pricing")}
                    className="WhyPrmoto-cta-btn-primary"
                  >
                    Start Free Trial
                    <i className="bi bi-arrow-right ms-2"></i>
                  </button>
                  <button
                    onClick={() => navigate("/contact")}
                    className="WhyPrmoto-cta-btn-secondary"
                  >
                    Schedule a Demo
                  </button>
                </div>
                <div className="WhyPrmoto-cta-features">
                  <div className="WhyPrmoto-cta-feature">
                    <FaCheckCircle />
                    <span>14-day free trial</span>
                  </div>
                  <div className="WhyPrmoto-cta-feature">
                    <FaCheckCircle />
                    <span>No credit card required</span>
                  </div>
                  <div className="WhyPrmoto-cta-feature">
                    <FaCheckCircle />
                    <span>Cancel anytime</span>
                  </div>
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

export default WhyPrmoto;