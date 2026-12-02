import { Link } from 'react-router-dom'
import { Button } from '../../components/index.js'
const paypalUrl = import.meta.env.VITE_PAYPAL_PAYMENT_LINK || 'https://www.paypal.com/ncp/payment/PLB-TAMSPHJAMZ2J'
const safePaypalUrl = /^https:\/\/(?:www\.)?(?:paypal\.com|paypal\.me)\//i.test(paypalUrl)
export default function Pricing() {
  return <main className="dwp-container" style={{minHeight:'65vh',paddingBlock:64,maxWidth:800}}>
    <p style={{fontWeight:800,color:'var(--gd-primary)'}}>WPAGENTRA FOUNDING CUSTOMER</p>
    <h1 style={{fontSize:'clamp(30px,5vw,44px)'}}>Your AI WordPress &amp; WooCommerce Manager</h1>
    <p style={{fontSize:17,lineHeight:1.8}}>Proactive WordPress maintenance, site diagnostics, security scanning, backups, and owner-approved operations. Start with one site.</p>
    <section style={{background:'var(--gd-bg-surface)',border:'1px solid var(--gd-border)',borderRadius:20,padding:28,maxWidth:530}}>
      <h2>30-Day Founding Pilot</h2><h3 style={{fontSize:38}}>$49 <small style={{fontSize:15}}>USD / one-time</small></h3>
      <ul style={{lineHeight:2}}><li>1 WordPress or WooCommerce website</li><li>Guided onboarding</li><li>Existing site-care and AI assistant features</li><li>Owner approval for sensitive actions</li><li>No automatic renewal</li></ul>
      {safePaypalUrl ? <a href={paypalUrl} target="_blank" rel="noopener noreferrer" style={{display:'block',textAlign:'center',background:'var(--gd-primary)',color:'#fff',fontWeight:800,textDecoration:'none',padding:15,borderRadius:12}}>Pay $49 securely with PayPal</a> : <p role="status" style={{padding:14,background:'var(--gd-bg-subtle)'}}>PayPal checkout is not configured yet. No payment will be collected here.</p>}
      <p style={{fontSize:12,lineHeight:1.6,color:'var(--gd-text-muted)'}}>Paid access is activated only after payment has been independently confirmed. PayPal redirect alone does not confirm settlement.</p>
      <Button as={Link} to="/register" variant="secondary" size="md" fullWidth>Create account</Button>
    </section>
  </main>
}
