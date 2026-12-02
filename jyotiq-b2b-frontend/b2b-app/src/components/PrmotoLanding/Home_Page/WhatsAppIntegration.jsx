import React from "react";
import { motion } from "framer-motion";
import { FaFacebookMessenger, FaInstagram, FaFacebook, FaPhone, FaEnvelope } from "react-icons/fa";
import { SiGoogleads, SiWhatsapp } from "react-icons/si";
import { RiMessage3Line } from "react-icons/ri";
import { BsMeta } from "react-icons/bs";
import "./WhatsAppIntegration.css";

const WhatsAppIntegration = () => {
  const icons = [
    { name: "Email Campaigns", icon: <FaEnvelope />, color: "#EA4335", distance: 1 },
    { name: "Meta Ads", icon: <BsMeta />, color: "#0668E1", distance: 1 },
    { name: "Facebook Ads", icon: <FaFacebook />, color: "#1877F2", distance: 1 },
    { name: "Insta Ads", icon: <FaInstagram />, color: "#E4405F", distance: 1 },
    { name: "WhatsApp Automation", icon: <SiWhatsapp />, color: "#25D366", distance: 1 },
    { name: "SMS Integration", icon: <RiMessage3Line />, color: "#6366f1", distance: 1 },
    { name: "AI Calling", icon: <FaPhone />, color: "#10B981", distance: 1 },
  ];

  const [orbitRadius, setOrbitRadius] = React.useState(150);
  const [activeIndex, setActiveIndex] = React.useState(null);

  React.useEffect(() => {
    let isMounted = true;
    
    const runSequence = async () => {
      while (isMounted) {
        // Pulse Center
        setActiveIndex(-1);
        await new Promise(r => setTimeout(r, 1200));
        
        // Pulse each icon in sequence
        for (let i = 0; i < icons.length; i++) {
          if (!isMounted) return;
          setActiveIndex(i);
          await new Promise(r => setTimeout(r, 900));
        }
        
        // Idle
        setActiveIndex(null);
        await new Promise(r => setTimeout(r, 1000));
      }
    };
    
    // Slight delay to wait for initial mount animation
    setTimeout(() => { if (isMounted) runSequence(); }, 1500);

    return () => { isMounted = false; };
  }, [icons.length]);

  React.useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 480) {
        setOrbitRadius(100);
      } else if (window.innerWidth <= 768) {
        setOrbitRadius(115);
      } else if (window.innerWidth <= 1024) {
        setOrbitRadius(120);
      } else {
        setOrbitRadius(115); // desktop
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const calculatePosition = (angle, radius) => {
    const radian = (angle * Math.PI) / 180;
    const x = Math.cos(radian) * radius;
    const y = Math.sin(radian) * radius;
    return { x, y };
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.5,
        ease: "easeOut",
      },
    },
  };

  return (
    <section className="whatsapp-integration">
      <div className="whatsapp-container">
        <motion.div
          className="whatsapp-content"
          initial={{ opacity: 0, x: -50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="whatsapp-title">
            AI-Powered B2B Growth.<br />
            <span className="gradient-text">Conversations that scale.</span>
          </h2>
          <p className="whatsapp-description">
            Connect across all channels from one powerful platform. Centralize communication and never miss an opportunity.
          </p>
          <div className="whatsapp-features">
            <div className="feature-item">
              <span className="feature-icon">✓</span>
              <span>Unified inbox for all channels</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">✓</span>
              <span>Intelligent conversation automation</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">✓</span>
              <span>Seamless CRM synchronization</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">✓</span>
              <span>Real-time audience insights</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">✓</span>
              <span>Automated appointment scheduling</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="whatsapp-visual"
          initial={{ opacity: 0, x: 50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="circular-graphic">
            <motion.div
              className="center-group"
              style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 10 }}
              animate={{ scale: activeIndex === -1 ? 1.2 : 1 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            >
              <div className="center-icon" style={{ position: 'relative', zIndex: 2 }}>
                <div style={{
                  color: "#ffffff",
                  fontWeight: 900,
                  fontSize: "1.4rem",
                  letterSpacing: "-0.02em",
                  textShadow: "0 2px 4px rgba(0,0,0,0.2)"
                }}>
                  GrovIT
                </div>
              </div>
              <div className="center-label" style={{
                position: 'absolute',
                top: '100%',
                marginTop: '15px',
                background: '#ffffff',
                padding: '6px 14px',
                borderRadius: '20px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                fontSize: '0.85rem',
                fontWeight: 800,
                color: '#6366f1',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                whiteSpace: 'nowrap',
                zIndex: 3,
                opacity: activeIndex === -1 ? 1 : 0,
                transition: 'opacity 0.4s ease',
                pointerEvents: 'none'
              }}>
                All at one place
              </div>
            </motion.div>

            <motion.div
              className="orbit-ring"
              style={{ width: orbitRadius * 2, height: orbitRadius * 2 }}
              initial={{ scale: 0.8, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.2 }}
            />

            <motion.div
              className="icons-container"
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >
              {icons.map((item, index) => {
                const angle = (360 / icons.length) * index;
                const radius = orbitRadius * item.distance;
                const position = calculatePosition(angle, radius);
                return (
                  <div
                    key={item.name}
                    className="orbit-icon"
                    style={{
                      left: `calc(50% + ${position.x}px)`,
                      top: `calc(50% + ${position.y}px)`,
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    <motion.div
                      animate={{ scale: activeIndex === index ? 1.35 : 1 }}
                      transition={{ duration: 0.4, ease: "easeOut" }}
                      style={{ width: '100%', height: '100%' }}
                    >
                      <div className="icon-wrapper">
                        <div className="icon-emoji" style={{ 
                          color: item.color,
                          boxShadow: activeIndex === index ? `0 10px 30px ${item.color}50` : '0 6px 20px rgba(0, 0, 0, 0.15)',
                          border: activeIndex === index ? `2px solid ${item.color}80` : '2px solid rgba(99, 102, 241, 0.25)'
                        }}>
                          {item.icon}
                        </div>
                        <div className="icon-label" style={{
                          opacity: activeIndex === index ? 1 : 0,
                          color: activeIndex === index ? item.color : '#475569',
                          fontWeight: activeIndex === index ? 800 : 600,
                          transform: activeIndex === index ? 'translateY(0)' : 'translateY(-5px)',
                          transition: 'all 0.4s ease',
                          pointerEvents: 'none'
                        }}>
                          {item.name}
                        </div>
                      </div>
                    </motion.div>
                  </div>
                );
              })}
            </motion.div>

            <motion.div
              className="connection-lines"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1, delay: 0.5 }}
            >
              {icons.map((item, index) => {
                const angle = (360 / icons.length) * index;
                const radius = orbitRadius * item.distance;
                return (
                  <motion.div
                    key={`line-${index}`}
                    className="connection-line"
                    style={{
                      left: '50%',
                      top: '50%',
                      width: `${radius}px`,
                      transform: `rotate(${angle}deg)`,
                    }}
                    animate={{
                      opacity: activeIndex === index ? 1 : 0.3,
                      background: activeIndex === index 
                        ? `linear-gradient(90deg, ${item.color}80, ${item.color}20)` 
                        : `linear-gradient(90deg, rgba(99, 102, 241, 0.3), rgba(99, 102, 241, 0.1))`
                    }}
                    transition={{ duration: 0.4 }}
                  />
                );
              })}
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default WhatsAppIntegration;
