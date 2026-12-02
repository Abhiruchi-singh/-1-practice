import React, { useState } from "react";
import "./Partners.css";
import {
  FaHandshake,
  FaRocket,
  FaAward,
  FaChartLine,
  FaUsers,
  FaGlobe,
  FaCode,
  FaStore,
  FaGraduationCap,
  FaCloud,
  FaCheckCircle,
  FaDollarSign,
  FaHeadset,
  FaTrophy,
} from "react-icons/fa";
import Navbar from "./Navbar";

const Partners = () => {
  const [selectedPartnerType, setSelectedPartnerType] = useState("technology");

  const partnerTypes = [
    {
      id: "technology",
      icon: <FaCode />,
      title: "Technology Partners",
      subtitle: "Integration & Development",
      description:
        "Build powerful integrations and expand your product ecosystem with GrovIT's API and tools.",
      color: "#6366f1",
      bgGradient: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
      benefits: [
        "Access to comprehensive API documentation",
        "Technical support and developer resources",
        "Co-marketing opportunities",
        "Revenue sharing on joint solutions",
        "Early access to new features",
      ],
      stats: [
        { value: "200+", label: "API Endpoints" },
        { value: "99.9%", label: "Uptime SLA" },
        { value: "24/7", label: "Dev Support" },
      ],
    },
    {
      id: "reseller",
      icon: <FaStore />,
      title: "Reseller Partners",
      subtitle: "Sales & Distribution",
      description:
        "Grow your business by reselling GrovIT solutions to your customer base with attractive margins.",
      color: "#10B981",
      bgGradient: "linear-gradient(135deg, #10B981 0%, #059669 100%)",
      benefits: [
        "Up to 30% recurring commission",
        "Dedicated partner portal",
        "Sales training and enablement",
        "Lead generation support",
        "White-label options available",
      ],
      stats: [
        { value: "30%", label: "Commission" },
        { value: "50+", label: "Active Resellers" },
        { value: "1K+", label: "Customers Served" },
      ],
    },
    {
      id: "agency",
      icon: <FaRocket />,
      title: "Agency Partners",
      subtitle: "Marketing & Services",
      description:
        "Deliver exceptional marketing automation services to your clients using GrovIT's platform.",
      color: "#f59e0b",
      bgGradient: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
      benefits: [
        "Special agency pricing tiers",
        "Client management dashboard",
        "Training and certification programs",
        "Co-branded marketing materials",
        "Priority support and onboarding",
      ],
      stats: [
        { value: "40%", label: "Discount" },
        { value: "30+", label: "Partner Agencies" },
        { value: "1K+", label: "Managed Accounts" },
      ],
    },
    {
      id: "education",
      icon: <FaGraduationCap />,
      title: "Education Partners",
      subtitle: "Training & Learning",
      description:
        "Empower students and professionals with GrovIT skills through educational partnerships.",
      color: "#ec4899",
      bgGradient: "linear-gradient(135deg, #ec4899 0%, #be185d 100%)",
      benefits: [
        "Free access for educational institutions",
        "Curriculum development support",
        "Instructor training programs",
        "Student certification programs",
        "Research collaboration opportunities",
      ],
      stats: [
        { value: "10+", label: "Universities" },
        { value: "5K+", label: "Students" },
        { value: "Free", label: "For Education" },
      ],
    },
  ];

  const partnerBenefits = [
    {
      icon: <FaDollarSign />,
      title: "Revenue Growth",
      description:
        "Generate new revenue streams with attractive margins and recurring commissions",
    },
    {
      icon: <FaHeadset />,
      title: "Dedicated Support",
      description: "24/7 partner support team ready to help you succeed",
    },
    {
      icon: <FaChartLine />,
      title: "Marketing Resources",
      description:
        "Co-marketing programs, sales enablement, and promotional materials",
    },
    {
      icon: <FaTrophy />,
      title: "Recognition Program",
      description: "Tier-based rewards and exclusive partner events",
    },
    {
      icon: <FaGlobe />,
      title: "Global Network",
      description: "Connect with partners worldwide and expand your reach",
    },
    {
      icon: <FaAward />,
      title: "Certification",
      description: "Professional training and certification programs",
    },
  ];

  const successStories = [
    {
      logo: "🚀",
      company: "TechFlow Solutions",
      type: "Technology Partner",
      result: "Built 50+ integrations, serving 2K+ customers",
      quote:
        "Partnering with GrovIT has opened up new revenue streams for our business.",
    },
    {
      logo: "💼",
      company: "Digital Boost Agency",
      type: "Agency Partner",
      result: "Managing 500+ client accounts with 95% retention",
      quote:
        "GrovIT's platform helps us deliver exceptional results to our clients.",
    },
    {
      logo: "🏪",
      company: "CloudSmart Resellers",
      type: "Reseller Partner",
      result: "$500K+ annual revenue from GrovIT solutions",
      quote: "The partner program is transparent and highly profitable.",
    },
  ];

  const partnerTiers = [
    {
      name: "Silver",
      icon: "🥈",
      revenue: "₹1K+",
      benefits: ["Basic training", "Standard support", "Marketing materials"],
    },
    {
      name: "Gold",
      icon: "🥇",
      revenue: "₹5K+",
      benefits: [
        "Advanced training",
        "Priority support",
        "Co-marketing funds",
        "Dedicated manager",
      ],
    },
    {
      name: "Platinum",
      icon: "💎",
      revenue: "₹25K+",
      benefits: [
        "Executive training",
        "24/7 support",
        "Strategic planning",
        "Custom solutions",
        "Revenue guarantees",
      ],
    },
  ];

  const selected = partnerTypes.find((type) => type.id === selectedPartnerType);

  return (
    <>
      <Navbar />
      <div className="Partners">
        {/* Hero Section */}
        <section className="Partners-hero">
          <div className="container-fluid px-4 px-lg-5">
            <div className="Partners-hero-content">
              <span className="Partners-badge">
                <FaHandshake /> PARTNER WITH US
              </span>
              <h1 className="Partners-hero-title">
                Grow Together with{" "}
                <span className="Partners-gradient-text">GrovIT</span>
              </h1>
              <p className="Partners-hero-subtitle">
                Join our global partner ecosystem and unlock new opportunities
                for growth, innovation, and success
              </p>
              <div className="Partners-hero-stats">
                <div className="Partners-hero-stat">
                  <div className="Partners-hero-stat-value">100+</div>
                  <div className="Partners-hero-stat-label">
                    Active Partners
                  </div>
                </div>
                <div className="Partners-hero-stat">
                  <div className="Partners-hero-stat-value">1</div>
                  <div className="Partners-hero-stat-label">Country</div>
                </div>
                <div className="Partners-hero-stat">
                  <div className="Partners-hero-stat-value">₹50k+</div>
                  <div className="Partners-hero-stat-label">
                    Partner Revenue
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="Partners-hero-bg"></div>
        </section>

        {/* Partner Types Section */}
        <section className="Partners-types">
          <div className="container-fluid px-4 px-lg-5">
            <div className="Partners-types-header">
              <h2 className="Partners-section-title">
                Choose Your Partnership
              </h2>
              <p className="Partners-section-subtitle">
                Select the partnership type that aligns with your business goals
              </p>
            </div>

            {/* Partner Type Cards */}
            <div className="Partners-type-cards">
              {partnerTypes.map((type) => (
                <div
                  key={type.id}
                  className={`Partners-type-card ${
                    selectedPartnerType === type.id ? "active" : ""
                  }`}
                  onClick={() => setSelectedPartnerType(type.id)}
                >
                  <div
                    className="Partners-type-icon"
                    style={{ background: type.bgGradient }}
                  >
                    {type.icon}
                  </div>
                  <h4>{type.title}</h4>
                  <p>{type.subtitle}</p>
                </div>
              ))}
            </div>

            {/* Selected Partner Details */}
            <div className="Partners-type-details">
              <div className="row align-items-center">
                <div className="col-lg-7">
                  <div className="Partners-details-content">
                    <span
                      className="Partners-details-label"
                      style={{
                        background: `${selected.color}20`,
                        color: selected.color,
                      }}
                    >
                      {selected.subtitle}
                    </span>
                    <h3 className="Partners-details-title">{selected.title}</h3>
                    <p className="Partners-details-desc">
                      {selected.description}
                    </p>

                    <h5 className="Partners-benefits-title">
                      Partnership Benefits
                    </h5>
                    <ul className="Partners-benefits-list">
                      {selected.benefits.map((benefit, index) => (
                        <li key={index}>
                          <span
                            className="Partners-benefit-icon"
                            style={{ background: selected.color }}
                          >
                            <FaCheckCircle />
                          </span>
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      className="Partners-apply-btn"
                      style={{ background: selected.bgGradient }}
                    >
                      Apply Now
                      <i className="bi bi-arrow-right ms-2"></i>
                    </button>
                  </div>
                </div>

                <div className="col-lg-5">
                  <div
                    className="Partners-stats-card"
                    style={{ borderColor: selected.color }}
                  >
                    <div className="Partners-stats-header">
                      <div
                        className="Partners-stats-icon"
                        style={{ background: selected.bgGradient }}
                      >
                        {selected.icon}
                      </div>
                      <h4>Partner Statistics</h4>
                    </div>
                    <div className="Partners-stats-grid">
                      {selected.stats.map((stat, index) => (
                        <div key={index} className="Partners-stat-item">
                          <div
                            className="Partners-stat-value"
                            style={{ color: selected.color }}
                          >
                            {stat.value}
                          </div>
                          <div className="Partners-stat-label">
                            {stat.label}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Partner Benefits Section */}
        <section className="Partners-benefits-section">
          <div className="container-fluid px-4 px-lg-5">
            <div className="Partners-benefits-header">
              <h2 className="Partners-section-title">
                Why Partner with GrovIT?
              </h2>
              <p className="Partners-section-subtitle">
                Comprehensive support and resources to ensure your success
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {partnerBenefits.map((benefit, index) => (
                <div key={index} className="Partners-benefit-card">
                  <div className="Partners-benefit-card-icon">
                    {benefit.icon}
                  </div>
                  <h4 className="Partners-benefit-card-title">
                    {benefit.title}
                  </h4>
                  <p className="Partners-benefit-card-desc">
                    {benefit.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Partner Tiers Section */}
        <section className="Partners-tiers">
          <div className="container-fluid px-4 px-lg-5">
            <div className="Partners-tiers-header">
              <span className="Partners-section-label">PARTNER PROGRAM</span>
              <h2 className="Partners-section-title">Tier-Based Rewards</h2>
              <p className="Partners-section-subtitle">
                Unlock more benefits as you grow with us
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {partnerTiers.map((tier, index) => (
                <div
                  key={index}
                  className={`Partners-tier-card ${index === 2 ? "featured" : ""}`}
                >
                  {index === 2 && (
                    <div className="Partners-tier-badge">Most Popular</div>
                  )}
                  <div className="Partners-tier-icon">{tier.icon}</div>
                  <h3 className="Partners-tier-name">{tier.name}</h3>
                  <div className="Partners-tier-revenue">
                    {tier.revenue} Annual Revenue
                  </div>
                  <ul className="Partners-tier-benefits">
                    {tier.benefits.map((benefit, idx) => (
                      <li key={idx}>
                        <FaCheckCircle />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Success Stories Section */}
        <section className="Partners-success">
          <div className="container-fluid px-4 px-lg-5">
            <div className="Partners-success-header">
              <h2 className="Partners-section-title">
                Partner Success Stories
              </h2>
              <p className="Partners-section-subtitle">
                See how our partners are thriving with GrovIT
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {successStories.map((story, index) => (
                <div key={index} className="Partners-success-card">
                  <div className="Partners-success-logo">{story.logo}</div>
                  <h4 className="Partners-success-company">{story.company}</h4>
                  <div className="Partners-success-type">{story.type}</div>
                  <div className="Partners-success-result">{story.result}</div>
                  <p className="Partners-success-quote">"{story.quote}"</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="Partners-cta">
          <div className="container-fluid px-4 px-lg-5">
            <div className="Partners-cta-card">
              <div className="Partners-cta-content">
                <div className="Partners-cta-icon">
                  <FaHandshake />
                </div>
                <h2 className="Partners-cta-title">
                  Ready to Become a Partner?
                </h2>
                <p className="Partners-cta-subtitle">
                  Join our growing partner ecosystem and start your journey to
                  success
                </p>
                <div className="Partners-cta-actions">
                  <button className="Partners-cta-btn-primary">
                    Apply for Partnership
                    <i className="bi bi-arrow-right ms-2"></i>
                  </button>
                  <button className="Partners-cta-btn-secondary">
                    Download Partner Guide
                    <i className="bi bi-download ms-2"></i>
                  </button>
                </div>
                <div className="Partners-cta-contact">
                  <p>
                    Have questions?{" "}
                    <a href="mailto:partners@grovit.com">
                      Contact our partner team
                    </a>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default Partners;
