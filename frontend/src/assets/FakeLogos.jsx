// FakeLogos.jsx
import React from "react";

export const LogoShield = ({ className = "", title = "Universidade Central do Brasil" }) => (
  <svg className={className} viewBox="0 0 100 100" role="img" aria-label={title}>
    <title>{title}</title>
    <rect x="12" y="20" width="76" height="64" rx="8" fill="#0B6DFD" opacity="0.1" />
    <path d="M50 18 L70 30 V62 C70 74 60 86 50 86 C40 86 30 74 30 62 V30 Z" fill="#0B6DFD"/>
    <text x="50" y="56" textAnchor="middle" fontSize="18" fill="#fff" fontWeight="700">UCB</text>
  </svg>
);

export const LogoStack = ({ className = "", title = "Instituto Federal do Saber" }) => (
  <svg className={className} viewBox="0 0 100 100" role="img" aria-label={title}>
    <title>{title}</title>
    <rect x="14" y="22" width="72" height="12" rx="3" fill="#0EA5A4"/>
    <rect x="10" y="42" width="80" height="12" rx="3" fill="#0891B2"/>
    <rect x="6"  y="62" width="88" height="12" rx="3" fill="#0369A1"/>
    <text x="50" y="85" textAnchor="middle" fontSize="10" fill="#0F172A">IFS</text>
  </svg>
);

export const LogoLaurel = ({ className = "", title = "Universidade Metropolitana de Ciências)" }) => (
  <svg className={className} viewBox="0 0 100 100" role="img" aria-label={title}>
    <title>{title}</title>
    <circle cx="50" cy="36" r="18" fill="#1E293B" opacity="0.95"/>
    <path d="M28 70 C36 54, 40 44, 50 44 C60 44, 64 54, 72 70" stroke="#0EA5A4" strokeWidth="4" fill="none" strokeLinecap="round"/>
    <text x="50" y="90" textAnchor="middle" fontSize="10" fill="#0F172A">UMC</text>
  </svg>
);

export const LogoRibbon = ({ className = "", title = "Escola Superior de Tecnologia e Gestão" }) => (
  <svg className={className} viewBox="0 0 120 80" role="img" aria-label={title}>
    <title>{title}</title>
    <rect x="6" y="6" width="108" height="52" rx="8" fill="#2563EB"/>
    <path d="M30 58 L42 72 L54 58" fill="#F8FAFC"/>
    <text x="60" y="36" textAnchor="middle" fontSize="12" fill="#fff" fontWeight="600">ESTG</text>
  </svg>
);

export const LogoAbstract = ({ className = "", title = "Plataforma BolsaJá" }) => (
  <svg className={className} viewBox="0 0 100 100" role="img" aria-label={title}>
    <title>{title}</title>
    <polygon points="10,80 30,20 50,80 70,30 90,80" fill="#0B7546" opacity="0.95"/>
    <circle cx="50" cy="40" r="6" fill="#fff"/>
    <text x="50" y="96" textAnchor="middle" fontSize="10" fill="#0F172A">BolsaJá</text>
  </svg>
);

export const LogoEduTech = ({ className = "", title = "EduConnect Brasil" }) => (
  <svg className={className} viewBox="0 0 100 100" role="img" aria-label={title}>
    <title>{title}</title>
    <rect x="14" y="20" width="72" height="60" rx="8" fill="#fff" stroke="#7C3AED" strokeWidth="4"/>
    <path d="M30 40 H70" stroke="#7C3AED" strokeWidth="3" strokeLinecap="round"/>
    <circle cx="50" cy="60" r="6" fill="#7C3AED"/>
    <text x="50" y="90" textAnchor="middle" fontSize="9" fill="#0F172A">EduConnect</text>
  </svg>
);
