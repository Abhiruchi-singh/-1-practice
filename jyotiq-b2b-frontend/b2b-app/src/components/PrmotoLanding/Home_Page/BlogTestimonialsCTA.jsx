import React from "react";
import "./BlogTestimonialsCTA.css";
import "./Responsive.css";

import blogImage1 from "../images/blog_1.png";
import blogImage2 from "../images/blog_2.png";

const BlogTestimonialsCTA = () => {
  const blogPosts = [
    {
      id: 1,
      date: "April 18, 2025",
      author: "Rahul S.",
      title: "How WhatsApp Automation Is Transforming Customer Engagement in 2025",
      excerpt:
        "Businesses leveraging WhatsApp automation are seeing 3x higher open rates than email. Discover how smart automation workflows are reshaping how brands connect with customers.",
      image: blogImage1,
      tag: "WhatsApp Automation",
      tagColor: "#10b981",
    },
    {
      id: 2,
      date: "May 2, 2025",
      author: "Priya K.",
      title: "Multi-Channel Campaign Management: Run Smarter, Convert Faster",
      excerpt:
        "Managing campaigns across WhatsApp, email, and SMS no longer needs to be a juggling act. Learn how unified campaign automation helps you reach the right audience at the right time.",
      image: blogImage2,
      tag: "Campaign Management",
      tagColor: "#6366f1",
    },
    {
      id: 3,
      date: "May 8, 2025",
      author: "Arjun M.",
      title: "Chatbots That Actually Convert: Building Smarter Conversational Flows",
      excerpt:
        "A poorly built chatbot loses customers. A well-built one closes deals 24/7. Explore the key principles behind designing chatbot flows that engage, qualify, and convert visitors into buyers.",
      image: blogImage1,
      tag: "Chatbot",
      tagColor: "#f59e0b",
    },
  ];

  return (
    <>
      {/* Blog Section */}
      <section className="seox-blog">
        <div className="container-fluid px-4 md:px-5">
          <div className="text-center mb-5">
            <div className="seox-badge mb-3 d-inline-block">
              <span className="badge-icon">✺</span>
              Insights and Updates
            </div>
            <h2 className="seox-section-title">The Latest Industry News</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
            {blogPosts.map((blog) => (
              <div key={blog.id}>
                <div className="seox-blog-card">
                  <div className="seox-blog-image">
                    <img src={blog.image} alt={blog.title} />
                    <span
                      className="seox-blog-tag"
                      style={{ background: blog.tagColor }}
                    >
                      {blog.tag}
                    </span>
                  </div>
                  <div className="seox-blog-meta">
                    <span>📅 {blog.date}</span>
                    <span>👤 {blog.author}</span>
                  </div>
                  <h4>{blog.title}</h4>
                  <p>{blog.excerpt}</p>
                  <button className="seox-btn-primary">
                    Read More <span>↗</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};

export default BlogTestimonialsCTA;