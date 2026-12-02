import React, { useRef } from "react";
import { motion, useScroll, useTransform, useSpring, useMotionValueEvent } from "framer-motion";
import { FaVideo, FaPhone, FaEllipsisV, FaChevronLeft, FaArchive, FaTrash, FaEnvelopeOpen, FaChevronDown, FaInstagram, FaYoutube, FaFacebook, FaMicrophoneSlash, FaVolumeUp, FaTh } from "react-icons/fa";
import { BiCheckDouble } from "react-icons/bi";
import { MdCallEnd } from "react-icons/md";
import { SiWhatsapp, SiGooglemessages, SiInstagram, SiGmail } from "react-icons/si";
import campaignImg from "../../../assets/placeholder_campaign.jpg";
import mahaImg from "../../../assets/maha_rudrabhishek.png";
import navratriImg from "../../../assets/navratri.png";
import karmeqLogo from "../../../assets/karmeq-logo.png";
import "./MultiChannelScroll.css";

const MultiChannelScroll = () => {
  const containerRef = useRef(null);

  // The master container is 700vh tall (2 phones * 350vh)
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  // Smoother progress for WhatsApp animations
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });



  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (window.innerWidth <= 768) {
      const shouldHide = latest > 0 && latest < 0.98;
      window.dispatchEvent(new CustomEvent('hideNavbar', { detail: shouldHide }));
    } else {
      window.dispatchEvent(new CustomEvent('hideNavbar', { detail: false }));
    }
  });

  // Snappy Background Transitions
  const backgroundColor = useTransform(
    smoothProgress,
    [0, 0.01, 0.03, 0.23, 0.25, 0.51, 0.53, 0.76, 0.78, 1],
    [
      "#bbf7d0", 
      "#bbf7d0", 
      "#25d366",
      "#25d366",
      "#007AFF", 
      "#007AFF", 
      "#121212", 
      "#121212",
      "#ffffff",
      "#ffffff"
    ]
  );

  const igGradientOpacity = useTransform(smoothProgress, [0.51, 0.53, 0.76, 0.78], [0, 1, 1, 0]);

  // Floating Logos logic
  const logo1Opacity = useTransform(smoothProgress, [0, 0.05, 0.20, 0.25], [0.3, 1, 1, 0]);
  const logo1Scale = useTransform(smoothProgress, [0, 0.05, 0.20, 0.25], [0.8, 1, 1, 0.5]);

  const logo2Opacity = useTransform(smoothProgress, [0.23, 0.28, 0.48, 0.53], [0, 1, 1, 0]);
  const logo2Scale = useTransform(smoothProgress, [0.23, 0.28, 0.48, 0.53], [0.5, 1, 1, 0.5]);

  const logo3Opacity = useTransform(smoothProgress, [0.51, 0.56, 0.73, 0.78], [0, 1, 1, 0]);
  const logo3Scale = useTransform(smoothProgress, [0.51, 0.56, 0.73, 0.78], [0.5, 1, 1, 0.5]);

  const logo4Opacity = useTransform(smoothProgress, [0.76, 0.81, 0.95, 1], [0, 1, 1, 0]);
  const logo4Scale = useTransform(smoothProgress, [0.76, 0.81, 0.95, 1], [0.5, 1, 1, 0.5]);

  const FloatingLogo = ({ icon: Icon, opacity, scale, side, color, label, textColor }) => (
    <motion.div
      className="mc-desktop-floating-logo"
      style={{
        position: "absolute",
        top: "50%",
        [side]: "10vw",
        y: "-50%",
        opacity,
        scale,
        zIndex: 5, // Behind the phones in case of overlap on smaller screens
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "1.5rem"
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "clamp(80px, 12vw, 150px)",
          height: "clamp(80px, 12vw, 150px)",
          borderRadius: "50%",
          background: "#ffffff",
          boxShadow: `0 20px 40px rgba(0,0,0,0.15), 0 0 50px ${color}50`,
          color: color,
          fontSize: "clamp(40px, 6vw, 75px)"
        }}
      >
        <Icon />
      </div>
      <div style={{
        color: textColor || "#ffffff",
        fontSize: "clamp(1rem, 1.5vw, 1.5rem)",
        fontWeight: 800,
        textTransform: "uppercase",
        letterSpacing: "0.05em",
        textAlign: "center"
      }}>
        {label}
      </div>
    </motion.div>
  );

  const FloatingText = ({ text, opacity, color }) => (
    <motion.div
      className="mc-desktop-floating-text"
      style={{
        position: "absolute",
        top: "50%",
        right: "8vw",
        y: "-50%",
        opacity,
        zIndex: 5, // Behind the phones in case of overlap on smaller screens
        width: "clamp(200px, 25vw, 400px)",
        color: color,
        fontSize: "clamp(1.8rem, 3.5vw, 3.5rem)",
        fontWeight: 900,
        lineHeight: 1.1,
        letterSpacing: "-0.03em"
      }}
    >
      {text}
    </motion.div>
  );

  // ==========================================
  // PHASE 0: AI CALLING (0.0 to 0.2 of smoothProgress)
  // ==========================================
  const aiPhoneX = useTransform(smoothProgress, [0, 0.18, 0.20, 1], ["0vw", "0vw", "-100vw", "-100vw"]);

  const aiMsg1Opacity = useTransform(smoothProgress, [0, 0.02, 0.04, 0.06], [0, 1, 1, 0]);
  const aiMsg1Y = useTransform(smoothProgress,       [0, 0.02, 0.04, 0.06], [40, 0, 0, -40]);

  const aiMsg2Opacity = useTransform(smoothProgress, [0.04, 0.06, 0.08, 0.10], [0, 1, 1, 0]);
  const aiMsg2Y = useTransform(smoothProgress,       [0.04, 0.06, 0.08, 0.10], [40, 0, 0, -40]);
  
  const aiMsg3Opacity = useTransform(smoothProgress, [0.08, 0.10, 0.12, 0.14], [0, 1, 1, 0]);
  const aiMsg3Y = useTransform(smoothProgress,       [0.08, 0.10, 0.12, 0.14], [40, 0, 0, -40]);

  const aiMsg4Opacity = useTransform(smoothProgress, [0.12, 0.14, 0.16, 0.18], [0, 1, 1, 0]);
  const aiMsg4Y = useTransform(smoothProgress,       [0.12, 0.14, 0.16, 0.18], [40, 0, 0, -40]);

  const aiMsg5Opacity = useTransform(smoothProgress, [0.16, 0.18, 0.20, 0.22], [0, 1, 1, 0]);
  const aiMsg5Y = useTransform(smoothProgress,       [0.16, 0.18, 0.20, 0.22], [40, 0, 0, -40]);

  const aiMsg6Opacity = useTransform(smoothProgress, [0.20, 0.22, 0.24, 0.26], [0, 1, 1, 0]);
  const aiMsg6Y = useTransform(smoothProgress,       [0.20, 0.22, 0.24, 0.26], [40, 0, 0, -40]);

  const aiSuccessOpacity = useTransform(smoothProgress, [0.24, 0.25, 0.26, 1], [0, 1, 1, 1]);

  // ==========================================
  // PHASE 1: WHATSAPP
  // ==========================================
  
  const waPhoneY = useTransform(smoothProgress, [0, 0.01, 1], ["10vh", "0vh", "0vh"]);
  
  const waCampaignOpacity = useTransform(smoothProgress, [0, 1], [1, 1]);
  const waCampaignY = useTransform(smoothProgress, [0, 1], [0, 0]);
  const waCampaignScale = useTransform(smoothProgress, [0, 1], [1, 1]);

  const waUserMsg1Opacity = useTransform(smoothProgress, [0, 0.07, 0.09, 1], [1, 1, 1, 1]);
  const waUserMsg1Y = useTransform(smoothProgress, [0, 0.07, 0.09, 1], [0, 0, 0, 0]);
  const waUserMsg1Scale = useTransform(smoothProgress, [0, 0.07, 0.09, 1], [1, 1, 1, 1]);

  const waOptionsMsgOpacity = useTransform(smoothProgress, [0, 0.11, 0.13, 1], [0, 0, 1, 1]);
  const waOptionsMsgY = useTransform(smoothProgress, [0, 0.11, 0.13, 1], [60, 60, 0, 0]);
  const waOptionsMsgScale = useTransform(smoothProgress, [0, 0.11, 0.13, 1], [0.85, 0.85, 1, 1]);

  const waUserMsg2Opacity = useTransform(smoothProgress, [0, 0.15, 0.17, 1], [0, 0, 1, 1]);
  const waUserMsg2Y = useTransform(smoothProgress, [0, 0.15, 0.17, 1], [60, 60, 0, 0]);
  const waUserMsg2Scale = useTransform(smoothProgress, [0, 0.15, 0.17, 1], [0.85, 0.85, 1, 1]);

  const waUnselectedOpacity = useTransform(smoothProgress, [0, 0.15, 0.17, 1], [1, 1, 0.3, 0.3]);

  const waConfirmMsgOpacity = useTransform(smoothProgress, [0, 0.19, 0.21, 1], [0, 0, 1, 1]);
  const waConfirmMsgY = useTransform(smoothProgress, [0, 0.19, 0.21, 1], [60, 60, 0, 0]);
  const waConfirmMsgScale = useTransform(smoothProgress, [0, 0.14, 0.16, 1], [0.85, 0.85, 1, 1]);

  const waChatScrollY = useTransform(
    smoothProgress,
    [0, 0.06, 0.08, 0.14, 0.16, 1],
    [0, 0, -80, -80, -340, -340]
  );

  // ==========================================
  // PHASE 2: SMS
  // ==========================================
  // SMS phone slides IN from left slowly
  const smsPhoneX = useTransform(smoothProgress, [0, 0.23, 0.28, 1], ["-100vw", "-100vw", "0vw", "0vw"]);
  
  const smsMsg1Opacity = useTransform(smoothProgress, [0, 1], [1, 1]);
  const smsMsg1Y = useTransform(smoothProgress, [0, 1], [0, 0]);
  const smsMsg1Scale = useTransform(smoothProgress, [0, 1], [1, 1]);
  
  const smsMsg2Opacity = useTransform(smoothProgress, [0, 0.33, 0.35, 1], [0, 0, 1, 1]);
  const smsMsg2Y = useTransform(smoothProgress, [0, 0.33, 0.35, 1], [60, 60, 0, 0]);
  const smsMsg2Scale = useTransform(smoothProgress, [0, 0.33, 0.35, 1], [0.85, 0.85, 1, 1]);
  
  const smsMsg3Opacity = useTransform(smoothProgress, [0, 0.36, 0.38, 1], [0, 0, 1, 1]);
  const smsMsg3Y = useTransform(smoothProgress, [0, 0.36, 0.38, 1], [60, 60, 0, 0]);
  const smsMsg3Scale = useTransform(smoothProgress, [0, 0.36, 0.38, 1], [0.85, 0.85, 1, 1]);

  const smsMsg4Opacity = useTransform(smoothProgress, [0, 0.39, 0.41, 1], [0, 0, 1, 1]);
  const smsMsg4Y = useTransform(smoothProgress, [0, 0.39, 0.41, 1], [60, 60, 0, 0]);
  const smsMsg4Scale = useTransform(smoothProgress, [0, 0.39, 0.41, 1], [0.85, 0.85, 1, 1]);

  const smsMsg5Opacity = useTransform(smoothProgress, [0, 0.42, 0.44, 1], [0, 0, 1, 1]);
  const smsMsg5Y = useTransform(smoothProgress, [0, 0.42, 0.44, 1], [60, 60, 0, 0]);
  const smsMsg5Scale = useTransform(smoothProgress, [0, 0.42, 0.44, 1], [0.85, 0.85, 1, 1]);

  const [isMobile, setIsMobile] = React.useState(
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );

  React.useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const smsChatScrollYDesktop = useTransform(
    smoothProgress,
    [0, 0.38, 0.40, 0.41, 0.43, 1],
    [0, 0, -50, -50, -150, -150]
  );

  const smsChatScrollYMobile = useTransform(
    smoothProgress,
    [0, 0.38, 0.40, 0.41, 0.43, 1],
    [0, 0, -20, -20, -60, -60]
  );

  const smsChatScrollY = isMobile ? smsChatScrollYMobile : smsChatScrollYDesktop;

  // ==========================================
  // PHASE 3: INSTAGRAM REELS
  // ==========================================
  
  // IG phone slides IN from right slowly
  const igPhoneX = useTransform(smoothProgress, [0, 0.51, 0.56, 1], ["100vw", "100vw", "0vw", "0vw"]);
  
  // Controls the swipe up from Ad 1 to Ad 2
  const igReelsScrollY = useTransform(smoothProgress, [0, 0.61, 0.69, 1], ["0%", "0%", "-50%", "-50%"]);

  // ==========================================
  // PHASE 4: EMAIL
  // ==========================================
  
  // Email phone slides IN from top to bottom
  const emailPhoneY = useTransform(smoothProgress, [0, 0.76, 0.81, 1], ["-100vh", "-100vh", "0vh", "0vh"]);
  
  // Scrolls the email content to show the full template
  const emailScrollY = useTransform(smoothProgress, [0, 0.82, 0.96, 1], ["0%", "0%", "-65%", "-65%"]);




  return (
    <div ref={containerRef} className="multichannel-scroll-container">
      {/* Master Dynamic Background */}
      <motion.div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor
        }}
      />
      <motion.div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)",
          opacity: igGradientOpacity
        }}
      />

      {/* Shared Sticky Wrapper */}
      <div className="multichannel-sticky-wrapper">
        
        {/* Floating Logos for each Phase (All anchored to Left) */}
        <FloatingLogo icon={SiWhatsapp} opacity={logo1Opacity} scale={logo1Scale} side="left" color="#25d366" label="WhatsApp Bot" textColor="#ffffff" />
        <FloatingLogo icon={SiGooglemessages} opacity={logo2Opacity} scale={logo2Scale} side="left" color="#1a73e8" label="SMS Integration" textColor="#ffffff" />
        <FloatingLogo icon={SiInstagram} opacity={logo3Opacity} scale={logo3Scale} side="left" color="#E1306C" label="Instagram Ads" textColor="#ffffff" />
        <FloatingLogo icon={SiGmail} opacity={logo4Opacity} scale={logo4Scale} side="left" color="#EA4335" label="Email Campaigns" textColor="#333333" />
        
        {/* Storytelling Texts for each Phase (All anchored to Right) */}
        <FloatingText text="Reach them where they chat the most" opacity={logo1Opacity} color="#ffffff" />
        <FloatingText text="Target a wider audience with SMS" opacity={logo2Opacity} color="#ffffff" />
        <FloatingText text="Reach new audiences while they scroll" opacity={logo3Opacity} color="#ffffff" />
        <FloatingText text="Engage them where their work lies" opacity={logo4Opacity} color="#333333" />
        
        {/* MOBILE CORNER TRIANGLES (Visible only on mobile via CSS) */}
        <div className="mc-mobile-corners">
          {/* Phase 1 */}
          <motion.div className="mc-mobile-corner-bottom-left" style={{ opacity: logo1Opacity, backgroundColor: "#ffffff" }}>
            <SiWhatsapp className="mc-mobile-corner-icon" style={{ color: "#25d366" }} />
          </motion.div>
          <motion.div className="mc-mobile-corner-top-right" style={{ opacity: logo1Opacity, backgroundColor: "#25d366" }}>
            <span className="mc-mobile-corner-text" style={{ color: "#ffffff" }}>Reach them where they chat</span>
          </motion.div>
          
          {/* Phase 2 */}
          <motion.div className="mc-mobile-corner-bottom-left" style={{ opacity: logo2Opacity, backgroundColor: "#ffffff" }}>
            <SiGooglemessages className="mc-mobile-corner-icon" style={{ color: "#1a73e8" }} />
          </motion.div>
          <motion.div className="mc-mobile-corner-top-right" style={{ opacity: logo2Opacity, backgroundColor: "#1a73e8" }}>
            <span className="mc-mobile-corner-text" style={{ color: "#ffffff" }}>Target a wider audience</span>
          </motion.div>
          
          {/* Phase 3 */}
          <motion.div className="mc-mobile-corner-bottom-left" style={{ opacity: logo3Opacity, backgroundColor: "#ffffff" }}>
            <SiInstagram className="mc-mobile-corner-icon" style={{ color: "#E1306C" }} />
          </motion.div>
          <motion.div className="mc-mobile-corner-top-right" style={{ opacity: logo3Opacity, backgroundColor: "#E1306C" }}>
            <span className="mc-mobile-corner-text" style={{ color: "#ffffff" }}>Reach new audiences</span>
          </motion.div>
          
          {/* Phase 4 */}
          <motion.div className="mc-mobile-corner-bottom-left" style={{ opacity: logo4Opacity, backgroundColor: "#ffffff" }}>
            <SiGmail className="mc-mobile-corner-icon" style={{ color: "#EA4335" }} />
          </motion.div>
          <motion.div className="mc-mobile-corner-top-right" style={{ opacity: logo4Opacity, backgroundColor: "#EA4335" }}>
            <span className="mc-mobile-corner-text" style={{ color: "#ffffff" }}>Engage them at work</span>
          </motion.div>
        </div>
        
        
        {/* =========================================
            PHONE 0: AI CALLING
           ========================================= */}
                {/* =========================================
            PHONE 1: WHATSAPP
           ========================================= */}
        <motion.div 
          className="mc-phone-frame wa-theme"
          style={{ y: waPhoneY, x: "0vw", opacity: 1, zIndex: 10, scale: 0.85 }}
        >
          <div className="mc-phone-notch">
            <div className="mc-phone-speaker"></div>
            <div className="mc-phone-camera"></div>
          </div>

          <div className="wa-chat-header">
            <div className="wa-avatar">J</div>
            <div className="wa-header-info">
              <h4 className="wa-header-name">JYOTIQ</h4>
              <p className="wa-header-status">Online</p>
            </div>
            <div className="wa-header-icons">
              <FaVideo /><FaPhone /><FaEllipsisV />
            </div>
          </div>

          <div className="wa-chat-body">
            <motion.div className="wa-scroll-area" style={{ y: waChatScrollY }}>
              <p className="wa-date-badge">Today</p>

              {/* CAMPAIGN MESSAGE (Incoming from JYOTIQ) */}
              <motion.div 
                className="wa-bubble wa-incoming"
                initial={{ opacity: 0, y: 60, scale: 0.85 }}
                style={{ opacity: waCampaignOpacity, y: waCampaignY, scale: waCampaignScale, transformOrigin: "top left" }}
              >
                <img src={campaignImg} alt="Campaign" className="wa-campaign-img" />
                <p className="wa-image-caption">Confused about your marriage? Book a call with our top astrologers today for deep spiritual guidance and clarity.</p>
                <span className="wa-timestamp">10:44 AM</span>
              </motion.div>

              {/* USER MESSAGE 1: "Book a slot" */}
              <motion.div 
                className="wa-bubble wa-outgoing"
                initial={{ opacity: 0, y: 60, scale: 0.85 }}
                style={{ opacity: waUserMsg1Opacity, y: waUserMsg1Y, scale: waUserMsg1Scale, transformOrigin: "top right" }}
              >
                Book a slot
                <div className="wa-message-meta">
                  <span className="wa-timestamp">10:45 AM</span>
                  <BiCheckDouble className="wa-read-receipt" />
                </div>
              </motion.div>

              {/* JYOTIQ OPTIONS */}
              <motion.div 
                className="wa-bubble wa-incoming"
                initial={{ opacity: 0, y: 60, scale: 0.85 }}
                style={{ opacity: waOptionsMsgOpacity, y: waOptionsMsgY, scale: waOptionsMsgScale, transformOrigin: "top left" }}
              >
                <p style={{ margin: "0 0 8px 0" }}>Please choose a convenient time for your consultation:</p>
                <div className="wa-time-options">
                  <motion.div className="wa-time-option" style={{ opacity: waUnselectedOpacity }}>11:00 AM – 12:00 PM</motion.div>
                  <div className="wa-time-option">3:00 PM – 4:00 PM</div>
                  <motion.div className="wa-time-option" style={{ opacity: waUnselectedOpacity }}>7:00 PM – 8:00 PM</motion.div>
                </div>
                <span className="wa-timestamp">10:46 AM</span>
              </motion.div>

              {/* USER MESSAGE 2 (Selection) */}
              <motion.div 
                className="wa-bubble wa-outgoing"
                initial={{ opacity: 0, y: 60, scale: 0.85 }}
                style={{ opacity: waUserMsg2Opacity, y: waUserMsg2Y, scale: waUserMsg2Scale, transformOrigin: "top right" }}
              >
                3:00 PM – 4:00 PM
                <div className="wa-message-meta">
                  <span className="wa-timestamp">10:47 AM</span>
                  <BiCheckDouble className="wa-read-receipt" />
                </div>
              </motion.div>

              {/* FINAL CONFIRMATION */}
              <motion.div 
                className="wa-bubble wa-incoming"
                initial={{ opacity: 0, y: 60, scale: 0.85 }}
                style={{ opacity: waConfirmMsgOpacity, y: waConfirmMsgY, scale: waConfirmMsgScale, transformOrigin: "top left" }}
              >
                Your slot has been successfully booked. We'll see you then! 🎉
                <span className="wa-timestamp">10:48 AM</span>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>


        {/* =========================================
            PHONE 2: SMS
           ========================================= */}
        <motion.div 
          className="mc-phone-frame sms-theme"
          style={{ x: smsPhoneX, opacity: 1, zIndex: 20, scale: 0.85 }}
        >
          <div className="mc-phone-notch">
            <div className="mc-phone-speaker"></div>
            <div className="mc-phone-camera"></div>
          </div>

          <div className="sms-chat-header">
            <FaChevronLeft className="sms-back-icon" />
            <div className="sms-avatar">
              <span className="sms-avatar-text">JY</span>
            </div>
            <div className="sms-header-info">
              <h4 className="sms-header-name">JYOTIQ</h4>
            </div>
          </div>

          <div className="sms-chat-body">
            <motion.div className="sms-scroll-area" style={{ y: smsChatScrollY, display: "flex", flexDirection: "column", gap: "24px", paddingBottom: "60px" }}>
             <p className="sms-date-badge">Today 11:30 AM</p>

              {/* SMS 1 */}
              <motion.div 
                className="sms-bubble sms-incoming"
                initial={{ opacity: 0, y: 60, scale: 0.85 }}
                style={{ opacity: smsMsg1Opacity, y: smsMsg1Y, scale: smsMsg1Scale, transformOrigin: "top left" }}
              >
                Wonder how the stars align for you this month? Learn more about your opportunities by sending a yes
              </motion.div>

              {/* SMS 2 */}
              <motion.div 
                className="sms-bubble sms-outgoing"
                initial={{ opacity: 0, y: 60, scale: 0.85 }}
                style={{ opacity: smsMsg2Opacity, y: smsMsg2Y, scale: smsMsg2Scale, transformOrigin: "top right" }}
              >
                Yes
              </motion.div>

              {/* SMS 3 */}
              <motion.div 
                className="sms-bubble sms-incoming"
                initial={{ opacity: 0, y: 60, scale: 0.85 }}
                style={{ opacity: smsMsg3Opacity, y: smsMsg3Y, scale: smsMsg3Scale, transformOrigin: "top left" }}
              >
                Great! Please choose a convenient time for your consultation today:
                <br/><br/>
                • 11:00 AM – 12:00 PM<br/>
                • 3:00 PM – 4:00 PM
              </motion.div>

              {/* SMS 4 */}
              <motion.div 
                className="sms-bubble sms-outgoing"
                initial={{ opacity: 0, y: 60, scale: 0.85 }}
                style={{ opacity: smsMsg4Opacity, y: smsMsg4Y, scale: smsMsg4Scale, transformOrigin: "top right" }}
              >
                3:00 PM – 4:00 PM
              </motion.div>

              {/* SMS 5 */}
              <motion.div 
                className="sms-bubble sms-incoming"
                initial={{ opacity: 0, y: 60, scale: 0.85 }}
                style={{ opacity: smsMsg5Opacity, y: smsMsg5Y, scale: smsMsg5Scale, transformOrigin: "top left" }}
              >
                Your slot is booked! We will send you a link half an hour before the session begins.
              </motion.div>
            </motion.div>
          </div>
        </motion.div>

        {/* =========================================
            PHONE 3: INSTAGRAM REELS
           ========================================= */}
        <motion.div 
          className="mc-phone-frame ig-reels-theme"
          style={{ x: igPhoneX, opacity: 1, zIndex: 30, scale: 0.85 }}
        >
          <div className="mc-phone-notch" style={{ backgroundColor: 'transparent', zIndex: 100 }}>
            <div className="mc-phone-speaker" style={{backgroundColor: "rgba(255,255,255,0.8)"}}></div>
            <div className="mc-phone-camera" style={{backgroundColor: "#111", border: "1px solid rgba(255,255,255,0.3)"}}></div>
          </div>

          <div className="ig-reels-wrapper">
            <motion.div className="ig-reels-scroll-container" style={{ y: igReelsScrollY }}>
              
              {/* REEL 1 */}
              <div className="ig-reel-item">
                <div className="ig-ad-placeholder" style={{ padding: 0, position: 'relative', overflow: 'hidden' }}>
                  {/* Blurred background layer */}
                  <img src={mahaImg} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(20px) brightness(0.6)', transform: 'scale(1.2)' }} alt="" />
                  {/* Foreground image */}
                  <img src={mahaImg} style={{ position: 'relative', width: '100%', height: '100%', objectFit: 'contain', zIndex: 1 }} alt="Maha Rudrabhishek" />
                </div>
                
                <div className="ig-reel-overlay">
                  <div className="ig-reel-info">
                    <div className="ig-reel-user">
                      <div className="ig-reel-avatar"></div>
                      <span className="ig-reel-username">jyotiq_app</span>
                      <span className="ig-reel-follow">Follow</span>
                    </div>
                    <p className="ig-reel-caption">Join us for the Maha Rudrabhishek Online! Take your Sankalp and seek Mahadev's blessings from anywhere. 🙏🕉️ #Mahadev #Rudrabhishek</p>
                    <div className="ig-reel-audio">
                      <span className="ig-audio-icon">♫</span> Original Audio - Jyotiq
                    </div>
                  </div>
                  
                  <div className="ig-reel-actions">
                    <div className="ig-action-btn"><span className="ig-icon">♡</span><span className="ig-action-text">12k</span></div>
                    <div className="ig-action-btn"><span className="ig-icon">💬</span><span className="ig-action-text">450</span></div>
                    <div className="ig-action-btn"><span className="ig-icon">➤</span><span className="ig-action-text">Share</span></div>
                    <div className="ig-action-btn"><span className="ig-icon">⋮</span></div>
                  </div>
                </div>
              </div>

              {/* REEL 2 */}
              <div className="ig-reel-item">
                <div className="ig-ad-placeholder" style={{ padding: 0, position: 'relative', overflow: 'hidden' }}>
                  {/* Blurred background layer */}
                  <img src={navratriImg} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(20px) brightness(0.6)', transform: 'scale(1.2)' }} alt="" />
                  {/* Foreground image */}
                  <img src={navratriImg} style={{ position: 'relative', width: '100%', height: '100%', objectFit: 'contain', zIndex: 1 }} alt="Gupt Navratri" />
                </div>
                
                <div className="ig-reel-overlay">
                  <div className="ig-reel-info">
                    <div className="ig-reel-user">
                      <div className="ig-reel-avatar"></div>
                      <span className="ig-reel-username">jyotiq_app</span>
                      <span className="ig-reel-follow">Follow</span>
                    </div>
                    <p className="ig-reel-caption">Gupt Navratri is a sacred time to turn inward and seek clarity. Ask the questions that matter and let JyotiQ decode your birth chart with Vedic astrology and AI. ✨🌸 #GuptNavratri #Astrology</p>
                    <div className="ig-reel-audio">
                      <span className="ig-audio-icon">♫</span> Trending sound - Jyotiq
                    </div>
                  </div>
                  
                  <div className="ig-reel-actions">
                    <div className="ig-action-btn"><span className="ig-icon">♡</span><span className="ig-action-text">8.5k</span></div>
                    <div className="ig-action-btn"><span className="ig-icon">💬</span><span className="ig-action-text">120</span></div>
                    <div className="ig-action-btn"><span className="ig-icon">➤</span><span className="ig-action-text">Share</span></div>
                    <div className="ig-action-btn"><span className="ig-icon">⋮</span></div>
                  </div>
                </div>
              </div>

            </motion.div>
          </div>
        </motion.div>

        {/* =========================================
            PHONE 4: EMAIL
           ========================================= */}
        <motion.div 
          className="mc-phone-frame email-theme"
          style={{ y: emailPhoneY, opacity: 1, zIndex: 40, scale: 0.85 }}
        >
          <div className="mc-phone-notch">
            <div className="mc-phone-speaker"></div>
            <div className="mc-phone-camera"></div>
          </div>

          <div className="gmail-app-ui">
            <div className="gmail-header">
              <FaChevronLeft className="gmail-back-icon" />
              <div className="gmail-actions">
                <FaArchive />
                <FaTrash />
                <FaEnvelopeOpen />
                <FaEllipsisV />
              </div>
            </div>
            
            <div className="gmail-scroll-wrapper" style={{ flex: 1, overflow: 'hidden', backgroundColor: '#ffffff' }}>
              <motion.div className="gmail-scroll-content" style={{ y: emailScrollY, paddingBottom: '30px' }}>
                <div className="gmail-subject-section">
                  <h2 className="gmail-subject">Welcome to Jyotiq! Claim Your Free Flame 🔥</h2>
                  <span className="gmail-label">Inbox</span>
                </div>

              <div className="gmail-sender-section">
                <div className="gmail-sender-avatar">J</div>
                <div className="gmail-sender-info">
                  <div className="gmail-sender-name">Jyotiq Team <span className="gmail-sender-time">10:30 AM</span></div>
                  <div className="gmail-sender-to">to me <FaChevronDown style={{fontSize: '10px'}}/></div>
                </div>
              </div>

              <div className="gmail-email-body">
                {/* THE EMAIL TEMPLATE */}
                <div className="jyotiq-email-template">
                  {/* Email Header */}
                  <div className="jy-email-header">
                    <h1>Jyotiq</h1>
                    <p>AI-Powered Astrology Prediction Engine</p>
                  </div>
                  
                  {/* Email Content */}
                  <div className="jy-email-content">
                    <h2 className="jy-welcome-title">Welcome to <span className="jy-highlight">Jyotiq</span></h2>
                    
                    <p className="jy-text-main">
                      Jyotiq is an advanced AI astrology prediction engine designed to provide personalized astrological insights, predictions, and guidance based on your queries.
                    </p>
                    
                    {/* Card 1 */}
                    <div className="jy-card">
                      <h3 className="jy-card-title">1 Free Flame</h3>
                      <p className="jy-card-text">
                        Register now and receive <strong>1 Free Flame</strong> to ask your first astrology question.
                      </p>
                    </div>
                    
                    <p className="jy-text-sub">
                      Use your free Flame to ask astrology-related questions and receive AI-generated predictions and personalized astrological guidance from <span className="jy-highlight-small">Jyotiq</span>.
                    </p>
                    
                    {/* Card 2 */}
                    <div className="jy-card jy-download-card">
                      <div className="jy-app-icon-placeholder">
                         <span>JYOTIQ</span>
                      </div>
                      <div className="jy-download-info">
                        <h3 className="jy-card-title">Download Jyotiq</h3>
                        <p className="jy-card-text-small">
                          Experience AI-powered astrology predictions, personalized insights, kundli-based guidance, and instant astrological answers directly on your Android device.
                        </p>
                        <button className="jy-btn-google-play">
                          <span className="btn-small-text">GET IT ON</span>
                          <span className="btn-large-text">Google Play</span>
                        </button>
                      </div>
                    </div>
                    
                    <h4 className="jy-explore-title">Also Explore Our Spiritual Growth App</h4>
                    
                    <div className="jy-karmeq-section">
                      <div className="jy-karmeq-logo">
                        <span>क</span>
                      </div>
                      <p className="jy-karmeq-text">
                        Download <span className="jy-highlight-small">Karmeq</span> for karmic insights, spirituality, and self-growth.
                      </p>
                      <button className="jy-btn-google-play jy-btn-karmeq">
                        <span className="btn-small-text">DOWNLOAD ON</span>
                        <span className="btn-large-text">Google Play</span>
                      </button>
                    </div>
                    
                    <div className="jy-social-section">
                      <h4>Connect With Us</h4>
                      <div className="jy-social-icons">
                         <div className="jy-social-icon jy-ig"><FaInstagram /></div>
                         <div className="jy-social-icon jy-yt"><FaYoutube /></div>
                         <div className="jy-social-icon jy-fb"><FaFacebook /></div>
                      </div>
                    </div>
                    
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default MultiChannelScroll;
