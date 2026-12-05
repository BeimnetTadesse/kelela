import type { Category } from '../api/services'

// Decorative line icons for the service pages. The words beside each icon carry the meaning.
const PATHS = {
  all: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  osc: 'M4 21V6l8-3 8 3v15M3 21h18M12 8v6M9 11h6M10 21v-3h4v3',
  health_facility: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  police_unit: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM12 8.5l1.2 2.5 2.7.3-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.3z',
  legal_aid: 'M12 4v16M8 20h8M6 8h12M6 8l-3 6a3 3 0 0 0 6 0zM18 8l-3 6a3 3 0 0 0 6 0z',
  counselling: 'M4 4h12v9H8l-4 3zM16 9h4v11l-4-3H9v-4',
  shelter: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',
  child_protection: 'M12 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM7 22l2-7-3-4 4-1h4l4 1-3 4 2 7M12 16v6',
  disability_support: 'M12 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM10 8v7h6l3 5M10 11h5M7.5 12a6 6 0 1 0 7.5 8.5',
  anti_trafficking: 'M10 13a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5M14 11a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5',
  online_abuse: 'M3 4h18v12H3zM8 21h8M12 16v5M12 7.5v3M12 13v.5',
  access: 'M5 21V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v17M3 21h18M12.5 12v.5',
  cost: 'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 9v.5M18 14.5v.5',
  hours: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  languages: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18z',
  accessibility: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM7 9.5l5 1 5-1M12 10.5V14l-2 4M12 14l2 4M12 7v.5',
  contact: 'M4 5h16v14H4zM4 7l8 6 8-6',
  area: 'M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  regions: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z',
  check: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5',
  offers: 'M20 6L9 17l-5-5',
  serves: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M18 14.5a7 7 0 0 1 4 6.5',
  send: 'M21 3L3 11l7 3 3 7zM10 14l5-5',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
} satisfies Record<Category | string, string>

export type IconName = keyof typeof PATHS

export default function ServiceIcon({ name, size = 20, className = '' }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`}>
      <path d={PATHS[name]} />
    </svg>
  )
}
