import { FuelType, VehicleCategory, VehicleSpecialty } from '../types/game';

interface Props {
  category: VehicleCategory;
  specialty?: VehicleSpecialty;
  catalogId?: string;
  fuelType?: FuelType;
  className?: string;
}

export function VehicleSilhouette({
  category,
  specialty,
  catalogId,
  fuelType,
  className = 'w-16 h-9',
}: Props) {
  const isThreeWheeler =
    catalogId === 'piaggio-ape-xtra' ||
    catalogId === 'mahindra-treo-zor' ||
    catalogId === 'euler-hiload-ev';
  const isEv = fuelType === 'ev' || specialty === 'ev_van';
  const resolvedSpecialty =
    specialty ??
    (category === 'bus'
      ? 'passenger'
      : category === 'rail'
      ? 'rail'
      : category === 'sea'
      ? 'sea'
      : category === 'air'
      ? 'air'
      : 'general');

  // 1. 3-Wheeler Auto Cargo (Piaggio Ape / Treo Zor / Euler HiLoad)
  if (category === 'mini' && isThreeWheeler) {
    const accent = isEv ? '#10B981' : '#F59E0B';
    return (
      <svg viewBox="0 0 88 44" fill="none" className={className} aria-hidden="true">
        {/* Rear cargo tray */}
        <rect x="8" y="13" width="38" height="19" rx="2" fill="#182336" stroke={accent} strokeWidth="1.5" />
        <line x1="21" y1="13" x2="21" y2="32" stroke="#334155" strokeWidth="1" />
        <line x1="34" y1="13" x2="34" y2="32" stroke="#334155" strokeWidth="1" />
        {/* Curved auto canopy cab */}
        <path
          d="M46 11H62C69 11 72 17 74 24L75 31H46V11Z"
          fill="#111B2B"
          stroke={accent}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M51 15H62C66 15 68 19 69 24H51V15Z" fill={isEv ? '#6EE7B7' : '#38BDF8'} fillOpacity="0.4" />
        {/* EV lightning emblem */}
        {isEv && <path d="M26 18L22 23H26L24 27L29 22H25L26 18Z" fill="#10B981" />}
        {/* Headlight */}
        <rect x="72" y="25" width="3.5" height="3" rx="0.8" fill="#FDE68A" />
        {/* Chassis & 3-wheeler wheels (rear + small steerable front) */}
        <rect x="6" y="30.5" width="68" height="2.8" rx="1" fill="#334155" />
        <circle cx="24" cy="34.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="24" cy="34.5" r="2" fill={accent} />
        <circle cx="68" cy="35" r="4.8" fill="#0B111A" stroke="#CBD5E1" strokeWidth="1.9" />
        <circle cx="68" cy="35" r="1.8" fill={accent} />
      </svg>
    );
  }

  // 2. Tanker Truck (Liquid Fuel / Chemicals)
  if (resolvedSpecialty === 'tanker') {
    return (
      <svg viewBox="0 0 118 46" fill="none" className={className} aria-hidden="true">
        {/* Cylindrical tank shell */}
        <rect x="6" y="9" width="66" height="21" rx="10.5" fill="#1B283C" stroke="#F97316" strokeWidth="1.6" />
        <ellipse cx="14" cy="19.5" rx="3" ry="9" fill="#0F172A" fillOpacity="0.35" />
        <line x1="28" y1="9.5" x2="28" y2="29.5" stroke="#475569" strokeWidth="1.1" />
        <line x1="50" y1="9.5" x2="50" y2="29.5" stroke="#475569" strokeWidth="1.1" />
        {/* Hazard stripe & top valves */}
        <rect x="20" y="6.5" width="6" height="2.5" rx="0.8" fill="#94A3B8" />
        <rect x="40" y="6.5" width="6" height="2.5" rx="0.8" fill="#94A3B8" />
        <rect x="57" y="6.5" width="6" height="2.5" rx="0.8" fill="#94A3B8" />
        <rect x="14" y="18" width="52" height="3" rx="1" fill="#F97316" fillOpacity="0.65" />
        {/* Cab */}
        <path d="M76 11H96L106 22V32H76V11Z" fill="#141F31" stroke="#CBD5E1" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M81 15H94L99 22H81V15Z" fill="#38BDF8" fillOpacity="0.45" />
        <rect x="4" y="30.5" width="104" height="3.2" rx="1" fill="#334155" />
        <circle cx="17" cy="36.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="30" cy="36.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="64" cy="36.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="95" cy="36.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="95" cy="36.5" r="2" fill="#F97316" />
      </svg>
    );
  }

  // 3. Flatbed Carrier (Steel Coils / Autos / Machinery)
  if (resolvedSpecialty === 'flatbed') {
    return (
      <svg viewBox="0 0 118 46" fill="none" className={className} aria-hidden="true">
        {/* Low-deck steel flatbed + cargo load (coils / crate) */}
        <rect x="6" y="25.5" width="68" height="4.5" rx="1" fill="#334155" stroke="#94A3B8" strokeWidth="1" />
        {/* Steel coils */}
        <circle cx="20" cy="19.5" r="6" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.6" />
        <circle cx="20" cy="19.5" r="2.2" fill="#0B111A" stroke="#94A3B8" strokeWidth="1" />
        <circle cx="34" cy="19.5" r="6" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.6" />
        <circle cx="34" cy="19.5" r="2.2" fill="#0B111A" stroke="#94A3B8" strokeWidth="1" />
        {/* Strap + machinery crate */}
        <rect x="44" y="14" width="24" height="11.5" rx="1.5" fill="#1F2B3F" stroke="#F59E0B" strokeWidth="1.4" />
        <line x1="44" y1="19.5" x2="68" y2="19.5" stroke="#F59E0B" strokeWidth="1" strokeDasharray="3 2" />
        {/* Cab */}
        <path d="M76 11H96L106 22V32H76V11Z" fill="#141F31" stroke="#CBD5E1" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M81 15H94L99 22H81V15Z" fill="#F59E0B" fillOpacity="0.4" />
        <rect x="4" y="30.5" width="104" height="3.2" rx="1" fill="#334155" />
        <circle cx="17" cy="36.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="30" cy="36.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="64" cy="36.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="95" cy="36.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="95" cy="36.5" r="2" fill="#F59E0B" />
      </svg>
    );
  }

  // 4. Reefer / Cold-Chain Insulated Truck
  if (resolvedSpecialty === 'reefer') {
    return (
      <svg viewBox="0 0 108 46" fill="none" className={className} aria-hidden="true">
        {/* Insulated white-blue cold box */}
        <rect x="6" y="7" width="60" height="24" rx="2.5" fill="#16293F" stroke="#38BDF8" strokeWidth="1.6" />
        {/* Front refrigeration condenser unit */}
        <rect x="60" y="9" width="7" height="9" rx="1" fill="#0EA5E9" fillOpacity="0.7" stroke="#BAE6FD" strokeWidth="0.9" />
        {/* Snowflake emblem */}
        <g stroke="#7DD3FC" strokeWidth="1.3" strokeLinecap="round">
          <line x1="33" y1="12" x2="33" y2="25" />
          <line x1="26.5" y1="18.5" x2="39.5" y2="18.5" />
          <line x1="28.5" y1="14" x2="37.5" y2="23" />
          <line x1="37.5" y1="14" x2="28.5" y2="23" />
        </g>
        {/* Cab */}
        <path d="M68 12H86L96 23V32H68V12Z" fill="#141F31" stroke="#CBD5E1" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M73 16H84L89 23H73V16Z" fill="#7DD3FC" fillOpacity="0.5" />
        <rect x="4" y="30.5" width="96" height="3.2" rx="1" fill="#334155" />
        <circle cx="22" cy="36.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="52" cy="36.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="84" cy="36.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="84" cy="36.5" r="2" fill="#38BDF8" />
      </svg>
    );
  }

  // 5. EV Cargo Van / EV Mini Truck
  if (isEv && (category === 'mini' || category === 'lcv')) {
    return (
      <svg viewBox="0 0 96 44" fill="none" className={className} aria-hidden="true">
        <rect x="6" y="10" width="52" height="22" rx="3" fill="#0F2625" stroke="#10B981" strokeWidth="1.6" />
        <path d="M58 14H74L84 24V32H58V14Z" fill="#0F222A" stroke="#6EE7B7" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M62 17H72L78 24H62V17Z" fill="#6EE7B7" fillOpacity="0.45" />
        {/* Lightning bolt badge */}
        <path d="M32 14L25 22H31L28 28L38 20H32L32 14Z" fill="#34D399" />
        <rect x="4" y="31" width="84" height="3" rx="1" fill="#334155" />
        <circle cx="22" cy="35.5" r="5.8" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="22" cy="35.5" r="2" fill="#10B981" />
        <circle cx="71" cy="35.5" r="5.8" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="71" cy="35.5" r="2" fill="#10B981" />
      </svg>
    );
  }

  // 6. Standard Mini Pickup / Chota Hathi
  if (category === 'mini') {
    return (
      <svg viewBox="0 0 88 42" fill="none" className={className} aria-hidden="true">
        <rect x="6" y="13" width="38" height="19" rx="2.5" fill="#1F2B3F" stroke="#F59E0B" strokeWidth="1.5" />
        <path d="M44 16H60L70 25V32H44V16Z" fill="#172133" stroke="#94A3B8" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M49 19H58.5L64.5 25H49V19Z" fill="#38BDF8" fillOpacity="0.45" />
        <rect x="4" y="30" width="72" height="3" rx="1" fill="#334155" />
        <circle cx="21" cy="34.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="21" cy="34.5" r="2" fill="#F59E0B" />
        <circle cx="59" cy="34.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="59" cy="34.5" r="2" fill="#F59E0B" />
      </svg>
    );
  }

  // 7. Standard LCV / Medium Box Truck
  if (category === 'lcv') {
    return (
      <svg viewBox="0 0 96 44" fill="none" className={className} aria-hidden="true">
        <rect x="6" y="8" width="52" height="24" rx="2.5" fill="#1F2B3F" stroke="#38BDF8" strokeWidth="1.5" />
        <path d="M58 14H74L84 24V32H58V14Z" fill="#172133" stroke="#94A3B8" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M62 17H72L78 24H62V17Z" fill="#38BDF8" fillOpacity="0.45" />
        <line x1="20" y1="8" x2="20" y2="32" stroke="#334155" strokeWidth="1" />
        <line x1="36" y1="8" x2="36" y2="32" stroke="#334155" strokeWidth="1" />
        <rect x="4" y="31" width="84" height="3" rx="1" fill="#334155" />
        <circle cx="22" cy="35.5" r="6" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="22" cy="35.5" r="2" fill="#38BDF8" />
        <circle cx="71" cy="35.5" r="6" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="71" cy="35.5" r="2" fill="#38BDF8" />
      </svg>
    );
  }

  // 8. Heavy Multi-Axle Container Truck
  if (category === 'heavy') {
    return (
      <svg viewBox="0 0 116 46" fill="none" className={className} aria-hidden="true">
        <rect x="5" y="7" width="68" height="25" rx="2" fill="#1F2B3F" stroke="#F59E0B" strokeWidth="1.5" />
        <line x1="21" y1="7" x2="21" y2="32" stroke="#334155" strokeWidth="1" />
        <line x1="37" y1="7" x2="37" y2="32" stroke="#334155" strokeWidth="1" />
        <line x1="53" y1="7" x2="53" y2="32" stroke="#334155" strokeWidth="1" />
        <path d="M76 11H96L106 22V32H76V11Z" fill="#172133" stroke="#CBD5E1" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M81 15H94L99 22H81V15Z" fill="#F59E0B" fillOpacity="0.4" />
        <rect x="4" y="31" width="106" height="3.5" rx="1" fill="#334155" />
        <circle cx="17" cy="37" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="30" cy="37" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="64" cy="37" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="95" cy="37" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="95" cy="37" r="2" fill="#F59E0B" />
      </svg>
    );
  }

  // 9. Rail Freight Rake
  if (category === 'rail') {
    return (
      <svg viewBox="0 0 118 46" fill="none" className={className} aria-hidden="true">
        <line x1="2" y1="38.5" x2="116" y2="38.5" stroke="#475569" strokeWidth="2" />
        <path d="M84 12L89 5H99L94 12" stroke="#A78BFA" strokeWidth="1.3" strokeLinejoin="round" />
        <rect x="6" y="13" width="54" height="19" rx="2" fill="#1F2B3F" stroke="#A78BFA" strokeWidth="1.5" />
        <line x1="24" y1="13" x2="24" y2="32" stroke="#334155" strokeWidth="1" />
        <line x1="42" y1="13" x2="42" y2="32" stroke="#334155" strokeWidth="1" />
        <rect x="60" y="27" width="8" height="3" fill="#475569" />
        <path d="M68 12H101L111 22V32H68V12Z" fill="#172133" stroke="#A78BFA" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M89 15.5H99L105 22H89V15.5Z" fill="#C4B5FD" fillOpacity="0.45" />
        <rect x="74" y="24" width="29" height="2.2" rx="1" fill="#A78BFA" fillOpacity="0.7" />
        <circle cx="17" cy="35" r="3.6" fill="#0B111A" stroke="#CBD5E1" strokeWidth="1.6" />
        <circle cx="26" cy="35" r="3.6" fill="#0B111A" stroke="#CBD5E1" strokeWidth="1.6" />
        <circle cx="48" cy="35" r="3.6" fill="#0B111A" stroke="#CBD5E1" strokeWidth="1.6" />
        <circle cx="78" cy="35" r="3.8" fill="#0B111A" stroke="#A78BFA" strokeWidth="1.7" />
        <circle cx="99" cy="35" r="3.8" fill="#0B111A" stroke="#A78BFA" strokeWidth="1.7" />
      </svg>
    );
  }

  // 10. Cargo Ship / Container Vessel
  if (category === 'sea') {
    return (
      <svg viewBox="0 0 118 46" fill="none" className={className} aria-hidden="true">
        <rect x="14" y="13" width="19" height="9" rx="1" fill="#1E293B" stroke="#22D3EE" strokeWidth="1.2" />
        <rect x="35" y="13" width="19" height="9" rx="1" fill="#1F2B3F" stroke="#F59E0B" strokeWidth="1.2" />
        <rect x="56" y="13" width="19" height="9" rx="1" fill="#1E293B" stroke="#10B981" strokeWidth="1.2" />
        <rect x="24" y="22" width="19" height="4" rx="0.8" fill="#0E7490" />
        <rect x="45" y="22" width="19" height="4" rx="0.8" fill="#334155" />
        <path d="M80 9H96V26H80V9Z" fill="#172133" stroke="#CBD5E1" strokeWidth="1.4" />
        <rect x="83" y="12" width="10" height="4.5" rx="0.8" fill="#22D3EE" fillOpacity="0.45" />
        <rect x="86" y="4" width="4" height="5" fill="#475569" />
        <path d="M7 26H111L103 36H14L7 26Z" fill="#162235" stroke="#22D3EE" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M4 39.5C14 37.5 22 41.5 32 39.5C42 37.5 50 41.5 60 39.5C70 37.5 78 41.5 88 39.5C98 37.5 106 41.5 114 39.5" stroke="#22D3EE" strokeWidth="1.2" strokeOpacity="0.55" strokeLinecap="round" />
      </svg>
    );
  }

  // 11. Cargo Freighter Plane
  if (category === 'air') {
    return (
      <svg viewBox="0 0 118 46" fill="none" className={className} aria-hidden="true">
        <path d="M12 22L6 8H17L26 22H12Z" fill="#172133" stroke="#38BDF8" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M11 22H88C98 22 108 24.5 111 27.5C108 30.5 98 32 88 32H18C13 32 10 29 10 26L11 22Z" fill="#162235" stroke="#38BDF8" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M93 24H101C103 24.6 105 25.8 106 27H93V24Z" fill="#BAE6FD" fillOpacity="0.6" />
        <rect x="38" y="24" width="32" height="2" rx="1" fill="#38BDF8" fillOpacity="0.6" />
        <path d="M48 28L36 40H48L66 28H48Z" fill="#1E293B" stroke="#CBD5E1" strokeWidth="1.4" strokeLinejoin="round" />
        <ellipse cx="61" cy="34" rx="7" ry="3" fill="#0B111A" stroke="#38BDF8" strokeWidth="1.3" />
      </svg>
    );
  }

  // 12. Intercity AC Sleeper / Electric Coach Bus
  const busColor = isEv ? '#34D399' : '#10B981';
  return (
    <svg viewBox="0 0 114 44" fill="none" className={className} aria-hidden="true">
      {/* Roof AC pod */}
      <rect x="30" y="5" width="36" height="3.2" rx="1.4" fill="#334155" stroke={busColor} strokeWidth="0.9" />
      {/* Body */}
      <rect x="5" y="8.5" width="99" height="24.5" rx="5" fill="#14232E" stroke={busColor} strokeWidth="1.6" />
      {/* Panoramic sleeper windows */}
      <rect x="12" y="13" width="15" height="9" rx="1.5" fill="#38BDF8" fillOpacity="0.4" />
      <rect x="30" y="13" width="15" height="9" rx="1.5" fill="#38BDF8" fillOpacity="0.4" />
      <rect x="48" y="13" width="15" height="9" rx="1.5" fill="#38BDF8" fillOpacity="0.4" />
      <rect x="66" y="13" width="15" height="9" rx="1.5" fill="#38BDF8" fillOpacity="0.4" />
      <path d="M84 13H99C100.5 13 102 15 102 17V22H84V13Z" fill={busColor} fillOpacity="0.38" />
      {/* Livery stripe */}
      <line x1="12" y1="26.5" x2="97" y2="26.5" stroke={busColor} strokeWidth="1.3" strokeOpacity="0.75" />
      {isEv && <path d="M22 25L19 28H22L20.5 31L24.5 27.5H21.5L22 25Z" fill="#34D399" />}
      {/* Wheels */}
      <circle cx="24" cy="35.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
      <circle cx="24" cy="35.5" r="2" fill={busColor} />
      <circle cx="77" cy="35.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
      <circle cx="89" cy="35.5" r="5.5" fill="#0B111A" stroke="#CBD5E1" strokeWidth="2" />
      <circle cx="89" cy="35.5" r="2" fill={busColor} />
    </svg>
  );
}
