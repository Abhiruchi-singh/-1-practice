import React from 'react';
import { motion } from 'framer-motion';
import { BiCheckCircle } from 'react-icons/bi';
import './AICallingSimpleSection.css';
import aiCallingImg from '../images/ai_calling_showcase.png';

const AICallingSimpleSection = () => {
  return (
    <section className="ai-simple-section">
      <div className="ai-simple-container">
        <motion.div 
          className="ai-simple-title-wrapper"
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="ai-simple-title">
            <span className="ai-simple-gradient-text">AI Calling</span>
          </h2>
        </motion.div>

        <motion.div 
          className="ai-simple-content"
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <div className="ai-simple-block">
            <h3 className="ai-simple-subtitle">Automated Follow-Ups</h3>
            <p className="ai-simple-desc mb-0">Instantly trigger AI calls to re-engage drop-offs from your WhatsApp campaigns.</p>
          </div>

          <div className="ai-simple-block">
            <h3 className="ai-simple-subtitle">Human-Like Conversations</h3>
            <p className="ai-simple-desc mb-0">Natural, responsive voice interactions that adapt to customer tone and language.</p>
          </div>

          <div className="ai-simple-block ai-highlight-block">
            <h3 className="ai-simple-subtitle">Zero Manual Effort</h3>
            <p className="ai-simple-desc ai-bold-desc mb-0">Campaign <span className="arrow">→</span> AI Call <span className="arrow">→</span> Conversion.</p>
          </div>

        </motion.div>

        <motion.div 
          className="ai-simple-visual"
          initial={{ opacity: 0, x: 30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <div className="ai-image-wrapper">
            <img src={aiCallingImg} alt="AI Calling interface" />
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default AICallingSimpleSection;
