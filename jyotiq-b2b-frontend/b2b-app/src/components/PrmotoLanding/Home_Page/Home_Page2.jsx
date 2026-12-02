import React, { useState, useEffect, useRef, Suspense, lazy } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import "./Home_Page2.css";
import Navbar from "./Navbar";

// Lazy-loaded components for faster initial page load
const TrustBar = lazy(() => import("./TrustBar"));
const WhatYouCanDoSection = lazy(() => import("./WhatYouCanDoSection"));
const WhatsAppIntegration = lazy(() => import("./WhatsAppIntegration"));

const WhoYouAreSection = lazy(() => import("./WhoYouAreSection"));
const FaqSection = lazy(() => import("./FaqSection"));
const FinalCTA = lazy(() => import("./FinalCTA"));
const Footer = lazy(() => import("./Footer"));
const MultiChannelScroll = lazy(() => import("./MultiChannelScroll"));
const DomainSolutionFunnel = lazy(() => import("./DomainSolutionFunnel"));
const AICallingSimpleSection = lazy(() => import("./AICallingSimpleSection"));

import AudienceReveal from "./AudienceReveal";
import LandingVideoSection from "./LandingVideoSection";
import FloatingButtons from "./FloatingButtons";
import DotNavigation from "./DotNavigation";

const stripWords = [
  "Campaigns",
  "Dashboard",
  "Automation",
  "Chats",
  "Ads",
  "All at one place"
];

// Helper to prevent downloading JS chunks and heavy images until they scroll near the viewport
const LazySection = ({ id, children, height = "50vh" }) => {
  const [inView, setInView] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "1500px" } // Load it 1500px before it scrolls into view
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div id={id} ref={ref} style={{ minHeight: inView ? "auto" : height, scrollMarginTop: '100px' }}>
      {inView ? (
        <Suspense fallback={<div style={{ minHeight: height }} />}>
          {children}
        </Suspense>
      ) : null}
    </div>
  );
};

const SubNavStrip = () => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % stripWords.length);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{
      width: '100%',
      backgroundColor: '#0f172a',
      color: '#ffffff',
      textAlign: 'center',
      padding: '0.4rem 0',
      fontSize: '0.85rem',
      fontWeight: '600',
      letterSpacing: '0.05em',
      textTransform: 'uppercase',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '36px',
      overflow: 'hidden'
    }}>
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
        >
          {stripWords[index]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

const HomePage2 = () => {
  const navigate = useNavigate();
  const login = () => navigate("/login");
  const [hideNav, setHideNav] = useState(false);
  const [introState, setIntroState] = useState("REVEAL"); // REVEAL, TRANSITION, VIDEO, COLLAPSE, DONE
  
  // If the app just loaded, delay 2.8s. If they navigated here from another page, start immediately.
  const [initialDelay] = useState(() => performance.now() < 3000 ? 2800 : 0);

  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 1024 : false
  );

  useEffect(() => {
    setIsMobile(window.innerWidth <= 1024); // Force evaluation on mount
    const handleResize = () => setIsMobile(window.innerWidth <= 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handleHide = (e) => setHideNav(e.detail);
    window.addEventListener('hideNavbar', handleHide);
    return () => window.removeEventListener('hideNavbar', handleHide);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      // Temporarily disabled scroll snapping globally
      document.documentElement.style.scrollSnapType = 'none';
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    // Initialize on load
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.documentElement.style.scrollSnapType = '';
    };
  }, []);

  const handleRevealComplete = () => {
    setIntroState("TRANSITION");
    setTimeout(() => {
      setIntroState("VIDEO");
    }, 800);
  };

  const handleVideoEnded = () => {
    setIntroState("DONE");
  };

  return (
    <div className="seox-page" style={{ scrollSnapAlign: 'start' }}>
      <div style={{ 
        position: 'sticky', 
        top: hideNav ? '-100px' : 0, 
        transition: 'top 0.4s ease-in-out',
        zIndex: 1000, 
        display: 'flex', 
        flexDirection: 'column' 
      }}>
        <Navbar login={login} />
        <AnimatePresence>
          {introState === "DONE" && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              style={{ overflow: 'hidden' }}
            >
              <SubNavStrip />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

        {/* The New Top-Level Container for Hero and Reveal */}
        <motion.div
          id="hero-section"
          className="hero-reveal-container"
          style={{ 
            minHeight: introState === "REVEAL" ? (isMobile ? 'auto' : '100vh') : "auto",
            position: 'relative', 
            width: '100%', 
            overflow: 'hidden', 
            background: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)',
            display: 'grid',
            paddingBottom: isMobile ? '0' : '2rem'
          }}
        >
          {/* Audience Reveal Container */}
          <AnimatePresence>
            {introState === "REVEAL" && (
              <motion.div
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0 }}
                style={{ 
                  gridArea: '1 / 1', 
                  width: '100%', 
                  height: isMobile ? 'calc(56.25vw + 30px)' : '100%', 
                  zIndex: 10,
                  position: isMobile ? 'absolute' : 'relative',
                  top: 0,
                  left: 0,
                  paddingTop: isMobile ? '30px' : '0'
                }}
              >
                <AudienceReveal onComplete={handleRevealComplete} initialDelay={initialDelay} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Video Container (The New Hero) */}
          <motion.div
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            style={{ gridArea: '1 / 1', width: '100%', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', zIndex: 1, paddingTop: '30px' }}
          >
            <LandingVideoSection 
              forcePlay={introState === "VIDEO" || introState === "DONE"} 
              loop={false} 
              onEnded={handleVideoEnded} 
              showCTA={introState === "DONE" || isMobile}
              isMobile={isMobile}
            />
          </motion.div>
        </motion.div>
      
      <div id="funnel-snap-container" style={{ 
        scrollSnapAlign: 'start', 
        scrollMarginTop: '100px',
        minHeight: isMobile ? 'auto' : 'calc(100vh - 100px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        paddingTop: isMobile ? '0' : '0'
      }}>
        <LazySection height="auto">
          <DomainSolutionFunnel />
        </LazySection>
      </div>

      <div id="ai-calling-section" style={{ scrollSnapAlign: 'start', scrollMarginTop: '100px' }}>
        <Suspense fallback={<div style={{ height: '20vh' }} />}>
          <AICallingSimpleSection />
        </Suspense>
      </div>
      
      <div style={{ scrollSnapAlign: 'start' }}>
        <Suspense fallback={<div style={{ height: '20vh' }} />}>
          <TrustBar />
        </Suspense>
      </div>
      <LazySection id="multichannel-section" height={isMobile ? "750vh" : "1250vh"}>
        <div>
          <MultiChannelScroll />
        </div>
      </LazySection>
      <LazySection id="chat-trigger-section" height="80vh">
        <div style={{ scrollSnapAlign: 'start', scrollMarginTop: '100px' }}>
          <WhatYouCanDoSection />
        </div>
      </LazySection>


        <LazySection id="whatsapp-snap-section">
          <div style={{ scrollSnapAlign: 'start', scrollMarginTop: '100px' }}>
            <WhatsAppIntegration />
          </div>
        </LazySection>

        <LazySection id="who-you-are-section">
          <div>
            <WhoYouAreSection />
          </div>
        </LazySection>
        <LazySection id="faq-section">
          <div>
            <FaqSection />
          </div>
        </LazySection>
        <LazySection>
          <FinalCTA />
        </LazySection>
        <LazySection>
          <Footer />
        </LazySection>
        
        <DotNavigation />
        <FloatingButtons show={introState !== "REVEAL" && introState !== "TRANSITION"} />
    </div>
  );
};

export default HomePage2;
