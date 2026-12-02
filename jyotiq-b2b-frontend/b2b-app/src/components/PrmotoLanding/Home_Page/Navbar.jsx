import React, { useState, useEffect } from "react";
import "./Navbar.css";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from 'framer-motion';
import BrandLogo from "../images/grovit_logo.png";

let hasPlayedIntro = false;
const transitionSettings = { duration: 0.5, ease: [0.65, 0, 0.35, 1] };
let megaMenuTimeout;

const Navbar = ({ login }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const handleLogin = login || (() => navigate("/login"));
  const [showMegaMenu, setShowMegaMenu] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("English");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isHomePage = location.pathname === '/';
  const shouldAnimate = isHomePage && !hasPlayedIntro;

  const [animState, setAnimState] = useState(
      shouldAnimate ? 'intro' : 'complete'
  );

  useEffect(() => {
      if (animState === 'intro') {
          document.body.style.overflow = 'hidden';
          const t1 = setTimeout(() => setAnimState('tagline-exit'), 1000); 
          return () => clearTimeout(t1);
      }
      if (animState === 'tagline-exit') {
          const t2 = setTimeout(() => setAnimState('collapse'), 250); 
          return () => clearTimeout(t2);
      }
      if (animState === 'collapse') {
          const t3 = setTimeout(() => {
              setAnimState('complete');
              hasPlayedIntro = true;
              document.body.style.overflow = '';
          }, 600); 
          return () => clearTimeout(t3);
      }
  }, [animState]);

  useEffect(() => {
    if (mobileMenuOpen && animState === 'complete') {
      document.body.style.overflow = "hidden";
    } else if (animState === 'complete') {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [mobileMenuOpen, animState]);

  const handleMegaMenuEnter = () => {
    clearTimeout(megaMenuTimeout);
    setShowMegaMenu(true);
  };
  const handleMegaMenuLeave = () => {
    megaMenuTimeout = setTimeout(() => setShowMegaMenu(false), 150);
  };
  const toggleMobileMenu = () => setMobileMenuOpen(!mobileMenuOpen);
  const closeMobileMenu = () => setMobileMenuOpen(false);

  const languages = [
    { name: "English", code: "en" },
    { name: "Français", code: "fr" },
    { name: "日本語", code: "ja" },
    { name: "한국어", code: "ko" },
    { name: "Português BR", code: "pt-br" },
    { name: "Español", code: "es" },
    { name: "Deutsch", code: "de" },
  ];

  const isComplete = animState === 'complete';
  const isFullscreen = animState === 'intro' || animState === 'tagline-exit';

  return (
    <>
      <motion.nav 
        layout={!isComplete}
        transition={transitionSettings}
        className="prmoto-navbar"
        initial={!isComplete && isHomePage ? { backgroundColor: '#ffffff', minHeight: '100vh' } : {}}
        animate={isFullscreen 
          ? { backgroundColor: '#ffffff', minHeight: '100vh' } 
          : { backgroundColor: 'rgba(255,255,255,0)', minHeight: '0vh', transitionEnd: { backgroundColor: '', minHeight: '' } }
        }
        style={{ 
            overflow: isFullscreen ? 'hidden' : 'visible',
            transition: !isComplete && isHomePage ? 'none' : '',
            display: 'flex',
            flexDirection: 'column'
        }}
      >
        <div className="container-fluid px-4 px-lg-5" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <motion.div 
              layout={!isComplete}
              transition={transitionSettings}
              className="navbar-content"
              style={{ 
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  flexDirection: isFullscreen ? 'column' : 'row',
                  justifyContent: isFullscreen ? 'center' : 'space-between'
              }}
          >
            {/* Logo */}
            <motion.a 
                layout={!isComplete}
                transition={transitionSettings}
                className="navbar-logo" 
                onClick={() => navigate("/")} 
                style={{ zIndex: 10, cursor: 'pointer' }}
            >
                <motion.img 
                    layout={!isComplete}
                    transition={transitionSettings}
                    src={BrandLogo} 
                    alt="GrovIT" 
                    style={isFullscreen ? { height: '80px', width: 'auto' } : {}}
                />
            </motion.a>

            {/* Tagline */}
            <AnimatePresence>
                {animState === 'intro' && (
                    <motion.div 
                        layout={!isComplete}
                        transition={transitionSettings}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10, transition: { duration: 0.3 } }}
                        style={{ marginTop: '8px', color: '#64748b', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}
                    >
                        AI-Powered Business Growth
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Desktop Menu */}
            {!isFullscreen && (
                <motion.ul 
                    className="navbar-menu d-none d-lg-flex"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                >
                  {[
                    { label: "Why GrovIT?", path: "/why-grovit", isMega: false },
                    { label: "Solutions", path: "/solutions", isMega: false },
                    { label: "Pricing", path: "/pricing", isMega: false }
                  ].map((item, i) => (
                      <motion.li 
                          key={item.label}
                          className={`nav-item ${item.isMega ? 'mega-trigger' : ''}`}
                          onMouseEnter={item.isMega ? handleMegaMenuEnter : undefined}
                          onMouseLeave={item.isMega ? handleMegaMenuLeave : undefined}
                          initial={shouldAnimate ? { opacity: 0, y: 10 } : false}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, delay: shouldAnimate ? 0.4 + i * 0.1 : 0 }}
                      >
                          {item.isMega ? (
                              <a className={`nav-link ${showMegaMenu ? "active" : ""}`} href="#">
                                {item.label}
                                <i className="bi bi-chevron-down ms-1"></i>
                              </a>
                          ) : (
                              <a className="nav-link" onClick={() => navigate(item.path)}>
                                {item.label}
                              </a>
                          )}
                      </motion.li>
                  ))}
                </motion.ul>
            )}

            {/* Right Actions - Desktop */}
            {!isFullscreen && (
                <motion.div 
                    className="navbar-actions d-none d-lg-flex"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.5, delay: 0.5 }}
                >
                  <button className="btn-login" onClick={handleLogin}>
                    Log In
                  </button>
                  <button
                    className="btn-primary-nav"
                    onClick={() => navigate("/pricing")}
                  >
                    Get Started
                    <i className="bi bi-arrow-right ms-2"></i>
                  </button>
                </motion.div>
            )}

            {/* Mobile Toggle */}
            {!isFullscreen && (
                <motion.button
                  className={`mobile-toggle d-lg-none ${mobileMenuOpen ? "active" : ""}`}
                  onClick={toggleMobileMenu}
                  aria-label="Toggle menu"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.5 }}
                >
                  <span></span>
                  <span></span>
                  <span></span>
                </motion.button>
            )}
          </motion.div>
        </div>
      </motion.nav>

      {/* Mobile Menu Drawer */}
      <div className={`prmoto-mobile-menu-drawer ${mobileMenuOpen ? "open" : ""}`}>
        <div className="prmoto-mobile-menu-overlay" onClick={closeMobileMenu}></div>
        <div className="prmoto-mobile-menu-content">

          {/* Mobile Menu Header */}
          <div className="prmoto-mobile-menu-header">
            <img
              src={BrandLogo}
              alt="GrovIT"
              className="prmoto-mobile-menu-logo"
            />
            <button className="prmoto-mobile-close-btn" onClick={closeMobileMenu}>
              <i className="bi bi-x-lg"></i>
            </button>
          </div>

          {/* Mobile Navigation Links */}
          <ul className="prmoto-mobile-nav-list">
            <li>
              <a onClick={() => { closeMobileMenu(); navigate("/why-grovit"); }}>
                <span>Why GrovIT?</span>
                <i className="bi bi-chevron-right"></i>
              </a>
            </li>
            <li>
              <a onClick={() => { closeMobileMenu(); navigate("/solutions"); }}>
                <span>Solutions</span>
                <i className="bi bi-chevron-right"></i>
              </a>
            </li>
            <li>
              <a onClick={() => { closeMobileMenu(); navigate("/pricing"); }}>
                <span>Pricing</span>
                <i className="bi bi-chevron-right"></i>
              </a>
            </li>
            <li className="hidden">
              <a onClick={() => { closeMobileMenu(); navigate("/partners"); }}>
                <span>Partners</span>
                <i className="bi bi-chevron-right"></i>
              </a>
            </li>
          </ul>

          {/* Mobile Actions */}
          <div className="prmoto-mobile-menu-actions">
            <button
              className="prmoto-mobile-btn-login"
              onClick={() => { handleLogin(); closeMobileMenu(); }}
            >
              Log In
            </button>
            <button
              className="prmoto-mobile-btn-primary"
              onClick={() => { navigate("/pricing"); closeMobileMenu(); }}
            >
              Get Started
              <i className="bi bi-arrow-right ms-2"></i>
            </button>
          </div>

          {/* Mobile Language Selector */}
          <div className="prmoto-mobile-language-selector">
            <i className="bi bi-globe"></i>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
            >
              {languages.map((language) => (
                <option key={language.code} value={language.name}>
                  {language.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Desktop Mega Menu */}
      <AnimatePresence>
        {showMegaMenu && (
          <motion.div
            className="mega-menu-modern d-none d-lg-block"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="mega-menu-backdrop"></div>
            <motion.div 
              className="mega-menu-content"
              onMouseEnter={handleMegaMenuEnter}
              onMouseLeave={handleMegaMenuLeave}
              initial={{ y: -15, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -10, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="container-fluid px-4 px-lg-5">
              <div className="row g-4">

                {/* Left Side - Feature Cards */}
                <div className="col-lg-5 p-2">
                  <div className="mega-hero-section">
                    <span className="mega-label">THE PLATFORM</span>
                    <h3 className="mega-hero-title">
                      Everything You Need to Grow Your Business
                    </h3>
                    <p className="mega-hero-desc">
                      All your channels and operations unified in one powerful platform
                    </p>

                    <div className="mega-features-grid">
                      <div className="mega-feature-card">
                        <div className="feature-icon-wrapper">
                          <i className="bi bi-whatsapp"></i>
                        </div>
                        <div>
                          <h6>WhatsApp Automation</h6>
                          <p>Smart conversations & analytics</p>
                        </div>
                      </div>

                      <div className="mega-feature-card">
                        <div className="feature-icon-wrapper">
                          <i className="bi bi-lightning-fill"></i>
                        </div>
                        <div>
                          <h6>Campaign Automation</h6>
                          <p>Multi-channel campaign management</p>
                        </div>
                      </div>

                      <div className="mega-feature-card">
                        <div className="feature-icon-wrapper">
                          <i className="bi bi-calendar-check-fill"></i>
                        </div>
                        <div>
                          <h6>Booking Management</h6>
                          <p>Appointments & scheduling</p>
                        </div>
                      </div>

                      <div className="mega-feature-card">
                        <div className="feature-icon-wrapper">
                          <i className="bi bi-star-fill"></i>
                        </div>
                        <div>
                          <h6>Review Management</h6>
                          <p>Monitor & grow your reputation</p>
                        </div>
                      </div>
                    </div>

                    <a href="/login" className="mega-cta-link">
                      Explore the platform
                      <i className="bi bi-arrow-right ms-2"></i>
                    </a>
                  </div>
                </div>

                {/* Right Side - Quick Links */}
                <div className="col-lg-7 p-2">
                  <div className="mega-quick-links">

                    {/* Marketing Tools */}
                    <div className="quick-link-group">
                      <h6 className="quick-link-title">
                        <i className="bi bi-graph-up-arrow me-2"></i>
                        Marketing Tools
                      </h6>
                      <div className="quick-links-list">
                        <a href="#" className="quick-link-item">
                          <span>Journey Orchestration</span>
                        </a>
                        <a href="#" className="quick-link-item">
                          <span>WhatsApp Campaigns</span>
                        </a>
                        <a href="#" className="quick-link-item">
                          <span>Booking & Reviews</span>
                        </a>
                      </div>
                    </div>

                    {/* Analytics */}
                    <div className="quick-link-group">
                      <h6 className="quick-link-title">
                        <i className="bi bi-bar-chart-line me-2"></i>
                        Analytics & Insights
                      </h6>
                      <div className="quick-links-list">
                        <a href="#" className="quick-link-item">
                          <span>Real-time Reporting</span>
                        </a>
                        <a href="#" className="quick-link-item">
                          <span>Customer Insights</span>
                        </a>
                        <a href="#" className="quick-link-item">
                          <span>Performance Metrics</span>
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Bottom CTA */}
                  <div className="mega-bottom-cta m-3">
                    <div className="cta-content-flex">
                      <div className="cta-icon-large">
                        <i className="bi bi-rocket-takeoff-fill"></i>
                      </div>
                      <div className="cta-text">
                        <h6>Ready to get started?</h6>
                        <p>See how GrovIT can transform your business</p>
                      </div>
                      <button
                        className="btn-cta-modern"
                        onClick={() => navigate("/contact")}
                      >
                        Book a Demo
                        <i className="bi bi-arrow-right ms-2"></i>
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;