import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import './DotNavigation.css';

const sections = [
  { id: 'hero-section', label: 'Introduction', extraOffset: -100 },
  { id: 'funnel-snap-container', label: 'The Problem' },
  { id: 'ai-calling-section', label: 'AI Calling', extraOffset: 0 },
  { id: 'multichannel-section', label: 'One Platform' },
  { id: 'chat-trigger-section', label: 'Capabilities' },
  { id: 'whatsapp-snap-section', label: 'Ecosystem', extraOffset: -50 },
  { id: 'who-you-are-section', label: 'For You', extraOffset: 30 },
  { id: 'faq-section', label: 'FAQ' }
];

const DotNavigation = () => {
  const [activeSection, setActiveSection] = useState(sections[0].id);
  const [isVisible, setIsVisible] = useState(false);
  const isScrollingRef = useRef(false);
  const scrollTimeoutRef = useRef(null);

  useEffect(() => {
    // Show navigation after a slight delay to allow intro to finish
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 3500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const observers = [];
    
    // Create an intersection observer for each section
    const observerOptions = {
      root: null,
      rootMargin: '-40% 0px -40% 0px', // Triggers when section intersects the middle 20% of the viewport
      threshold: 0
    };

    const observerCallback = (entries) => {
      if (isScrollingRef.current) return; // Prevent dots from jumping around while auto-scrolling
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          setActiveSection(entry.target.id);
        }
      });
    };

    const observer = new IntersectionObserver(observerCallback, observerOptions);

    sections.forEach(section => {
      const element = document.getElementById(section.id);
      if (element) {
        observer.observe(element);
        observers.push(element);
      }
    });

    return () => {
      observers.forEach(element => observer.unobserve(element));
      observer.disconnect();
    };
  }, []);

  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    const sectionConfig = sections.find(s => s.id === id);
    if (element) {
      isScrollingRef.current = true;
      setActiveSection(id);
      
      const extraOffset = sectionConfig?.extraOffset || 0;
      
      if (extraOffset) {
        // Use manual scroll with extra offset
        const top = element.getBoundingClientRect().top + window.scrollY - 100 + extraOffset;
        window.scrollTo({ top, behavior: 'smooth' });
      } else {
        // Native scrollIntoView for standard sections
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      
      clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = setTimeout(() => {
        if (extraOffset) {
          const finalElement = document.getElementById(id);
          if (finalElement) {
            const finalTop = finalElement.getBoundingClientRect().top + window.scrollY - 100 + extraOffset;
            window.scrollTo({ top: finalTop, behavior: 'auto' });
          }
        } else {
          const finalElement = document.getElementById(id);
          if (finalElement) {
            finalElement.scrollIntoView({ behavior: 'auto', block: 'start' });
          }
        }
        isScrollingRef.current = false;
      }, 1200);
    }
  };

  if (!isVisible) return null;

  return (
    <motion.div 
      className="dot-navigation-container"
      initial={{ opacity: 0, x: 20, y: "-50%" }}
      animate={{ opacity: 1, x: 0, y: "-50%" }}
      transition={{ duration: 0.8 }}
    >
      <div className="dot-navigation">
        {sections.map((section) => (
          <div 
            key={section.id}
            className="dot-wrapper"
            onClick={() => scrollToSection(section.id)}
          >
            <div className="dot-tooltip">{section.label}</div>
            <div className={`dot-indicator ${activeSection === section.id ? 'active' : ''}`} />
          </div>
        ))}
      </div>
    </motion.div>
  );
};

export default DotNavigation;
