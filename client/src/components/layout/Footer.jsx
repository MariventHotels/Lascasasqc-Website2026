function Footer() {
  return (
    <footer className="site-footer">
      <section aria-labelledby="newsletter-heading" className="footer-newsletter">
        <h2 id="newsletter-heading">Newsletter sign-up</h2>
        <p>Receive news and updates from Las Casas Quezon City.</p>
        <form action="https://lascasasfilipinas.us1.list-manage.com/subscribe/post?u=2dc85a100274ce1d29cb7076c&amp;id=81f43e7f29" method="post" target="_blank" rel="noopener noreferrer">
          <label htmlFor="newsletter-email">Email address</label>
          <div className="email-row">
            <input id="newsletter-email" name="EMAIL" type="email" autoComplete="email" required />
            <button type="submit">Subscribe</button>
          </div>
        </form>
      </section>
      <section aria-labelledby="contact-heading" className="footer-contact">
        <h2 id="contact-heading">Las Casas Quezon City</h2>
        <p>For inquiries and reservations: <a href="tel:+639171366796">+63 917 136 6796</a></p>
        <p><a href="mailto:contact@lascasasqc.com">contact@lascasasqc.com</a></p>
        <div className="social-links" aria-label="Social media">
          <a href="https://www.facebook.com/LasCasasQC/" target="_blank" rel="noopener noreferrer">Facebook</a>
          <a href="https://www.instagram.com/lascasasqc/" target="_blank" rel="noopener noreferrer">Instagram</a>
        </div>
      </section>
      <p className="copyright">© {new Date().getFullYear()} Las Casas Quezon City. All rights reserved.</p>
    </footer>
  );
}

export default Footer;
