import { Banknote, Landmark } from 'lucide-react'

// Small drawn marks for the ways to pay. Swap in the official brand-kit files if the owner supplies them.
const word = { fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 800, fontStyle: 'italic' } as const

export function PaymentLogos() {
  return <ul className="pay-logos">
    <li><svg viewBox="0 0 64 24" role="img" aria-label="UPI"><text x="4" y="18" fontSize="17" fill="#5f6368" style={word}>UPI</text><path d="M41 4l9 8-12 8z" fill="#f47920" /><path d="M50 4l9 8-12 8z" fill="#1a8a47" /></svg></li>
    <li><svg viewBox="0 0 64 24" role="img" aria-label="Visa"><text x="32" y="19" textAnchor="middle" fontSize="20" fill="#1a1f71" style={word}>VISA</text></svg></li>
    <li><svg viewBox="0 0 64 24" role="img" aria-label="Mastercard"><circle cx="25" cy="12" r="10" fill="#eb001b" /><circle cx="39" cy="12" r="10" fill="#f79e1b" /><path d="M32 4.9a10 10 0 010 14.2 10 10 0 010-14.2z" fill="#ff5f00" /></svg></li>
    <li><svg viewBox="0 0 64 24" role="img" aria-label="RuPay"><text x="2" y="17" fontSize="14" fill="#1b3281" style={word}>RuPay</text><path d="M49 5l7 7-10 7z" fill="#f37021" /><path d="M55 5l7 7-10 7z" fill="#008c44" /></svg></li>
    <li><Landmark size={17} aria-hidden="true" /> Net banking</li>
    <li><Banknote size={18} aria-hidden="true" /> Cash on delivery</li>
  </ul>
}
