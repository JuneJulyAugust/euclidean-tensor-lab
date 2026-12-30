const corners = [[40,40],[240,40],[240,240],[40,240]]

function outline() {
  return '<rect x="40" y="40" width="200" height="200" rx="3" fill="#f4f7ff" stroke="#8ba4df" stroke-width="2" stroke-dasharray="4 5"/>'
}

export function patterns(t) {
  return `<figure class="patterns">${['0101','0111'].map((pattern,idx)=>`<div>
    <svg viewBox="0 0 280 280" role="img" aria-label="${pattern}">
      ${outline()}<path d="M40 40l200 200" stroke="${idx?'#b44314':'#204dde'}" stroke-width="5"/>
      <path d="M240 40L40 240" stroke="#08786d" stroke-width="5"/>
      ${corners.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="30" fill="white" stroke="#5173c4"/>
      <text x="${x}" y="${y+10}" font-size="30">${pattern[i]}</text>
      <text x="${x}" y="${y+(i<2?63:-46)}" font-size="26">${'ABCD'[i]}</text>`).join('')}
    </svg><b>${pattern} · ${idx?t('不通过','Fail'):t('通过','Pass')}</b></div>`).join('')}</figure>`
}

export function puzzle(t) {
  return `<section class="puzzle" aria-label="${t('四角问题','Four-corner puzzle')}">
    <div class="square-board">
      <svg viewBox="0 0 280 280" aria-hidden="true">${outline()}
        <path id="ac" d="M40 40l200 200" stroke="#204dde"/>
        <path id="bd" d="M240 40L40 240" stroke="#00796d"/>
      </svg>
      ${corners.map(([x,y],i)=>`<button style="left:${100*x/280}%;top:${100*y/280}%" data-corner="${'ABCD'[i]}"><span>${'ABCD'[i]}</span><b>${'0111'[i]}</b></button>`).join('')}
    </div>
    <div class="square-readout">
      <div class="tag">${t('两条对角线','Two diagonals')}</div>
      <div class="pair-blue">A ↔ C <output id="compare-ac"></output></div>
      <div class="pair-green">B ↔ D <output id="compare-bd"></output></div>
      <strong aria-live="polite" id="verdict"></strong>
      <p>${t('点击一个角，在 0 和 1 之间切换。','Click a corner to switch between 0 and 1.')}</p>
    </div>
  </section>`
}

export function network(t) {
  return `<section class="network" aria-label="${t('移动两个辅助点','Move two auxiliary sites')}">
    <div class="network-figure">
      <svg viewBox="0 0 280 280" role="img" aria-label="${t('四角通过两点和中线连接','Four corners routed through two inner sites')}">
        ${outline()}
        <path class="diagonals" d="M40 40L240 240M240 40L40 240" stroke="#bdccf4" stroke-width="3"/>
        <g class="junctions">
          <path class="legs" stroke="#204dde" fill="none" stroke-width="3"/>
          <line class="middle" x1="140" x2="140" stroke="#b34812" stroke-width="5"/>
          ${['P','Q'].map(letter=>`<g data-point="${letter}"><circle cx="140" r="6" fill="#b34812"/><text x="${letter==='P'?119:161}" y="${letter==='P'?14:-2}">${letter}</text></g>`).join('')}
        </g>
        ${corners.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="7" fill="#14254c"/><text x="${x}" y="${y+(i<2?-15:26)}">${'ijkl'[i]}</text>`).join('')}
      </svg>
      <div class="network-key">${t('蓝色为四条外线，橙色为中线。淡色对角线表示目标。','Blue outer wires and orange middle wire. Pale diagonals show the target.')}</div>
    </div>
    <div class="network-input">
      <label>${t('中线长度','Middle length')} h <output data-read="gap"></output>
        <input type="range" name="gap" min="0.05" max="1" step="0.05" value="0.50"></label>
      <label>${t('每角比特数','Bits per corner')} n
        <select name="bits">${[1,8,16,32,64,128,1024].map(n=>`<option${n===32?' selected':''}>${n}</option>`).join('')}</select></label>
      <p>${t('假定每种分组最多用','Allow each split up to')} 2<sup data-read="bits"></sup> ${t('项。','terms.')}</p>
      <dl>${[['target','目标价格','Target price'],['budget','方案价格上界','Price ceiling'],['bound','指数下界','Exponent bound']].map(([key,cn,en])=>`<div><dt>${t(cn,en)}</dt><dd data-read="${key}"></dd></div>`).join('')}</dl>
      <strong data-read="decision" aria-live="polite"></strong>
    </div>
  </section>`
}
