import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight } from 'lucide-react';

export default function BackBar({ breadcrumbs = [], fallbackTo = '/dashboard' }) {
  const navigate = useNavigate();

  function handleBack() {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(fallbackTo);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
      <div className="flex items-center gap-3 flex-wrap">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:border-blue-300 hover:text-[#2563EB] hover:-translate-y-0.5 transition shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-[#475569]">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={crumb.label}>
                {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400" />}
                {crumb.to && !isLast ? (
                  <Link
                    to={crumb.to}
                    className="px-2 py-0.5 rounded-md hover:bg-blue-50 hover:text-[#2563EB] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="px-2 py-0.5 font-semibold text-[#0F172A]">{crumb.label}</span>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
