// Proxy route safety scoring based on area characteristics and time of day

const AREA_RISK_PROFILES = {
  indiranagar: { baseScore: 86, lighting: 'Good', traffic: 'Moderate', note: 'Well-lit commercial & residential roads.' },
  koramangala: { baseScore: 84, lighting: 'Good', traffic: 'High', note: 'Busy dining hubs with active CCTV coverage.' },
  'mg road': { baseScore: 85, lighting: 'Good', traffic: 'High', note: 'High footfall and police patrolling corridors.' },
  jayanagar: { baseScore: 88, lighting: 'Good', traffic: 'Moderate', note: 'Calm residential grid with good street lighting.' },
  whitefield: { baseScore: 72, lighting: 'Mixed', traffic: 'High', note: 'Long arterial stretches with sparser lighting near tech park exits.' },
  'electronic city': { baseScore: 66, lighting: 'Patchy', traffic: 'Moderate', note: 'Isolated service roads late at night near flyovers.' },
  hebbal: { baseScore: 70, lighting: 'Mixed', traffic: 'High', note: 'Highway junctions and fast-moving night traffic.' },
  marathahalli: { baseScore: 68, lighting: 'Mixed', traffic: 'High', note: 'Congested outer ring road; caution on inner shortcuts.' },
  yelhanka: { baseScore: 69, lighting: 'Mixed', traffic: 'Moderate', note: 'Long stretches between residential pockets after 9 PM.' },
  andheri: { baseScore: 80, lighting: 'Good', traffic: 'High', note: 'Active metro/station zone; watch out for dense traffic.' },
  bandra: { baseScore: 86, lighting: 'Good', traffic: 'High', note: 'Well-lit neighborhoods and steady pedestrian activity.' },
  kurla: { baseScore: 64, lighting: 'Patchy', traffic: 'High', note: 'Stay on main roads during late hours.' },
  'connaught place': { baseScore: 85, lighting: 'Good', traffic: 'High', note: 'Central area with strong police presence.' },
  noida: { baseScore: 67, lighting: 'Mixed', traffic: 'Moderate', note: 'Wide sector roads can feel empty after 10 PM.' },
  gurgaon: { baseScore: 71, lighting: 'Mixed', traffic: 'High', note: 'Prefer main expressway routes over dimly lit lanes at night.' },
  hyderabad: { baseScore: 79, lighting: 'Good', traffic: 'Moderate', note: 'Main IT/central corridors are generally well-lit.' },
  gachibowli: { baseScore: 76, lighting: 'Mixed', traffic: 'Moderate', note: 'Quieter stretches beyond the main junction after 10 PM.' },
};

const TIME_MODIFIERS = {
  Morning: { delta: 8, label: 'Daylight (6 AM – 12 PM)' },
  Afternoon: { delta: 6, label: 'Daylight (12 PM – 5 PM)' },
  Evening: { delta: -4, label: 'Peak Dusk (5 PM – 9 PM)' },
  Night: { delta: -22, label: 'Late Night (9 PM – 6 AM)' },
};

export function inferTimeOfDay(dateInput = null) {
  const hour = dateInput ? new Date(dateInput).getHours() : new Date().getHours();
  if (hour >= 6 && hour < 12) return 'Morning';
  if (hour >= 12 && hour < 17) return 'Afternoon';
  if (hour >= 17 && hour < 21) return 'Evening';
  return 'Night';
}

export function calculateRouteSafety(area = '', timeOfDay = null) {
  const resolvedTime = TIME_MODIFIERS[timeOfDay] ? timeOfDay : inferTimeOfDay();
  const normalizedArea = String(area || '').trim().toLowerCase();

  let profile = {
    baseScore: 75,
    lighting: 'Mixed',
    traffic: 'Moderate',
    note: 'Proxy estimate based on general urban zone lighting and shift time.',
  };
  let matchedZone = null;

  for (const [zone, data] of Object.entries(AREA_RISK_PROFILES)) {
    if (normalizedArea.includes(zone)) {
      profile = data;
      matchedZone = zone.replace(/\b\w/g, (c) => c.toUpperCase());
      break;
    }
  }

  const timeInfo = TIME_MODIFIERS[resolvedTime];
  const rawScore = profile.baseScore + timeInfo.delta;
  const score = Math.max(25, Math.min(98, Math.round(rawScore)));

  let riskLevel = 'Low';
  if (score < 55) riskLevel = 'High';
  else if (score < 75) riskLevel = 'Moderate';

  const tips = [];
  if (resolvedTime === 'Night') {
    tips.push('Share your live location with a trusted contact before starting the trip.');
    tips.push('Stick to well-lit main roads even if shortcuts look 2 minutes faster.');
  } else if (resolvedTime === 'Evening') {
    tips.push('Expect peak-hour traffic; avoid rushing through busy junctions.');
  }
  if (riskLevel === 'High') {
    tips.push('Keep the "I Feel Unsafe" button handy and verify pickup/drop details before moving.');
  } else if (riskLevel === 'Moderate') {
    tips.push('Keep your phone charged above 30% and stay aware at quieter stops.');
  } else {
    tips.push('Conditions look favorable. Keep standard road safety precautions.');
  }

  return {
    area: area || matchedZone || 'General Area',
    matchedZone,
    timeOfDay: resolvedTime,
    timeWindow: timeInfo.label,
    score,
    riskLevel,
    lighting: profile.lighting,
    traffic: profile.traffic,
    summary: profile.note,
    tips,
    dataSource: 'Proxy Area & Shift Safety Dataset',
  };
}
