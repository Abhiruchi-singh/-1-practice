import React, { useEffect } from "react";
import { motion, useAnimation } from "framer-motion";
import BrandLogo from "../images/grovit_logo.png";
import "./AudienceReveal.css";

const AudienceReveal = ({ onComplete, initialDelay = 2800 }) => {
  const containerControls = useAnimation();
  const problemControls = useAnimation();
  const solutionControls = useAnimation();
  const subtitleControls = useAnimation();
  const wordScaleControls = useAnimation();

  useEffect(() => {
    let isMounted = true;

    const runSequence = async () => {
      containerControls.set({ opacity: 1, backgroundColor: "#f8fafc" });
      problemControls.set({ rotateX: 0, opacity: 0 });
      solutionControls.set({ rotateX: -90, opacity: 0 });
      subtitleControls.set({ opacity: 0, y: 20 });
      wordScaleControls.set({ scale: 1 });

      if (initialDelay > 0) {
        await new Promise(r => setTimeout(r, initialDelay));
      }
      if (!isMounted) return;

      // 1. "Scattered Marketing?" fades in
      problemControls.start({ opacity: 1, transition: { duration: 0.5 } });
      
      await new Promise(r => setTimeout(r, 1200));
      if (!isMounted) return;

      // 2. Flip animation
      problemControls.start({ rotateX: 90, opacity: 0, transition: { duration: 0.3, ease: "easeIn" } });
      
      await new Promise(r => setTimeout(r, 300));
      if (!isMounted) return;
      
      solutionControls.start({ rotateX: 0, opacity: 1, transition: { duration: 0.4, ease: "easeOut" } });

      await new Promise(r => setTimeout(r, 200));
      if (!isMounted) return;

      // 3. Subtitle fades in
      subtitleControls.start({ opacity: 1, y: 0, transition: { duration: 0.6 } });

      await new Promise(r => setTimeout(r, 1300));
      if (!isMounted) return;

      // 4. Massive Zoom-through-O
      subtitleControls.start({ opacity: 0, transition: { duration: 0.3 } });
      
      // We set transform origin to try and hit the 'O' in the logo
      wordScaleControls.start({
        scale: 150,
        x: "10vw", 
        transition: { duration: 0.7, ease: "circIn" }
      });

      // At the end of the scale, fade out the container to reveal the video
      await new Promise(r => setTimeout(r, 550));
      if (!isMounted) return;

      containerControls.start({ opacity: 0, transition: { duration: 0.3 } });

      await new Promise(r => setTimeout(r, 400));
      if (isMounted && onComplete) {
        onComplete();
      }
    };

    runSequence();

    return () => {
      isMounted = false;
    };
  }, [containerControls, problemControls, solutionControls, subtitleControls, wordScaleControls, onComplete]);

  return (
    <motion.div className="audience-reveal-container flip-bg" animate={containerControls} initial={{ opacity: 1 }}>
      <div className="flip-wrapper">
        
        {/* Problem Statement */}
        <motion.div className="flip-text-problem absolute-center" animate={problemControls} initial={{ opacity: 0 }}>
          <h2 className="flip-problem-heading">Juggling too many marketing tools?</h2>
        </motion.div>

        {/* Solution Statement (The zooming text/logo) */}
        <motion.div className="flip-text-solution absolute-center" animate={solutionControls} initial={{ opacity: 0, rotateX: -90 }}>
          <motion.div 
            className="zoom-word-container" 
            animate={wordScaleControls} 
            initial={{ scale: 1 }}
            style={{ transformOrigin: "42% 65%" }}
          >
            <img src={BrandLogo} alt="GrovIT" className="flip-solution-logo" />
          </motion.div>
          
          <motion.div className="flip-subtitle-container" animate={subtitleControls} initial={{ opacity: 0, y: 20 }}>
            <p className="flip-subtitle">Your Complete Marketing Ecosystem.</p>
          </motion.div>
        </motion.div>

      </div>
    </motion.div>
  );
};

export default AudienceReveal;
