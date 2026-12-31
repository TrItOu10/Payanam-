import { VehicleCategory } from '../types/game';

interface Props {
  category: VehicleCategory;
  className?: string;
}

export function VehicleSilhouette({ category, className = 'w-14 h-8' }: Props) {
  if (category === 'mini') {
    return (
      <svg viewBox="0 0 80 42" fill="none" className={className} aria-hidden="true">
        <rect x="6" y="13" width="38" height="19" rx="2.5" fill="#1F2B3F" stroke="#F59E0B" strokeWidth="1.5" />
        <path d="M44 17H58L66 25V32H44V17Z" fill="#172133" stroke="#94A3B8" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M48 20H56.5L61.5 25H48V20Z" fill="#38BDF8" fillOpacity="0.45" />
        <rect x="4" y="30" width="66" height="3" rx="1" fill="#334155" />
        <circle cx="20" cy="34" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="20" cy="34" r="2" fill="#F59E0B" />
        <circle cx="56" cy="34" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="56" cy="34" r="2" fill="#F59E0B" />
      </svg>
    );
  }
  if (category === 'lcv') {
    return (
      <svg viewBox="0 0 92 44" fill="none" className={className} aria-hidden="true">
        <rect x="6" y="8" width="50" height="24" rx="2.5" fill="#1F2B3F" stroke="#38BDF8" strokeWidth="1.5" />
        <path d="M56 15H72L82 24V32H56V15Z" fill="#172133" stroke="#94A3B8" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M60 18H70L76 24H60V18Z" fill="#38BDF8" fillOpacity="0.45" />
        <line x1="18" y1="8" x2="18" y2="32" stroke="#334155" strokeWidth="1" />
        <line x1="34" y1="8" x2="34" y2="32" stroke="#334155" strokeWidth="1" />
        <rect x="4" y="31" width="81" height="3" rx="1" fill="#334155" />
        <circle cx="22" cy="35.5" r="6" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="22" cy="35.5" r="2" fill="#38BDF8" />
        <circle cx="69" cy="35.5" r="6" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="69" cy="35.5" r="2" fill="#38BDF8" />
      </svg>
    );
  }
  if (category === 'heavy') {
    return (
      <svg viewBox="0 0 112 46" fill="none" className={className} aria-hidden="true">
        <rect x="5" y="7" width="66" height="25" rx="2" fill="#1F2B3F" stroke="#F59E0B" strokeWidth="1.5" />
        <line x1="21" y1="7" x2="21" y2="32" stroke="#334155" strokeWidth="1" />
        <line x1="37" y1="7" x2="37" y2="32" stroke="#334155" strokeWidth="1" />
        <line x1="53" y1="7" x2="53" y2="32" stroke="#334155" strokeWidth="1" />
        <path d="M74 11H94L103 22V32H74V11Z" fill="#172133" stroke="#CBD5E1" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M79 15H92L97 22H79V15Z" fill="#F59E0B" fillOpacity="0.4" />
        <rect x="4" y="31" width="102" height="3.5" rx="1" fill="#334155" />
        <circle cx="17" cy="37" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="30" cy="37" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="62" cy="37" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="92" cy="37" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="92" cy="37" r="2" fill="#F59E0B" />
      </svg>
    );
  }
  if (category === 'rail') {
    return (
      <svg viewBox="0 0 118 46" fill="none" className={className} aria-hidden="true">
        <line x1="2" y1="38.5" x2="116" y2="38.5" stroke="#475569" strokeWidth="2" />
        {/* Pantograph */}
        <path d="M84 12L89 5H99L94 12" stroke="#A78BFA" strokeWidth="1.3" strokeLinejoin="round" />
        {/* Freight container wagon */}
        <rect x="6" y="13" width="54" height="19" rx="2" fill="#1F2B3F" stroke="#A78BFA" strokeWidth="1.5" />
        <line x1="24" y1="13" x2="24" y2="32" stroke="#334155" strokeWidth="1" />
        <line x1="42" y1="13" x2="42" y2="32" stroke="#334155" strokeWidth="1" />
        <rect x="60" y="27" width="8" height="3" fill="#475569" />
        {/* Electric locomotive */}
        <path d="M68 12H101L111 22V32H68V12Z" fill="#172133" stroke="#A78BFA" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M89 15.5H99L105 22H89V15.5Z" fill="#C4B5FD" fillOpacity="0.45" />
        <rect x="74" y="24" width="29" height="2.2" rx="1" fill="#A78BFA" fillOpacity="0.7" />
        {/* Bogies */}
        <circle cx="17" cy="35" r="3.6" fill="#0B111A" stroke="#CBD5E1" strokeWidth="1.6" />
        <circle cx="26" cy="35" r="3.6" fill="#0B111A" stroke="#CBD5E1" strokeWidth="1.6" />
        <circle cx="48" cy="35" r="3.6" fill="#0B111A" stroke="#CBD5E1" strokeWidth="1.6" />
        <circle cx="78" cy="35" r="3.8" fill="#0B111A" stroke="#A78BFA" strokeWidth="1.7" />
        <circle cx="99" cy="35" r="3.8" fill="#0B111A" stroke="#A78BFA" strokeWidth="1.7" />
      </svg>
    );
  }
  if (category === 'sea') {
    return (
      <svg viewBox="0 0 118 46" fill="none" className={className} aria-hidden="true">
        {/* Stacked containers */}
        <rect x="14" y="13" width="19" height="9" rx="1" fill="#1E293B" stroke="#22D3EE" strokeWidth="1.2" />
        <rect x="35" y="13" width="19" height="9" rx="1" fill="#1F2B3F" stroke="#F59E0B" strokeWidth="1.2" />
        <rect x="56" y="13" width="19" height="9" rx="1" fill="#1E293B" stroke="#10B981" strokeWidth="1.2" />
        <rect x="24" y="22" width="19" height="4" rx="0.8" fill="#0E7490" />
        <rect x="45" y="22" width="19" height="4" rx="0.8" fill="#334155" />
        {/* Bridge superstructure */}
        <path d="M80 9H96V26H80V9Z" fill="#172133" stroke="#CBD5E1" strokeWidth="1.4" />
        <rect x="83" y="12" width="10" height="4.5" rx="0.8" fill="#22D3EE" fillOpacity="0.45" />
        <rect x="86" y="4" width="4" height="5" fill="#475569" />
        {/* Hull */}
        <path d="M7 26H111L103 36H14L7 26Z" fill="#162235" stroke="#22D3EE" strokeWidth="1.6" strokeLinejoin="round" />
        {/* Waterline */}
        <path d="M4 39.5C14 37.5 22 41.5 32 39.5C42 37.5 50 41.5 60 39.5C70 37.5 78 41.5 88 39.5C98 37.5 106 41.5 114 39.5" stroke="#22D3EE" strokeWidth="1.2" strokeOpacity="0.55" strokeLinecap="round" />
      </svg>
    );
  }
  if (category === 'air') {
    return (
      <svg viewBox="0 0 118 46" fill="none" className={className} aria-hidden="true">
        {/* Tail fin */}
        <path d="M12 22L6 8H17L26 22H12Z" fill="#172133" stroke="#38BDF8" strokeWidth="1.4" strokeLinejoin="round" />
        {/* Fuselage */}
        <path d="M11 22H88C98 22 108 24.5 111 27.5C108 30.5 98 32 88 32H18C13 32 10 29 10 26L11 22Z" fill="#162235" stroke="#38BDF8" strokeWidth="1.6" strokeLinejoin="round" />
        {/* Cockpit window */}
        <path d="M93 24H101C103 24.6 105 25.8 106 27H93V24Z" fill="#BAE6FD" fillOpacity="0.6" />
        {/* Cargo door stripe */}
        <rect x="38" y="24" width="32" height="2" rx="1" fill="#38BDF8" fillOpacity="0.6" />
        {/* Main wing & engine */}
        <path d="M48 28L36 40H48L66 28H48Z" fill="#1E293B" stroke="#CBD5E1" strokeWidth="1.4" strokeLinejoin="round" />
        <ellipse cx="61" cy="34" rx="7" ry="3" fill="#0B111A" stroke="#38BDF8" strokeWidth="1.3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 112 44" fill="none" className={className} aria-hidden="true">
      <rect x="5" y="8" width="98" height="25" rx="5" fill="#172133" stroke="#10B981" strokeWidth="1.5" />
      <rect x="12" y="13" width="15" height="9" rx="1.5" fill="#38BDF8" fillOpacity="0.38" />
      <rect x="30" y="13" width="15" height="9" rx="1.5" fill="#38BDF8" fillOpacity="0.38" />
      <rect x="48" y="13" width="15" height="9" rx="1.5" fill="#38BDF8" fillOpacity="0.38" />
      <rect x="66" y="13" width="15" height="9" rx="1.5" fill="#38BDF8" fillOpacity="0.38" />
      <path d="M84 13H98C99.5 13 101 15 101 17V22H84V13Z" fill="#10B981" fillOpacity="0.35" />
      <line x1="12" y1="26.5" x2="96" y2="26.5" stroke="#10B981" strokeWidth="1.2" strokeOpacity="0.7" />
      <circle cx="24" cy="35.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
      <circle cx="24" cy="35.5" r="2" fill="#10B981" />
      <circle cx="76" cy="35.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
      <circle cx="88" cy="35.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
      <circle cx="88" cy="35.5" r="2" fill="#10B981" />
    </svg>
  );
}
