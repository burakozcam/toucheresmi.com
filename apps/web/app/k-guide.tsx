/** Lightweight brand mascot; the playable scene is loaded separately, on click. */
export default function KGuide({ talking }: { talking: boolean }) {
  return <svg className="k-guide" viewBox="0 0 140 136" aria-hidden="true" data-talking={talking}>
    <ellipse cx="70" cy="127" rx="30" ry="4" fill="#172b4d" opacity=".12"/>
    <g className="k-guide-legs" stroke="#172b4d" strokeWidth="4" strokeLinecap="round"><path d="M56 105v12m28-12v12"/><path d="M49 118h11m20 0h11" strokeWidth="7"/></g>
    <path d="M36 76 22 84" fill="none" stroke="#172b4d" strokeWidth="3"/>
    <g className="k-guide-beckon" stroke="#172b4d" strokeWidth="1.5" fill="#fff"><path d="m104 76 13-10" fill="none" strokeWidth="3"/><path d="M116 69c-5-2-5-7-2-8l2 2v-8c0-3 3-3 3 0v5-9c0-3 3-3 3 0v9-7c0-3 3-3 3 0v9-4c0-3 3-3 3 0v9c0 7-8 10-12 2Z"/></g>
    <rect x="36" y="24" width="68" height="83" rx="17" fill="#172b4d"/>
    <text x="70" y="99" textAnchor="middle" fontSize="51" fontWeight="500" fontFamily="Arial,sans-serif" fill="white">K</text>
    <g className="k-guide-eyes"><circle cx="58" cy="44" r="7.5" fill="#fff"/><circle cx="82" cy="44" r="7.5" fill="#fff"/><circle cx="59" cy="44" r="3.6" fill="#172b4d"/><circle cx="83" cy="44" r="3.6" fill="#172b4d"/><circle cx="60" cy="42" r="1.3" fill="white"/><circle cx="84" cy="42" r="1.3" fill="white"/></g>
    <path className="k-guide-mouth" d="M64 57q6 8 12 0" fill="#eb7279" stroke="#eb7279" strokeWidth="1.5" strokeLinecap="round"/>
    <g transform="rotate(-10 25 90)"><rect x="8" y="77" width="33" height="39" rx="3" fill="#fff" stroke="#172b4d" strokeWidth="1.5"/><rect x="10" y="79" width="29" height="35" rx="2" fill="#377eab"/><text x="24.5" y="92" textAnchor="middle" fontFamily="Arial,sans-serif" fontSize="5.4" fontWeight="700" fill="#fff">Deneme<tspan x="24.5" dy="7">Sınavı</tspan></text><path d="M16 106h17" stroke="#f5d47b" strokeWidth="2"/></g>
    <circle cx="27" cy="80" r="4" fill="#fff" stroke="#172b4d" strokeWidth="1.2"/>
  </svg>;
}
