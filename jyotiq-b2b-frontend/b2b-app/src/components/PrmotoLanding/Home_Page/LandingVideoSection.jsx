import React, { useRef, useEffect, useState } from "react";
import { useInView, motion, AnimatePresence } from "framer-motion";
import { FaArrowRight, FaCheckCircle, FaStar, FaRocket } from "react-icons/fa";
import "./LandingVideoSection.css";
import "./HeroSection3.css"; // Reuse the CTA styles

const LandingVideoSection = ({ onEnded, forcePlay, loop = true, showCTA = false, isMobile = false }) => {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const hiddenTimeRef = useRef(0);
  const [isReadyToLoad, setIsReadyToLoad] = useState(false);
  
  const isInView = useInView(containerRef, { amount: 0.1 });

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsReadyToLoad(true);
    }, 3500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (forcePlay) {
      setIsReadyToLoad(true);
    }
  }, [forcePlay]);

  useEffect(() => {
    if (videoRef.current) {
      if (forcePlay || isInView) {
        if (!videoRef.current.ended || loop) {
          videoRef.current.play().catch(e => {
            console.log("Video auto-play blocked or failed:", e);
          });
        }
      } else {
        videoRef.current.pause();
      }
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenTimeRef.current = Date.now();
      } else if (document.visibilityState === "visible") {
        if (hiddenTimeRef.current > 0 && videoRef.current) {
          const timeAway = (Date.now() - hiddenTimeRef.current) / 1000;
          if (videoRef.current.duration) {
            videoRef.current.currentTime = Math.min(videoRef.current.duration, videoRef.current.currentTime + timeAway);
          }
          hiddenTimeRef.current = 0;
        }
        if (forcePlay || isInView) {
          videoRef.current.play().catch(e => console.log("Auto-resume failed:", e));
        }
      }
    };
    
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isInView, forcePlay, isReadyToLoad, loop]);

  const trustItems = ["Rated 4.9/5", "Automation", "GDPR Compliant"];

  return (
    <section className="lvs-section" ref={containerRef} style={{ position: "relative", paddingBottom: isMobile ? "1rem" : "4rem" }}>
      <div className="lvs-container" style={{ position: "relative", width: "100%", height: "100%", display: "flex", alignItems: "flex-start" }}>
        <motion.div 
          layout
          className="lvs-split-wrapper" 
          style={{ 
             display: 'flex', 
             flexDirection: isMobile ? 'column-reverse' : 'row',
             width: '100%', 
             alignItems: 'center',
             justifyContent: 'center',
             gap: showCTA ? (isMobile ? '2rem' : '5rem') : '0'
          }}
        >
          {/* The New Hero CTA Split (Left Side) */}
          <AnimatePresence>
            {showCTA && (
              <motion.div
                layout
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="lvs-cta-split-left"
                style={{ flex: isMobile ? '1 1 100%' : '0 0 40%', overflow: 'hidden', display: 'flex', alignItems: 'center' }}
              >
                <div className="lvs-cta-content HeroSection3-left" style={{ width: '100%', textAlign: 'left', paddingRight: isMobile ? '0' : '1rem' }}>
                  <motion.div className="HeroSection3-badge" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <span className="HeroSection3-badge-pulse" />
                    <FaRocket className="HeroSection3-badge-icon" />
                    <span className="HeroSection3-badge-text" style={{ color: '#0f172a' }}>
                      AI-Powered Marketing Platform
                    </span>
                  </motion.div>

                  <h1 className="HeroSection3-headline" style={{ fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', fontWeight: 800, color: '#0f172a' }}>
                    Turn Every Conversation
                    <br />
                    <span className="HeroSection3-headline-gradient">
                      Into Revenue
                    </span>
                  </h1>

                  <p className="HeroSection3-subheadline" style={{ color: '#475569', fontSize: '1rem' }}>
                    From WhatsApp campaigns to booking management — everything you need to engage customers and grow your business, unified in one place.
                  </p>

                  <div className="HeroSection3-email-form">
                    <div className="HeroSection3-email-input-wrapper" style={{ flexWrap: 'nowrap' }}>
                      <input
                        type="email"
                        placeholder="Enter your email address"
                        className="HeroSection3-email-input"
                        style={{ background: '#fff', color: '#0f172a', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}
                      />
                      <button className="HeroSection3-email-btn" style={{ boxShadow: '0 4px 14px 0 rgba(0, 118, 192, 0.39)' }}>
                        Boost My Brand
                        <FaArrowRight className="HeroSection3-email-btn-arrow" />
                      </button>
                    </div>
                  </div>

                  <div className="HeroSection3-trust" style={{ color: '#64748b', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                    {trustItems.map((item, i) => (
                      <div key={i} className="HeroSection3-trust-item" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
                        <FaCheckCircle className="HeroSection3-trust-check" style={{ color: '#10b981' }} />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>

                  {/* Social Proof - Avatars + Stars */}
                  <div className="HeroSection3-social-proof" style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0' }}>
                    <div className="HeroSection3-avatars" style={{ display: 'flex' }}>
                      {[12, 32, 45, 5].map((id) => (
                        <div key={id} className="HeroSection3-avatar">
                          <img src={`https://i.pravatar.cc/150?img=${id}`} alt="User" loading="lazy" />
                        </div>
                      ))}
                      <div className="HeroSection3-avatar-more">+</div>
                    </div>
                    <div className="HeroSection3-social-proof-text">
                      <div className="HeroSection3-social-proof-stars">
                        {[...Array(5)].map((_, i) => (
                          <FaStar key={i} />
                        ))}
                      </div>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>
                        Trusted by growing businesses to drive marketing-led growth
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            layout
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            style={{ 
              flex: showCTA ? (isMobile ? '1 1 100%' : '0 0 60%') : '1 1 100%',
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center'
            }}
          >
            {isReadyToLoad && (
              <video
                ref={videoRef}
                src="/landing-video.mp4"
                muted
                loop={loop}
                playsInline
                preload="auto"
                className="lvs-video"
                onEnded={() => {
                   if (!showCTA && onEnded) onEnded();
                }}
                onTimeUpdate={(e) => {
                   if (e.target.currentTime >= 12 && !showCTA && onEnded) {
                       onEnded(); 
                   }
                }}
                style={{
                  width: '100%',
                  height: 'auto',
                  borderRadius: '16px',
                  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                  objectFit: 'cover'
                }}
              />
            )}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

export default LandingVideoSection;
