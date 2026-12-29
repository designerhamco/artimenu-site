import styles from "./operations.module.css";

/** A drawn card reader: the card slides in, then the four lights turn green (operations.module.css). */
export default function CardReader() {
  return (
    <svg className={styles.reader} viewBox="0 0 290 244" aria-hidden="true">
      <defs>
      <linearGradient id="ops-reader-a" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#4a4d55"/>
      <stop offset=".12" stopColor="#33363c"/>
      <stop offset="1" stopColor="#1b1d21"/>
      </linearGradient>
      <linearGradient id="ops-reader-b" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#2a2d33"/>
      <stop offset=".5" stopColor="#202227"/>
      <stop offset="1" stopColor="#17181b"/>
      </linearGradient>
      <linearGradient id="ops-reader-c" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#ff8a4c"/>
      <stop offset=".55" stopColor="#ff5a1c"/>
      <stop offset="1" stopColor="#e63f00"/>
      </linearGradient>
      <linearGradient id="ops-reader-g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#ffe9b8"/>
      <stop offset=".5" stopColor="#e2b964"/>
      <stop offset="1" stopColor="#f6d995"/>
      </linearGradient>
      <filter id="ops-reader-f" x="-30%" y="-60%" width="160%" height="240%">
      <feGaussianBlur stdDeviation="9"/>
      </filter>
      </defs>
      <ellipse cx="145" cy="150" rx="104" ry="15" fill="#000" opacity=".3" filter="url(#ops-reader-f)"/>
      <path d="M145 26V-6" stroke="#2b2d32" strokeWidth="6"/>
      <rect x="136" y="8" width="18" height="20" rx="4" fill="#24262b"/>
      <g data-part="card">
      <rect x="77" y="66" width="136" height="112" rx="9" fill="url(#ops-reader-c)"/>
      <path d="M77 150 213 92v77a9 9 0 0 1-9 9H86a9 9 0 0 1-9-9z" fill="#fff" opacity=".09"/>
      <rect x="92" y="82" width="27" height="21" rx="4" fill="url(#ops-reader-g)"/>
      <path d="M92 89.500h9m9 0h9M92 96h9m9 0h9M101 82v21m9-21v21" stroke="#a97f32" strokeWidth="1"/>
      <g fill="#fff" opacity=".9">
      <circle cx="96" cy="156" r="1.9"/>
      <circle cx="102" cy="156" r="1.9"/>
      <circle cx="108" cy="156" r="1.9"/>
      <circle cx="114" cy="156" r="1.9"/>
      <circle cx="127" cy="156" r="1.9"/>
      <circle cx="133" cy="156" r="1.9"/>
      <circle cx="139" cy="156" r="1.9"/>
      <circle cx="145" cy="156" r="1.9"/>
      <circle cx="158" cy="156" r="1.9"/>
      <circle cx="164" cy="156" r="1.9"/>
      <circle cx="170" cy="156" r="1.9"/>
      <circle cx="176" cy="156" r="1.9"/>
      </g>
      <circle cx="189" cy="162" r="7" fill="#fff" opacity=".55"/>
      <circle cx="198" cy="162" r="7" fill="#fff" opacity=".35"/>
      </g>
      <rect x="37" y="22" width="216" height="118" rx="22" fill="url(#ops-reader-a)"/>
      <rect x="37.800" y="22.800" width="214.400" height="116.400" rx="21.200" fill="none" stroke="#fff" strokeOpacity=".13" strokeWidth="1.6"/>
      <rect x="50" y="34" width="190" height="76" rx="13" fill="url(#ops-reader-b)"/>
      <path d="M63 34h70L96 110H63a13 13 0 0 1-13-13V47a13 13 0 0 1 13-13z" fill="#fff" opacity=".035"/>
      <g fill="none" stroke="#d6d9df" strokeWidth="3.200" strokeLinecap="round">
      <path d="M134 65q4 7 0 14M142 60q7 12 0 24M150 55q10 17 0 34"/>
      </g>
      <g>
      <circle data-part="light" cx="198" cy="46" r="2.8" />
      <circle data-part="light" cx="208" cy="46" r="2.8" />
      <circle data-part="light" cx="218" cy="46" r="2.8" />
      <circle data-part="light" cx="228" cy="46" r="2.8" />
      </g>
      <rect x="66" y="121" width="158" height="8" rx="4" fill="#050506"/>
      <rect x="66" y="128" width="158" height="1.600" rx=".8" fill="#fff" opacity=".16"/>
      </svg>
  );
}
