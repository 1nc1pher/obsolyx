import './Contact.css'

function Contact() {
  const faqs = [
    { 
      question: 'What is your return policy?', 
      answer: 'We offer a 30-day hassle-free return policy on all products. Items must be in original condition with all packaging.' 
    },
    { 
      question: 'How long does shipping take?', 
      answer: 'Standard shipping takes 3-5 business days. Express shipping is available for 1-2 day delivery.' 
    },
    { 
      question: 'Do you ship internationally?', 
      answer: 'Yes! We ship to most countries worldwide. International shipping times vary by location.' 
    },
    { 
      question: 'Are your products authentic?', 
      answer: 'Absolutely! We only sell 100% genuine products sourced directly from manufacturers or authorized distributors.' 
    }
  ]

  return (
    <div className="contact-page">
      <section className="contact-hero">
        <div className="container">
          <h1>Help Center</h1>
          <p>Frequently asked questions for buyers.</p>
        </div>
      </section>

      <section className="faq-section">
        <div className="container">
          <h2>Frequently Asked Questions</h2>
          <div className="faq-grid">
            {faqs.map((faq, index) => (
              <div key={index} className="faq-item">
                <h3>{faq.question}</h3>
                <p>{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

export default Contact
