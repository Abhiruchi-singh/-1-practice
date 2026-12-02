import React, { useState, useRef } from "react";
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useNavigate } from "react-router-dom";
import "./Company.css";
import {
  FaRocket,
  FaUsers,
  FaLightbulb,
  FaHandshake,
  FaLinkedin,
  FaTwitter,
  FaGlobe,
  FaAward,
  FaChartLine,
  FaHeart,
} from "react-icons/fa";
import Navbar from "./Navbar";

const Company = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("mission");

  const sectionRef = useRef(null);
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);
  
  const springConfig = { damping: 25, stiffness: 300 };
  const cursorXSpring = useSpring(cursorX, springConfig);
  const cursorYSpring = useSpring(cursorY, springConfig);
  
  const [isHovered, setIsHovered] = useState(false);
  const [isButtonHovered, setIsButtonHovered] = useState(false);

  const handleMouseMove = (e) => {
      if (sectionRef.current) {
          const rect = sectionRef.current.getBoundingClientRect();
          cursorX.set(e.clientX - rect.left);
          cursorY.set(e.clientY - rect.top);
      }
  };

  const values = [
    {
      icon: <FaLightbulb />,
      title: "Innovation First",
      description:
        "We constantly push boundaries to deliver cutting-edge solutions that transform businesses.",
    },
    {
      icon: <FaUsers />,
      title: "Customer Obsessed",
      description:
        "Our customers' success is our success. We listen, adapt, and deliver exceptional value.",
    },
    {
      icon: <FaHandshake />,
      title: "Transparency",
      description:
        "We believe in open communication and building trust through honest relationships.",
    },
    {
      icon: <FaHeart />,
      title: "Passion & Excellence",
      description:
        "We're passionate about what we do and committed to excellence in everything we deliver.",
    },
  ];

  const milestones = [
    {
      year: "2026",
      title: "Company Founded",
      description:
        "Started with a vision to revolutionize marketing automation",
    },
    // {
    //   year: "2021",
    //   title: "First 1000 Users",
    //   description: "Reached our first major milestone with rapid adoption",
    // },
    // {
    //   year: "2023",
    //   title: "Series A Funding",
    //   description: "Raised $10M to accelerate product development",
    // },
    // {
    //   year: "2025",
    //   title: "Global Expansion",
    //   description: "Expanded to 24 countries with 10K+ active users",
    // },
  ];

  const stats = [
    { icon: <FaUsers />, value: "10+", label: "Businesses" },
    { icon: <FaGlobe />, value: "100+", label: "Users" },
    { icon: <FaAward />, value: "98%", label: "Customer Satisfaction" },
    { icon: <FaChartLine />, value: "3x", label: "Average ROI" },
  ];

  return (
    <>
      <Navbar />

      <div className="Company">
        {/* Hero Section */}
        <section className="Company-hero">
          <div className="container-fluid px-4 px-lg-5">
            <div className="Company-hero-content">
              <span className="Company-badge">
                <FaRocket /> ABOUT GrovIT
              </span>
              <h1 className="Company-hero-title">
                Building the Future of{" "}
                <span className="Company-gradient-text">
                  Marketing Automation
                </span>
              </h1>
              <p className="Company-hero-subtitle">
                We're on a mission to empower businesses of all sizes with
                AI-powered marketing tools that drive real growth and meaningful
                connections with customers.
              </p>
              <div className="Company-hero-stats">
                {stats.map((stat, index) => (
                  <div key={index} className="Company-hero-stat flex items-center justify-center gap-2 lg:gap-3 mx-0 lg:mx-4">
                    <div className="Company-hero-stat-icon">{stat.icon}</div>
                    <div className="Company-hero-stat-value">{stat.value}

                    <div className="Company-hero-stat-label">{stat.label}</div>

                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="Company-hero-bg"></div>
        </section>

        {/* Story Section */}
        <section className="Company-story">
          <div className="container-fluid px-4 px-lg-5">
            <div className="row align-items-center">
              <div className="col-lg-6">
                <div className="Company-story-image">
                  <div className="Company-story-image-wrapper">
                    <img
                      src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800"
                      alt="Our Team"
                    />
                    <div className="Company-story-image-overlay"></div>
                  </div>
                </div>
              </div>
              <div className="col-lg-6">
                <div className="Company-story-content">
                  <span className="Company-section-label">OUR STORY</span>
                  <h2 className="Company-section-title">
                    Started with a Simple Idea
                  </h2>
                  <p className="Company-section-text">
                    In 2020, we noticed that small and medium businesses were
                    struggling with fragmented marketing tools that were either
                    too expensive or too complicated. We set out to change that.
                  </p>
                  <p className="Company-section-text">
                    Today, GrovIT powers marketing operations for over 10,000
                    businesses worldwide, helping them connect with customers
                    through AI-powered automation, WhatsApp marketing, and
                    seamless campaign management.
                  </p>
                  <div className="Company-story-highlight">
                    <div className="Company-story-highlight-icon">
                      <FaLightbulb />
                    </div>
                    <div>
                      <strong>Our Vision:</strong> To make world-class marketing
                      automation accessible to every business, regardless of
                      size or budget.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Mission, Vision, Values Tabs */}
        <section className="Company-mission">
          <div className="container-fluid px-4 px-lg-5">
            <div className="Company-mission-header">
              <h2 className="Company-section-title text-center">
                What Drives Us
              </h2>
              <p className="Company-section-subtitle text-center">
                Our core principles guide everything we do
              </p>
            </div>

            <div className="Company-tabs">
              <div className="Company-tabs-nav">
                <button
                  className={`Company-tab ${
                    activeTab === "mission" ? "active" : ""
                  }`}
                  onClick={() => setActiveTab("mission")}
                >
                  Mission
                </button>
                <button
                  className={`Company-tab ${
                    activeTab === "vision" ? "active" : ""
                  }`}
                  onClick={() => setActiveTab("vision")}
                >
                  Vision
                </button>
                <button
                  className={`Company-tab ${
                    activeTab === "values" ? "active" : ""
                  }`}
                  onClick={() => setActiveTab("values")}
                >
                  Values
                </button>
              </div>

              <div className="Company-tabs-content">
                {activeTab === "mission" && (
                  <div className="Company-tab-panel">
                    <h3>Our Mission</h3>
                    <p>
                      To democratize marketing automation by providing powerful,
                      intuitive, and affordable tools that enable businesses to
                      build meaningful relationships with their customers at
                      scale.
                    </p>
                    <ul className="Company-list">
                      <li>
                        Make advanced marketing technology accessible to all
                      </li>
                      <li>
                        Empower businesses to grow through intelligent
                        automation
                      </li>
                      <li>Deliver measurable ROI for every customer</li>
                    </ul>
                  </div>
                )}

                {activeTab === "vision" && (
                  <div className="Company-tab-panel">
                    <h3>Our Vision</h3>
                    <p>
                      To become the world's most trusted marketing automation
                      platform, helping millions of businesses thrive in the
                      digital age through AI-powered innovation and exceptional
                      customer experience.
                    </p>
                    <ul className="Company-list">
                      <li>Be the go-to platform for marketing-led growth</li>
                      <li>Pioneer AI-driven customer engagement solutions</li>
                      <li>Build a global community of successful businesses</li>
                    </ul>
                  </div>
                )}

                {activeTab === "values" && (
                  <div className="Company-tab-panel">
                    <h3>Our Values</h3>
                    <div className="Company-values-grid">
                      {values.map((value, index) => (
                        <div key={index} className="Company-value-card">
                          <div className="Company-value-icon">{value.icon}</div>
                          <h4>{value.title}</h4>
                          <p>{value.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Timeline Section */}
        <section className="Company-timeline">
          <div className="container-fluid px-4 px-lg-5">
            <div className="Company-timeline-header">
              <span className="Company-section-label">OUR JOURNEY</span>
              <h2 className="Company-section-title text-center">
                Milestones That Matter
              </h2>
            </div>

            <div className="Company-timeline-wrapper">
              {milestones.map((milestone, index) => (
                <div key={index} className="Company-timeline-item">
                  <div className="Company-timeline-marker"></div>
                  <div className="Company-timeline-content">
                    <div className="Company-timeline-year">
                      {milestone.year}
                    </div>
                    <h4 className="Company-timeline-title">
                      {milestone.title}
                    </h4>
                    <p className="Company-timeline-desc">
                      {milestone.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Team Section */}
        {/* <section className="Company-team">
          <div className="container-fluid px-4 px-lg-5">
            <div className="Company-team-header">
              <span className="Company-section-label">MEET THE TEAM</span>
              <h2 className="Company-section-title text-center">
                The People Behind GrovIT
              </h2>
              <p className="Company-section-subtitle text-center">
                A diverse team of passionate individuals building the future of
                marketing
              </p>
            </div>

            <div className="row g-4">
              {teamMembers.map((member, index) => (
                <div key={index} className="col-lg-3 col-md-6">
                  <div className="Company-team-card">
                    <div className="Company-team-image">
                      <img src={member.image} alt={member.name} />
                      <div className="Company-team-overlay">
                        <div className="Company-team-socials">
                          <a
                            href={member.linkedin}
                            className="Company-social-link"
                          >
                            <FaLinkedin />
                          </a>
                          <a
                            href={member.twitter}
                            className="Company-social-link"
                          >
                            <FaTwitter />
                          </a>
                        </div>
                      </div>
                    </div>
                    <div className="Company-team-info">
                      <h4 className="Company-team-name">{member.name}</h4>
                      <div className="Company-team-role">{member.role}</div>
                      <p className="Company-team-bio">{member.bio}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section> */}

        {/* CTA Section */}
        <section 
            ref={sectionRef}
            className="Company-cta relative overflow-hidden cursor-none"
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
          {isHovered && !isButtonHovered && (
              <motion.div
                  className="absolute top-0 left-0 pointer-events-none z-50 flex items-center justify-center"
                  style={{
                      x: cursorXSpring,
                      y: cursorYSpring,
                      translateX: "-50%",
                      translateY: "-50%"
                  }}
              >
                  <div className="relative w-8 h-8 rounded-full border-2 border-white flex items-center justify-center shadow-[0_0_10px_rgba(255,255,255,0.3)]">
                      <div className="w-1.5 h-1.5 bg-white rounded-full shadow-[0_0_5px_rgba(255,255,255,0.8)]"></div>
                  </div>
              </motion.div>
          )}
          <div className="container-fluid px-4 px-lg-5 relative z-10">
            <div className="Company-cta-card">
              <div className="Company-cta-icon">
                <FaRocket />
              </div>
              <h2 className="Company-cta-title">Join Us on Our Journey</h2>
              <p className="Company-cta-subtitle">
                We're always looking for talented people who share our passion
                for innovation and excellence
              </p>
              <div className="Company-cta-actions">
                {/* <button className="Company-cta-btn-primary">
                  View Open Positions
                  <i className="bi bi-arrow-right ms-2"></i>
                </button> */}
                <button
                  className="Company-cta-btn-secondary"
                  onClick={() => navigate("/contact")}
                  onMouseEnter={() => setIsButtonHovered(true)}
                  onMouseLeave={() => setIsButtonHovered(false)}
                >
                  Contact Us
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default Company;
