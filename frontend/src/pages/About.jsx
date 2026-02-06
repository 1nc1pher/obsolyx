import { Link } from 'react-router-dom'
import './About.css'

function About() {
  const teamMembers = [
    { name: 'John Smith', role: 'CEO & Founder', image: '👨‍💼' },
    { name: 'Sarah Johnson', role: 'CTO', image: '👩‍💻' },
    { name: 'Mike Chen', role: 'Head of Sales', image: '👨‍💼' },
    { name: 'Emily Davis', role: 'Customer Support Lead', image: '👩‍💼' }
  ]

  const stats = [
    { value: '50K+', label: 'Happy Customers' },
    { value: '10K+', label: 'Products Available' },
    { value: '99%', label: 'Satisfaction Rate' },
    { value: '24/7', label: 'Customer Support' }
  ]

  const values = [
    { icon: '🎯', title: 'Quality First', description: 'We only stock genuine, high-quality PC components from trusted manufacturers.' },
    { icon: '💰', title: 'Best Prices', description: 'Competitive pricing with regular deals and discounts for our customers.' },
    { icon: '🚚', title: 'Fast Delivery', description: 'Quick and reliable shipping with real-time tracking on all orders.' },
    { icon: '🛡️', title: 'Secure Shopping', description: '100% secure payment processing with multiple payment options.' },
    { icon: '🔄', title: 'Easy Returns', description: '30-day hassle-free return policy on all products.' },
    { icon: '💬', title: 'Expert Support', description: 'Knowledgeable team ready to help with any technical questions.' }
  ]

  return (
    <div className="about-page">
      {/* Hero Section */}
      <section className="about-hero">
        <div className="container">
          <div className="about-hero-content">
            <h1>About <span className="highlight">Obsolyx</span></h1>
            <p>Your trusted destination for premium PC parts and components since 2020.</p>
          </div>
        </div>
      </section>

      {/* Story Section */}
      <section className="about-story">
        <div className="container">
          <div className="story-content">
            <div className="story-text">
              <h2>Our Story</h2>
              <p>
                Obsolyx was founded with a simple mission: to make high-quality PC components 
                accessible to everyone. What started as a small online store has grown into one 
                of the most trusted names in the PC parts industry.
              </p>
              <p>
                We understand the passion that PC enthusiasts have for building their dream 
                machines. That's why we go above and beyond to ensure every component we sell 
                meets the highest standards of quality and performance.
              </p>
              <p>
                Whether you're a hardcore gamer, a creative professional, or someone building 
                their first PC, we're here to help you find exactly what you need.
              </p>
            </div>
            <div className="story-image">
              <div className="image-placeholder">
                <span className="icon">🖥️</span>
                <span>Building Dreams Since 2020</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="about-stats">
        <div className="container">
          <div className="stats-grid">
            {stats.map((stat, index) => (
              <div key={index} className="stat-item">
                <span className="stat-value">{stat.value}</span>
                <span className="stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="about-values">
        <div className="container">
          <h2>Why Choose Us</h2>
          <p className="section-subtitle">We're committed to providing the best experience for our customers</p>
          <div className="values-grid">
            {values.map((value, index) => (
              <div key={index} className="value-card">
                <span className="value-icon">{value.icon}</span>
                <h3>{value.title}</h3>
                <p>{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="about-team">
        <div className="container">
          <h2>Meet Our Team</h2>
          <p className="section-subtitle">The passionate people behind Obsolyx</p>
          <div className="team-grid">
            {teamMembers.map((member, index) => (
              <div key={index} className="team-member">
                <div className="member-avatar">{member.image}</div>
                <h3>{member.name}</h3>
                <p>{member.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="about-cta">
        <div className="container">
          <div className="cta-content">
            <h2>Ready to Build Your Dream PC?</h2>
            <p>Browse our extensive collection of high-quality PC components</p>
            <Link to="/products" className="btn btn-primary btn-lg">Shop Now</Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export default About
