export type IconName =
  | 'folder'
  | 'folder-open'
  | 'file-pdf'
  | 'file-image'
  | 'file-pptx'
  | 'file-ipynb'
  | 'file-py'
  | 'file-md'
  | 'file-csv'
  | 'file-code'
  | 'chevron-right'
  | 'chevron-down'
  | 'sidebar'
  | 'menu'
  | 'close'
  | 'download'
  | 'zoom-in'
  | 'zoom-out'
  | 'arrow-left'
  | 'arrow-right'
  | 'sort'
  | 'sort-asc'
  | 'sort-desc'
  | 'search'
  | 'eye'
  | 'eye-off'
  | 'lock'
  | 'check'
  | 'x'
  | 'minus'
  | 'alert'
  | 'play'
  | 'spinner'
  | 'database'
  | 'mail'
  | 'presentation'
  | 'calculator'
  | 'globe';

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
}

export function fileIconForExt(ext: string): IconName {
  switch (ext.toLowerCase()) {
    case '.pdf':
      return 'file-pdf';
    case '.png':
    case '.jpg':
    case '.jpeg':
    case '.webp':
      return 'file-image';
    case '.pptx':
      return 'file-pptx';
    case '.ipynb':
      return 'file-ipynb';
    case '.py':
      return 'file-py';
    case '.md':
      return 'file-md';
    case '.csv':
      return 'file-csv';
    default:
      return 'file-code';
  }
}

export function Icon({ name, size = 15, className }: IconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
    className,
    style: { flexShrink: 0 },
  };

  switch (name) {
    /* Keep the existing classic folder silhouette */
    case 'folder':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2z" />
        </svg>
      );
    case 'folder-open':
      return (
        <svg {...common}>
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1H3V7z" fill="currentColor" stroke="none" />
          <path d="M3 10h18l-1.6 8.2A2 2 0 0 1 17.44 20H6.56a2 2 0 0 1-1.96-1.8L3 10z" />
        </svg>
      );
    /* Distinct monochrome file-type icons */
    case 'file-pdf':
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <path d="M8 17v-4h2a1.5 1.5 0 0 1 0 3H8" />
          <path d="M14 17v-4h2" />
          <path d="M14 15h1.5" />
        </svg>
      );
    case 'file-image':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <polyline points="21 16 16 11 6 20" />
        </svg>
      );
    case 'file-pptx':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="13" rx="1.5" />
          <line x1="12" y1="17" x2="12" y2="21" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <rect x="7" y="8" width="4" height="5" />
          <line x1="14" y1="9" x2="17" y2="9" />
          <line x1="14" y1="12" x2="17" y2="12" />
        </svg>
      );
    case 'file-ipynb':
      return (
        <svg {...common}>
          <rect x="5" y="3" width="14" height="18" rx="1.5" />
          <line x1="3" y1="7" x2="6" y2="7" />
          <line x1="3" y1="12" x2="6" y2="12" />
          <line x1="3" y1="17" x2="6" y2="17" />
          <polyline points="9.5 10 11.5 12 9.5 14" />
          <line x1="13" y1="14" x2="15.5" y2="14" />
        </svg>
      );
    case 'file-py':
      return (
        <svg {...common}>
          <path d="M12 3c-3 0-4 1-4 3v2h4v1H6c-2 0-3 1.2-3 3.5S4 16 6 16h2v-2c0-1.7 1.3-3 3-3h4c1.2 0 2-.8 2-2V6c0-2-1.5-3-5-3z" />
          <path d="M12 21c3 0 4-1 4-3v-2h-4v-1h6c2 0 3-1.2 3-3.5S20 8 18 8h-2v2c0 1.7-1.3 3-3 3H9c-1.2 0-2 .8-2 2v3c0 2 1.5 3 5 3z" />
        </svg>
      );
    case 'file-md':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="1.5" />
          <polyline points="6.5 15 6.5 9 9.5 12.5 12.5 9 12.5 15" />
          <line x1="16.5" y1="9" x2="16.5" y2="15" />
          <polyline points="14.5 13 16.5 15 18.5 13" />
        </svg>
      );
    case 'file-csv':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="1.5" />
          <line x1="3" y1="9.5" x2="21" y2="9.5" />
          <line x1="3" y1="14.5" x2="21" y2="14.5" />
          <line x1="9.5" y1="4" x2="9.5" y2="20" />
          <line x1="15.5" y1="4" x2="15.5" y2="20" />
        </svg>
      );
    case 'file-code':
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <polyline points="10 13 8 15 10 17" />
          <polyline points="14 13 16 15 14 17" />
        </svg>
      );
    case 'chevron-right':
      return (
        <svg {...common}>
          <polyline points="9 18 15 12 9 6" />
        </svg>
      );
    case 'chevron-down':
      return (
        <svg {...common}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      );
    case 'sidebar':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <line x1="9" y1="4" x2="9" y2="20" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...common}>
          <line x1="4" y1="7" x2="20" y2="7" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="17" x2="20" y2="17" />
        </svg>
      );
    case 'close':
    case 'x':
      return (
        <svg {...common}>
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      );
    case 'download':
      return (
        <svg {...common}>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
      );
    case 'zoom-in':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
          <line x1="11" y1="8" x2="11" y2="14" />
          <line x1="8" y1="11" x2="14" y2="11" />
        </svg>
      );
    case 'zoom-out':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
          <line x1="8" y1="11" x2="14" y2="11" />
        </svg>
      );
    case 'arrow-left':
      return (
        <svg {...common}>
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
      );
    case 'arrow-right':
      return (
        <svg {...common}>
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      );
    case 'sort':
      return (
        <svg {...common}>
          <polyline points="8 9 12 5 16 9" />
          <polyline points="16 15 12 19 8 15" />
        </svg>
      );
    case 'sort-asc':
      return (
        <svg {...common}>
          <polyline points="7 14 12 9 17 14" />
        </svg>
      );
    case 'sort-desc':
      return (
        <svg {...common}>
          <polyline points="7 10 12 15 17 10" />
        </svg>
      );
    case 'search':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <line x1="20" y1="20" x2="16.2" y2="16.2" />
        </svg>
      );
    case 'eye':
      return (
        <svg {...common}>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'eye-off':
      return (
        <svg {...common}>
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19" />
          <line x1="2" y1="2" x2="22" y2="22" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...common}>
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common}>
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );
    case 'minus':
      return (
        <svg {...common}>
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      );
    case 'alert':
      return (
        <svg {...common}>
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      );
    case 'play':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <polygon points="6 4 20 12 6 20 6 4" />
        </svg>
      );
    case 'spinner':
      return (
        <svg {...common}>
          <path d="M12 2a10 10 0 1 0 10 10" />
        </svg>
      );
    case 'database':
      return (
        <svg {...common}>
          <ellipse cx="12" cy="5" rx="8" ry="3" />
          <path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5" />
          <path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3" />
        </svg>
      );
    case 'mail':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <polyline points="3 7 12 13 21 7" />
        </svg>
      );
    case 'presentation':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="12" rx="1.5" />
          <line x1="12" y1="16" x2="12" y2="20" />
          <line x1="8" y1="20" x2="16" y2="20" />
        </svg>
      );
    case 'calculator':
      return (
        <svg {...common}>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <line x1="8" y1="7" x2="16" y2="7" />
          <line x1="8" y1="12" x2="10" y2="12" />
          <line x1="14" y1="12" x2="16" y2="12" />
          <line x1="8" y1="16" x2="10" y2="16" />
          <line x1="14" y1="16" x2="16" y2="16" />
        </svg>
      );
    case 'globe':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <path d="M12 3a14.5 14.5 0 0 1 0 18 14.5 14.5 0 0 1 0-18z" />
        </svg>
      );
  }
}
