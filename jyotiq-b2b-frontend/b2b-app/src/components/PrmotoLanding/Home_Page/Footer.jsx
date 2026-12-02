import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Footer.css";
import BrandLogo from "../images/grovit_logo_dark.png";

export default function Footer() {
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener("scroll", toggleVisibility);
    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);
  return (
    <footer className="modern-footer">
      {/* Background Elements */}
      <div className="footer-orb-1"></div>
      <div className="footer-orb-2"></div>
      <div className="footer-watermark">GrovIT</div>

      {/* Main Footer Content */}
      <div className="footer-main">
        <div className="container-fluid px-4 md:px-5 py-8 md:py-10 relative z-10">


          {/* Bottom Bar */}
          <div className="footer-bottom">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="copyright-text">
                  © {currentYear} <span className="brand-name">GrovIT</span>. All rights reserved.
                </p>
              </div>
              <div className="flex gap-6 items-center">
                <a className="cursor-pointer text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors" onClick={() => navigate("/privacy-policy")}>Privacy Policy</a>
                <a className="cursor-pointer text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors" onClick={() => navigate("/terms-conditions")}>Terms of Service</a>
                <a className="cursor-pointer text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors" onClick={() => navigate("/contact")}>Contact Us</a>
              </div>
            </div>
          </div>
        </div>
      </div>

    </footer>
  );
}