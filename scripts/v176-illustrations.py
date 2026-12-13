"""Original local SVG compositions, built from document/workflow primitives. No remote assets."""
from pathlib import Path
root=Path('apps/web/public/illustrations/v176');root.mkdir(parents=True,exist_ok=True)
colors={'pdf':'#c84943','excel':'#147557','study':'#7052ba','exam':'#245aca','image':'#087b89','audio':'#9b4a91'}
def doc(x,y,label='PDF',color='#c84943',scale=1):
 return f'<g transform="translate({x} {y}) scale({scale})"><rect width="70" height="96" rx="9" fill="#fff" stroke="{color}" stroke-width="2"/><path d="M13 47h42M13 59h32M13 71h40" stroke="#b6c4d6" stroke-width="3" stroke-linecap="round"/><rect x="12" y="14" width="44" height="20" rx="5" fill="{color}"/><text x="34" y="28" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="white" text-anchor="middle">{label}</text></g>'
def arrow(x,y,color='#245aca'):
 return f'<path d="M{x} {y}h35m-10-10 10 10-10 10" stroke="{color}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
def grid(x,y,c='#147557'):
 return f'<g transform="translate({x} {y})"><rect width="100" height="90" rx="9" fill="#fff" stroke="{c}" stroke-width="2"/><path d="M0 25h100" stroke="{c}" stroke-width="20"/><path d="M33 35v48M66 35v48M8 51h84M8 68h84" stroke="#bdd8ce" stroke-width="2"/></g>'
def image(x,y,c='#087b89'):
 return f'<g transform="translate({x} {y})"><rect width="100" height="78" rx="9" fill="#e5f3f3" stroke="{c}" stroke-width="2"/><circle cx="72" cy="21" r="9" fill="#efb85b"/><path d="m8 69 29-35 21 23 14-15 21 27Z" fill="{c}" opacity=".75"/></g>'
def calendar(x=170,y=40):
 return f'<g transform="translate({x} {y})"><rect width="115" height="108" rx="14" fill="#fff" stroke="#7052ba" stroke-width="2"/><path d="M0 27h115" stroke="#7052ba" stroke-width="23"/><path d="M30-8v16M85-8v16" stroke="#243954" stroke-width="6" stroke-linecap="round"/><g fill="#d7c9ed"><rect x="17" y="47" width="18" height="16" rx="4"/><rect x="48" y="47" width="18" height="16" rx="4"/><rect x="79" y="47" width="18" height="16" rx="4"/><rect x="17" y="76" width="18" height="16" rx="4"/></g><path d="m49 83 8 8 18-20" stroke="#147557" stroke-width="5" fill="none" stroke-linecap="round"/></g>'
scenes={
'merge':doc(28,58,scale=.8)+doc(70,33,scale=.8)+arrow(144,94)+doc(210,43,'1 PDF'),
'split':doc(28,44)+arrow(116,94)+doc(173,22,'1–3',scale=.72)+doc(233,77,'4–6',scale=.72),
'pdf-image':doc(34,42)+arrow(124,90)+image(197,58),
'image-pdf':image(18,66)+image(44,29)+arrow(155,94)+doc(217,45),
'excel-pdf':grid(18,51)+arrow(139,94)+doc(211,44),
'pdf-excel':doc(23,43)+arrow(117,94)+grid(191,46),
'split-text':doc(28,45,'ADA')+'<rect x="36" y="85" width="53" height="17" rx="3" fill="#ffce77" opacity=".7"/>'+arrow(121,94)+doc(181,27,'ADA',scale=.7)+doc(231,72,'CAN',scale=.7),
'edit':doc(60,43)+'<path d="m126 126 57-65 14 14-57 65-23 10Z" fill="#245aca"/><path d="m183 61 9-10q9-8 17 4l-12 20" fill="#efb85b"/><path d="M213 67a33 33 0 1 1-3 65m0 0-3-16m3 16 16-4" stroke="#087b89" stroke-width="4" fill="none"/>',
'cutter':doc(30,42,'SORU')+'<path d="M40 83h49v28H40Z" stroke="#245aca" stroke-width="2" stroke-dasharray="4 3" fill="#edf2ff"/>'+arrow(127,94)+image(198,60),
'scan':'<rect x="28" y="32" width="75" height="128" rx="14" fill="#243954"/><rect x="35" y="44" width="61" height="98" rx="5" fill="#e4f2f2"/><path d="M44 65v-9h10m23 0h10v9m0 55v10H77m-23 0H44v-10" stroke="#087b89" stroke-width="3" fill="none"/>'+arrow(126,94)+doc(211,44),
'image-image':image(21,53)+arrow(143,94)+image(202,53)+'<text x="71" y="151" fill="#243954" font-size="13" font-family="system-ui">PNG</text><text x="225" y="151" fill="#243954" font-size="13" font-family="system-ui">WebP</text>',
'image-crop':image(44,49)+'<path d="M30 35h110v108H30Z" stroke="#ef9d47" stroke-width="2" stroke-dasharray="5" fill="none"/>'+arrow(157,94)+image(213,66),
'image-resize':image(21,43)+arrow(142,94)+'<g transform="translate(212 70) scale(.65)">'+image(0,0)+'</g><path d="M30 139h83m-77-6-6 6 6 6m71-12 6 6-6 6" stroke="#087b89" stroke-width="2" fill="none"/>',
'image-blur':image(20,52)+arrow(141,94)+'<g filter="url(#blur)">'+image(201,52)+'</g>',
'audio-cutter':'<rect x="20" y="44" width="280" height="100" rx="14" fill="#f6eaf5"/><path d="M35 95h9l8-27 10 54 9-67 10 82 9-43h12l10-29 10 52 10-44 9 24h12l10-38 9 59 10-26h15l10-25 10 47 9-59 10 45h35" stroke="#9b4a91" stroke-width="3" fill="none"/><rect x="109" y="39" width="98" height="110" rx="6" fill="#9b4a91" opacity=".12"/><path d="M109 37v115M207 37v115" stroke="#9b4a91" stroke-width="3"/>',
'assistant':'<path d="M35 44h180a18 18 0 0 1 18 18v65a18 18 0 0 1-18 18H83l-28 20v-20H35a18 18 0 0 1-18-18V62a18 18 0 0 1 18-18" fill="#eee7fa" stroke="#7052ba" stroke-width="2"/><path d="M43 73h137M43 91h96M43 109h118" stroke="#7052ba" stroke-width="5" stroke-linecap="round"/><circle cx="258" cy="68" r="22" fill="#f1bd91"/><path d="M223 144v-18a35 35 0 0 1 70 0v18" fill="#087b89"/>',
'institution':'<path d="m21 81 73-44 73 44" fill="#245aca"/><path d="M35 81h118v77H35Z" fill="#e9f0fc" stroke="#245aca" stroke-width="2"/><path d="M84 120h22v38H84" fill="#245aca"/><g fill="#efb85b"><rect x="50" y="93" width="17" height="18" rx="2"/><rect x="120" y="93" width="17" height="18" rx="2"/></g><circle cx="228" cy="70" r="20" fill="#f1bd91"/><path d="M196 143v-24a32 32 0 0 1 64 0v24" fill="#087b89"/><circle cx="275" cy="138" r="22" fill="#147557"/><path d="m264 137 8 8 14-17" stroke="#fff" stroke-width="4" fill="none"/>',
'report':doc(35,38,'RAPOR')+'<rect x="163" y="35" width="132" height="126" rx="15" fill="#e9f0fc"/><path d="M184 139h91" stroke="#8ca4c4" stroke-width="2"/><g fill="#245aca"><rect x="191" y="104" width="18" height="35" rx="4"/><rect x="220" y="82" width="18" height="57" rx="4"/><rect x="249" y="59" width="18" height="80" rx="4"/></g>',
'exam':doc(23,38,'OPTİK')+'<g fill="#245aca"><circle cx="42" cy="92" r="4"/><circle cx="57" cy="105" r="4"/><circle cx="72" cy="118" r="4"/></g>'+arrow(117,95)+'<path d="M185 142h105M193 139V99m29 40V76m29 63V57m29 82v-23" stroke="#245aca" stroke-width="13" stroke-linecap="round"/>',
'study':doc(28,60,'KİTAP',scale=.85)+calendar(),
'empty':doc(108,40,'YENİ')+'<circle cx="214" cy="119" r="27" fill="#e5f3f3"/><path d="M214 104v30m-15-15h30" stroke="#087b89" stroke-width="4" stroke-linecap="round"/>',
'hero':'<path d="M12 163h295" stroke="#b6c7da" stroke-width="3"/><rect x="95" y="59" width="145" height="89" rx="10" fill="#243954"/><rect x="103" y="67" width="129" height="72" rx="4" fill="#edf3ff"/><path d="m119 119 24-20 22 10 22-31 26 11" stroke="#245aca" stroke-width="4" fill="none"/><path d="M83 148h169l-9 12H92Z" fill="#8aaddb"/>'+doc(32,71,'ABC',scale=.65)+'<path d="m256 161-4-50 20 9 12 41" fill="#7052ba"/><circle cx="259" cy="78" r="18" fill="#f1bd91"/><path d="M243 75q0-31 32-16l2 23-13-15-21 8" fill="#243954"/><path d="m258 111-22 20-24-8" stroke="#087b89" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M21 30h67v24H21Z" fill="#efb85b" rx="5"/><path d="m40 40 6 6 12-12" stroke="#243954" stroke-width="3" fill="none"/>',
}
for name,scene in scenes.items():
 (root/(name+'.svg')).write_text('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="190" viewBox="0 0 320 190"><defs><filter id="blur"><feGaussianBlur stdDeviation="3"/></filter></defs><ellipse cx="160" cy="110" rx="145" ry="73" fill="#245aca" opacity=".045"/>'+scene+'</svg>\n')
print(f'{len(scenes)} original SVG workflow compositions written locally.')
