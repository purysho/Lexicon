export default function Logo({size=34}:{size?:number}){
  return (<svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Lexicon">
    <rect x="6" y="10" width="26" height="32" rx="4" fill="#F8F5ED" transform="rotate(-8 19 26)"/>
    <rect x="17" y="6" width="26" height="32" rx="4" fill="#E8B85D" transform="rotate(7 30 22)"/>
    <text x="30" y="28" textAnchor="middle" fontSize="17" fontWeight="700" fill="#172C40">A</text>
    <path d="M38 6l1.6 3.4L43 11l-3.4 1.6L38 16l-1.6-3.4L33 11l3.4-1.6z" fill="#237C78"/>
  </svg>);
}
