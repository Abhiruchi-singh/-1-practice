import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { FaArrowUp, FaHeadset, FaTimes } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import ChatWidget from "./ChatWidget";

const FloatingButtons = ({ show }) => {
  const navigate = useNavigate();
  const [showTopBtn, setShowTopBtn] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const hasAutoOpened = useRef(false);

  const toggleChat = () => {
    if (window.innerWidth <= 768) {
      navigate("/contact");
    } else {
      setIsChatOpen(prev => !prev);
      hasAutoOpened.current = true; // Prevent auto-open if user interacted
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 400) {
        setShowTopBtn(true);
      } else {
        setShowTopBtn(false);
      }



      // Removed automatic chat popup logic as per user request
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <>
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* WhatsApp / Contact Us Button (Mobile Right, Desktop Left) */}
            <div className="fixed bottom-4 right-4 md:bottom-4 md:right-auto md:left-4 z-[1000] flex flex-col items-end md:items-start gap-2 md:gap-3">
            
            {/* Automated Chatbot Widget */}
            <AnimatePresence>
              {isChatOpen && (
                <ChatWidget onClose={() => setIsChatOpen(false)} />
              )}
            </AnimatePresence>

            {/* Bubble */}
            <AnimatePresence>
              {!isChatOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.9 }}
                  className="flex items-start gap-2 relative"
                >
                  {/* Pointed Speech Bubble Container */}
                  <div 
                    className="relative bg-white rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.12)] border border-gray-100 cursor-pointer
                    after:content-[''] after:absolute after:top-full after:right-4 md:after:right-auto md:after:left-6 after:border-[10px] after:border-transparent after:border-t-white after:border-r-white md:after:border-r-transparent md:after:border-l-white after:-mt-[1px]" 
                    onClick={toggleChat}
                  >
                    {/* Inner wrapper for shine and padding (handles overflow) */}
                    <div className="relative text-gray-900 text-[12px] md:text-[13px] font-medium px-3 py-1.5 md:px-4 md:py-2 rounded-2xl overflow-hidden flex items-center justify-center">
                      <span className="relative z-10">Contact us</span>
                      {/* Periodic Shine effect */}
                      <div className="absolute top-0 w-[40%] h-full bg-gradient-to-r from-transparent via-gray-400/50 to-transparent skew-x-[-20deg] animate-periodic-shine pointer-events-none"></div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Main Button */}
            <button
              onClick={toggleChat}
              className={`w-10 h-10 md:w-14 md:h-14 text-white rounded-full flex justify-center items-center shadow-[0_8px_30px_rgba(79,70,229,0.3)] hover:scale-110 hover:shadow-[0_12px_40px_rgba(79,70,229,0.4)] transition-all duration-300 focus:outline-none relative overflow-hidden group ${isChatOpen ? 'bg-gray-800 shadow-[0_8px_30px_rgba(0,0,0,0.3)]' : 'bg-gradient-to-tr from-blue-600 to-indigo-600'}`}
            >
              {isChatOpen ? (
                <FaTimes className="text-[18px] md:text-[20px] relative z-10" />
              ) : (
                <FaHeadset className="text-[18px] md:text-[24px] relative z-10 group-hover:scale-110 transition-transform duration-300" />
              )}
              {!isChatOpen && <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>}
            </button>
          </div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Scroll to Top Button (Right) */}
      <AnimatePresence>
        {showTopBtn && (
          <motion.button
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.8 }}
            onClick={scrollToTop}
            className="hidden md:flex fixed bottom-4 right-4 z-[1000] w-14 h-14 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-[14px] justify-center items-center shadow-[0_8px_20px_rgba(79,70,229,0.3)] hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(79,70,229,0.4)] transition-all duration-300 focus:outline-none border border-transparent"
          >
            <FaArrowUp size={22} />
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
};

export default FloatingButtons;
