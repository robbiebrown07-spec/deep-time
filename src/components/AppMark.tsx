import React from 'react';
import { DominantIconId } from '../types';

export const AppMark: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className="app-mark"
  >
    <circle
      cx="16"
      cy="16"
      r="13"
      stroke="#e6b96a"
      strokeWidth="1.6"
      strokeDasharray="60 22"
      strokeLinecap="round"
    />
    <circle
      cx="16"
      cy="16"
      r="8"
      stroke="#58c4a8"
      strokeWidth="1.7"
      strokeDasharray="36 14"
      strokeLinecap="round"
    />
    <circle cx="16" cy="16" r="3" fill="#eb8a5a" />
  </svg>
);

export const DominantIcon: React.FC<{ icon: DominantIconId; color: string }> = ({ icon, color }) => {
  const common = {
    width: 24,
    height: 24,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  switch (icon) {
    case 'singularity':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="2.5" fill={color} />
          <path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.8M16.2 16.2L19 19M19 5l-2.8 2.8M7.8 16.2L5 19" />
        </svg>
      );
    case 'plasma':
      return (
        <svg {...common}>
          <path d="M3 10c2.5-3 5.5-3 8 0s5.5 3 8 0" />
          <path d="M3 15c2.5-3 5.5-3 8 0s5.5 3 8 0" opacity="0.65" />
          <circle cx="7" cy="7" r="1" fill={color} />
          <circle cx="17" cy="18" r="1" fill={color} />
        </svg>
      );
    case 'first-star':
      return (
        <svg {...common}>
          <path d="M12 2.5L14.2 9.8L21.5 12L14.2 14.2L12 21.5L9.8 14.2L2.5 12L9.8 9.8Z" />
        </svg>
      );
    case 'galaxy':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="2" fill={color} />
          <path d="M12 10c2.5-3.5 7-2.5 7.5 1.5C20 15.5 15.5 19 11 18" />
          <path d="M12 14c-2.5 3.5-7 2.5-7.5-1.5C4 8.5 8.5 5 13 6" />
        </svg>
      );
    case 'solar-system':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" fill={color} />
          <ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-22 12 12)" />
          <circle cx="19.5" cy="9.2" r="1.4" fill={color} />
        </svg>
      );
    case 'cosmos':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" strokeDasharray="3 3" opacity="0.55" />
          <circle cx="12" cy="12" r="2.2" fill={color} />
          <circle cx="7" cy="8" r="1.1" fill={color} />
          <circle cx="17" cy="15.5" r="1.1" fill={color} />
          <circle cx="16.5" cy="7.5" r="0.9" fill={color} />
        </svg>
      );
    case 'volcano':
      return (
        <svg {...common}>
          <path d="M3 19l6-11h6l6 11H3z" />
          <path d="M10 8c0-2 1-3 2-4 1 1 2 2 2 4" />
          <path d="M12 11v4" />
        </svg>
      );
    case 'microbe':
      return (
        <svg {...common}>
          <rect x="5" y="8" width="14" height="8" rx="4" />
          <circle cx="9.5" cy="12" r="1.3" fill={color} />
          <path d="M19 12c1.5 0 2 1.2 3 1.2" />
          <path d="M5 12c-1.5 0-2-1.2-3-1.2" />
        </svg>
      );
    case 'cyanobacteria':
      return (
        <svg {...common}>
          <circle cx="7" cy="12" r="2.5" />
          <circle cx="12" cy="12" r="2.5" />
          <circle cx="17" cy="12" r="2.5" />
          <path d="M12 4v2.5M7 5.5l1.2 1.8M17 5.5l-1.2 1.8" />
        </svg>
      );
    case 'eukaryote':
      return (
        <svg {...common}>
          <path d="M12 4c5 0 8 3.2 8 8s-3.5 8-8.2 8C6.8 20 4 16.5 4 12S7 4 12 4z" />
          <circle cx="11" cy="11.5" r="2.8" />
          <ellipse cx="15.5" cy="15" rx="1.6" ry="0.9" transform="rotate(-30 15.5 15)" />
        </svg>
      );
    case 'ice':
      return (
        <svg {...common}>
          <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" />
          <path d="M9.5 5.5L12 7l2.5-1.5M9.5 18.5L12 17l2.5 1.5" />
        </svg>
      );
    case 'trilobite':
      return (
        <svg {...common}>
          <ellipse cx="12" cy="12.5" rx="6" ry="7.5" />
          <path d="M12 5v15M6.5 10.5h11M6.5 14h11M8.5 6.5C8 4.8 7 4 6 3.5M15.5 6.5c.5-1.7 1.5-2.5 2.5-3" />
        </svg>
      );
    case 'fern-amphibian':
      return (
        <svg {...common}>
          <path d="M12 20V5" />
          <path d="M12 16c-3.5 0-5.5-1.8-6.5-4" />
          <path d="M12 16c3.5 0 5.5-1.8 6.5-4" />
          <path d="M12 11.5c-2.8 0-4.4-1.4-5.2-3.2" />
          <path d="M12 11.5c2.8 0 4.4-1.4 5.2-3.2" />
        </svg>
      );
    case 'dinosaur':
      return (
        <svg {...common}>
          <path d="M4 18c2.5 0 4.2-1 5.5-3.2 1.2-2 2.2-5.5 3.6-8.2.8-1.5 2.2-2.1 3.7-1.6l1.7.7-1.2 1.8h-2c-.6 2.8-.6 6.2.8 8.3.9 1.3 2.2 1.7 3.9 1.7" />
          <path d="M11 16v3.5M15 16.5v3" />
        </svg>
      );
    case 'asteroid':
      return (
        <svg {...common}>
          <circle cx="15" cy="15" r="4.5" />
          <path d="M4 4l6.5 6.5M8 3.5l4 4M3.5 8l4 4" />
        </svg>
      );
    case 'mammal':
      return (
        <svg {...common}>
          <path d="M5 17v-5c0-3.2 2.6-5.5 6-5.5h4.2c2.2 0 3.8 1.6 3.8 3.7V17" />
          <path d="M15.5 6.5l1.5-2.5M8 17v-3.5M16 17v-3.5M5 13c-1.5 0-2 1.5-2 2.5" />
        </svg>
      );
    case 'early-human':
      return (
        <svg {...common}>
          <circle cx="12" cy="5.5" r="2.2" />
          <path d="M12 8.2v6M8.5 10.5l3.5-1.2 3.5 1.2M12 14.2l-2.8 6.3M12 14.2l2.8 6.3" />
        </svg>
      );
    case 'migration':
      return (
        <svg {...common}>
          <path d="M3.5 17c3-5.5 7-8.5 12-9.5L20 6.5" />
          <path d="M16.5 4.8L20 6.5l-2.3 3.2" />
          <circle cx="4.5" cy="16.5" r="1.5" fill={color} />
        </svg>
      );
    case 'campfire':
      return (
        <svg {...common}>
          <path d="M12 3.5c2.2 2.8 4 5.2 4 8a4 4 0 1 1-8 0c0-1.9 1-3.6 2-5 .3 1.4 1.2 2 2 2 0-1.8-.3-3.4 0-5z" />
          <path d="M5.5 19.5l13-2.5M5.5 17l13 2.5" />
        </svg>
      );
    case 'wheat':
      return (
        <svg {...common}>
          <path d="M12 20V4" />
          <path d="M12 15c-2.8-.6-4-2.3-4-4.5 2.2 0 3.6 1.4 4 3.5" />
          <path d="M12 15c2.8-.6 4-2.3 4-4.5-2.2 0-3.6 1.4-4 3.5" />
          <path d="M12 10.5c-2.5-.5-3.5-2-3.5-4 2 0 3.2 1.3 3.5 3.2" />
          <path d="M12 10.5c2.5-.5 3.5-2 3.5-4-2 0-3.2 1.3-3.5 3.2" />
        </svg>
      );
    case 'scroll':
      return (
        <svg {...common}>
          <path d="M6 5h10a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 1-2z" />
          <path d="M9 9.5h6M9 13h6M9 16.5h4" />
        </svg>
      );
    case 'compass':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <polygon points="15.5 8.5 13.4 13.4 8.5 15.5 10.6 10.6" />
        </svg>
      );
    case 'globe-light':
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <ellipse cx="12" cy="12" rx="3.8" ry="8.5" />
          <path d="M4 12h16" />
          <circle cx="15" cy="9.5" r="1.2" fill={color} />
          <circle cx="9.5" cy="14" r="1" fill={color} />
        </svg>
      );
  }
};
