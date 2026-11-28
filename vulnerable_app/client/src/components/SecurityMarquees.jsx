import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Award,
  Lock,
  CheckCircle2,
  FileCheck2,
  Shield,
  Server,
  ArrowRight,
  Search,
  ShieldAlert
} from 'lucide-react';

const TICKER_ITEMS = [
  'ZERO-TRUST RBAC ACTIVE',
  '99.98% PORTAL UPTIME',
  'REAL-TIME THREAT TELEMETRY',
  'ISO 27001 & SOC2 TYPE II COMPLIANT',
  '24/7 CONTINUOUS ENDPOINT MONITORING'
];

const COMPLIANCE_BADGES = [
  { label: 'ISO 27001 CERTIFIED', icon: ShieldCheck },
  { label: 'SOC 2 TYPE II', icon: Award },
  { label: 'OWASP ASVS VERIFIED', icon: Shield },
  { label: 'GDPR COMPLIANT', icon: Lock },
  { label: 'CREST ACCREDITED', icon: CheckCircle2 },
  { label: 'NIST CSF ALIGNED', icon: FileCheck2 },
  { label: 'CIS BENCHMARK', icon: Server }
];

export function LiveSecurityTicker() {
  const repeated = [...TICKER_ITEMS, ...TICKER_ITEMS];
  return (
    <div className="w-full overflow-hidden bg-[#0B132B] border-b border-emerald-500/20 text-xs font-mono text-slate-200 py-2">
      <div className="marquee-wrapper overflow-hidden w-full">
        <div className="marquee-track flex items-center gap-8 px-4">
          {repeated.map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span>{item}</span>
              <span className="text-slate-600 pl-4">&bull;</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ComplianceMarquee() {
  const repeated = [...COMPLIANCE_BADGES, ...COMPLIANCE_BADGES];
  return (
    <div className="w-full overflow-hidden bg-white border-t border-[#E2E8F0] py-3.5">
      <div className="marquee-wrapper overflow-hidden w-full">
        <div className="marquee-track flex items-center gap-6 px-4">
          {repeated.map((badge, idx) => {
            const Icon = badge.icon;
            return (
              <div
                key={idx}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-mono font-semibold text-[#0F172A] whitespace-nowrap shrink-0 shadow-2xs"
              >
                <Icon className="h-3.5 w-3.5 text-[#2563EB] shrink-0" />
                <span>{badge.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function EnterpriseCtaBanner() {
  return (
    <section className="w-full overflow-hidden bg-gradient-to-r from-[#D99B26] via-[#EAB308] to-[#D99B26] border-t border-amber-600/20">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-mono uppercase tracking-wider text-slate-900/80 font-semibold">
            AegisCorp Enterprise Governance
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-950">
            Need elevated administrative governance or security audit logs?
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B132B] hover:bg-slate-900 hover:-translate-y-0.5 text-sm font-semibold text-white transition shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 whitespace-nowrap"
          >
            <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0" />
            <span>Open Admin Console</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>
          <Link
            to="/search"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 hover:-translate-y-0.5 text-sm font-semibold text-slate-950 border border-slate-900/15 transition shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 whitespace-nowrap"
          >
            <Search className="h-4 w-4 text-[#2563EB] shrink-0" />
            <span>Run Directory Search</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
