import React, { useEffect, useRef } from 'react';
import { motion, useAnimation, useInView } from 'framer-motion';
import { 
  FaWhatsapp, 
  FaInstagram, 
  FaFacebook, 
  FaSms, 
  FaEnvelope, 
  FaHeadset, 
  FaCalendarCheck, 
  FaAddressCard, 
  FaChartLine, 
  FaRobot 
} from 'react-icons/fa';
import './DomainSolutionFunnel.css';

const DomainSolutionFunnel = () => {
  const containerRef = useRef(null);
  const isInView = useInView(containerRef, { once: true, amount: 0.5 });
  
  const topBraceControls = useAnimation();
  const bottomBraceControls = useAnimation();

  useEffect(() => {
    if (isInView) {
      const runAnimations = async () => {
        // Reset
        await Promise.all([
          topBraceControls.set({ pathLength: 0, opacity: 0 }),
          bottomBraceControls.set({ pathLength: 0, opacity: 0 })
        ]);

        // Draw top brace
        await topBraceControls.start({ 
          pathLength: 1, 
          opacity: 1,
          transition: { duration: 0.7, ease: "easeInOut" }
        });

        // Small pause
        await new Promise(r => setTimeout(r, 100));

        // Draw bottom brace
        await bottomBraceControls.start({ 
          pathLength: 1, 
          opacity: 1,
          transition: { duration: 0.7, ease: "easeInOut" }
        });
      };
      
      runAnimations();
    }
  }, [isInView, topBraceControls, bottomBraceControls]);

  const topDomains = [
    "Spiritual Brands", "Astrologers", "Spiritual Leaders", "Wellness Brands", 
    "Life Coaches", "Consultants", "Healing Practitioners", "Yoga & Meditation", 
    "Creators", "Influencers", "Spiritual Communities", "D2C Brands", 
    "Educators", "Trainers", "Coaching Businesses"
  ];

  const bottomSolutions = [
    { icon: <FaWhatsapp />, text: "WhatsApp" },
    { icon: <FaInstagram />, text: "Instagram" },
    { icon: <FaFacebook />, text: "Meta" },
    { icon: <FaSms />, text: "SMS" },
    { icon: <FaEnvelope />, text: "Mail" },
    { icon: <FaHeadset />, text: "AI Calling" },
    { icon: <FaCalendarCheck />, text: "Bookings" },
    { icon: <FaAddressCard />, text: "CRM" },
    { icon: <FaChartLine />, text: "Analytics" },
    { icon: <FaRobot />, text: "Automation" }
  ];

  return (
    <section className="dsf-section" ref={containerRef}>
      
      {/* TOP MARQUEE (Left to Right) */}
      <div className="dsf-marquee-container dsf-marquee-top">
        <div className="dsf-marquee-track dsf-track-left-to-right">
          {/* Double the array for seamless infinite scroll */}
          {[...topDomains, ...topDomains, ...topDomains].map((domain, i) => (
            <div className="dsf-domain-item" key={i}>{domain}</div>
          ))}
        </div>
      </div>

      {/* TOP FUNNEL BRACE */}
      <div className="dsf-brace-container">
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="dsf-brace-svg">
          <motion.path
            d="M 50,10 C 50,50 70,50 100,50 L 450,50 C 490,50 495,60 500,90 C 505,60 510,50 550,50 L 900,50 C 930,50 950,50 950,10"
            fill="none"
            stroke="#6366f1"
            strokeWidth="4"
            strokeLinecap="round"
            className="dsf-brace-path"
            animate={topBraceControls}
            initial={{ pathLength: 0, opacity: 0 }}
          />
        </svg>
      </div>

      {/* CENTER COPY */}
      <div className="dsf-center-text">
        <h2>You choose the domain,<br/><span className="dsf-highlight">GrovIT helps to grow.</span></h2>
      </div>

      {/* BOTTOM FUNNEL BRACE */}
      <div className="dsf-brace-container">
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="dsf-brace-svg">
          <motion.path
            d="M 50,90 C 50,50 70,50 100,50 L 450,50 C 490,50 495,40 500,10 C 505,40 510,50 550,50 L 900,50 C 930,50 950,50 950,90"
            fill="none"
            stroke="#25d366"
            strokeWidth="4"
            strokeLinecap="round"
            className="dsf-brace-path"
            animate={bottomBraceControls}
            initial={{ pathLength: 0, opacity: 0 }}
          />
        </svg>
      </div>

      {/* BOTTOM MARQUEE (Right to Left) */}
      <div className="dsf-marquee-container dsf-marquee-bottom">
        <div className="dsf-marquee-track dsf-track-right-to-left">
          {/* Double the array for seamless infinite scroll */}
          {[...bottomSolutions, ...bottomSolutions, ...bottomSolutions].map((sol, i) => (
            <div className="dsf-solution-item" key={i}>
              <div className="dsf-sol-icon">{sol.icon}</div>
              <div className="dsf-sol-text">{sol.text}</div>
            </div>
          ))}
        </div>
      </div>

    </section>
  );
};

export default DomainSolutionFunnel;
