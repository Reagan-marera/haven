export default function Contact() {
  return (
    <section className="section contact">
      <div className="contact-hero">
        <div className="eyebrow">Contact</div>
        <h1>Talk to HavenBnbs</h1>
        <p className="contact-lede">
          Planning a getaway, a business trip, or a quiet weekend escape? We’re here to help you
          find the perfect stay. Reach out on WhatsApp or drop us an email — we usually reply
          within minutes.
        </p>
      </div>

      <div className="contact-cards">
        <a
          className="contact-card-lux wa"
          href="https://wa.me/254708183593?text=Hi%20HavenBnbs%2C%20I%27d%20like%20to%20ask%20about%20a%20stay."
          target="_blank"
          rel="noreferrer"
        >
          <div className="cc-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.23 8.23 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.25-8.23 4.54 0 8.23 3.69 8.23 8.23 0 4.55-3.69 8.24-8.23 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.4-.12-.56.13-.17.25-.64.81-.79.97-.15.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.39.11-.51.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.43-.06-.12-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.22-.17-.47-.29z"/>
            </svg>
          </div>
          <div className="cc-body">
            <div className="cc-title">WhatsApp</div>
            <div className="cc-value">+254 708 183 593</div>
            <div className="cc-hint">Fastest reply — usually within minutes</div>
          </div>
          <span className="cc-arrow">→</span>
        </a>

        <a className="contact-card-lux email" href="mailto:marierareagan@gmail.com">
          <div className="cc-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="3"/>
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
            </svg>
          </div>
          <div className="cc-body">
            <div className="cc-title">Email</div>
            <div className="cc-value">marierareagan@gmail.com</div>
            <div className="cc-hint">For detailed questions and bookings</div>
          </div>
          <span className="cc-arrow">→</span>
        </a>

        <a className="contact-card-lux phone" href="tel:+254708183593">
          <div className="cc-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>
            </svg>
          </div>
          <div className="cc-body">
            <div className="cc-title">Call us</div>
            <div className="cc-value">0708 183 593</div>
            <div className="cc-hint">Mon–Sun · 8:00 AM – 9:00 PM</div>
          </div>
          <span className="cc-arrow">→</span>
        </a>
      </div>

      <div className="contact-quick">
        <a
          className="btn accent"
          href="https://wa.me/254708183593?text=Hi%20HavenBnbs%2C%20I%27d%20like%20to%20ask%20about%20a%20stay."
          target="_blank"
          rel="noreferrer"
        >
          💬 Chat on WhatsApp
        </a>
        <a className="btn" href="mailto:marierareagan@gmail.com">
          ✉ Send us an email
        </a>
      </div>
    </section>
  );
}
