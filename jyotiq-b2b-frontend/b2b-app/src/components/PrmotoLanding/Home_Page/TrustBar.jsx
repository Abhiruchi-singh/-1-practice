import React from "react";
import { motion } from "framer-motion";
import "./TrustBar.css";

const TrustBar = () => {
  const stats = [
    { value: "5+", label: "Channels Unified" },
    { value: "10K+", label: "Messages / Day" },
    { value: "85%", label: "Response Rate" },
    { value: "24/7", label: "Automation" },
  ];

  return (
    <section className="TrustBar">
      <div className="TrustBar-container">
        <motion.p
          className="TrustBar-label"
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          Everything you need to engage, convert, and retain customers — in one platform
        </motion.p>

        <div className="TrustBar-stats">
          {stats.map((stat, i) => (
            <motion.div
              key={i}
              className="TrustBar-stat"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
            >
              <div className="TrustBar-stat-value">{stat.value}</div>
              <div className="TrustBar-stat-label">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TrustBar;
