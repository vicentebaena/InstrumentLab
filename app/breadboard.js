'use strict';
// Geometry and electrical contact groups shared by fixed breadboard assemblies.
(() => {
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  window.InstrumentLab.breadboard = {
    create({ columns = 30, x = 175, pitch = 20, dipStartColumn = 12, rows = { j:300, i:318, h:336, g:354, f:372, e:416, d:434, c:452, b:470, a:488, 'top+':250, 'top-':270, 'bottom+':520, 'bottom-':540 } } = {}) {
      const hole = address => {
        const [row, column] = address;
        if (!(row in rows) || !Number.isInteger(column) || column < 1 || column > columns) throw new RangeError('Invalid breadboard hole');
        return [x + (column - 1) * pitch, rows[row]];
      };
      const group = address => {
        hole(address);
        const [row, column] = address;
        return row.length > 1 ? row : `${'abcde'.includes(row) ? 'lower' : 'upper'}:${column}`;
      };
      const pinHole = (pin, startColumn = dipStartColumn, pinCount = 14) => {
        if (pin < 1 || pin > pinCount) throw new RangeError('Invalid DIP pin');
        return pin <= pinCount / 2 ? ['e', startColumn + pin - 1] : ['f', startColumn + pinCount - pin];
      };
      return {
        hole, group, pinHole,
        connected(a, b, wires = []) {
          const visited = new Set([group(a)]);
          let size;
          do {
            size = visited.size;
            for (const { from, to } of wires) {
              const first = group(from), second = group(to);
              if (visited.has(first)) visited.add(second);
              if (visited.has(second)) visited.add(first);
            }
          } while (size !== visited.size);
          return visited.has(group(b));
        },
        render() {
          const holes = Object.entries(rows).map(([row, y]) => Array.from({length:columns}, (_, i) => {
            const cx = x + i * pitch;
            return `<circle cx="${cx}" cy="${y}" r="5" fill="#b7bab9"/><circle cx="${cx}" cy="${y}" r="2.7" fill="#384144"/>`;
          }).join('')).join('');
          const labels = Object.entries(rows).map(([row, y]) => `<text x="${x-25}" y="${y+4}" fill="${row.includes('+') ? '#b53535' : '#4a5354'}">${row.length === 1 ? row : row.includes('+') ? '+' : '−'}</text>`).join('');
          return `<g class="breadboard" font-family="system-ui,sans-serif" font-size="11" text-anchor="middle"><rect x="${x-45}" y="228" width="${(columns-1)*pitch+90}" height="334" rx="8" fill="#dcdfdc" stroke="#b3b9b7" stroke-width="2"/><rect x="${x-43}" y="389" width="${(columns-1)*pitch+86}" height="10" fill="#bbc1be"/>${['top+', 'top-', 'bottom+', 'bottom-'].map(row => `<path d="M${x-10} ${rows[row]+8}H${x+(columns-1)*pitch+10}" stroke="${row.includes('+') ? '#cb4141' : '#485153'}"/>`).join('')}${holes}${labels}${Array.from({length:columns},(_, i)=>`<text x="${x+i*pitch}" y="289" fill="#4a5354">${i+1}</text><text x="${x+i*pitch}" y="507" fill="#4a5354">${i+1}</text>`).join('')}</g>`;
        },
        dip({ name, componentId = null, openLabel = '', startColumn = dipStartColumn, pinCount = 14, pinNames = {} }) {
          const [left] = hole(pinHole(1, startColumn, pinCount));
          const middleY = (rows.e + rows.f) / 2;
          const width = (pinCount/2-1)*pitch + 24;
          const pins = Array.from({length:pinCount}, (_, i) => {
            const pin = i+1, [px, py] = hole(pinHole(pin, startColumn, pinCount));
            return `<g><title>${pin}: ${escape(pinNames[pin] || '')}</title><path d="M${px} ${py}V${middleY}" stroke="#aab2b8" stroke-width="7"/></g>`;
          }).join('');
          const pinLabels = Array.from({length:pinCount}, (_, i) => {
            const pin = i+1, [px, py] = hole(pinHole(pin, startColumn, pinCount));
            return `<text data-dip-pin="${pin}" x="${px}" y="${middleY + (py < middleY ? -8 : 13)}" fill="#fff" font-size="9" text-anchor="middle">${pin}</text>`;
          }).join('');
          return `<g class="dip-component" ${componentId ? `data-chip="${escape(componentId)}" role="button" tabindex="0" aria-haspopup="dialog" aria-label="${escape(openLabel)}"` : ''} font-family="system-ui,sans-serif">${pins}<rect class="dip-body" x="${left-12}" y="${middleY-17}" width="${width}" height="34" rx="4" fill="#24282d" stroke="#11191d" stroke-width="2"/><path d="M${left-12} ${middleY-7}a7 7 0 0 1 0 14" fill="#11191d"/><circle cx="${left-7}" cy="${middleY+9}" r="1.5" fill="#a3a6a6"/><text x="${left-12+width/2}" y="${middleY+4}" text-anchor="middle" font-size="13" fill="#e4e6df">${escape(name)}</text>${pinLabels}</g>`;
        },
        capacitor({from,to,label}) {
          const [x1,y1]=hole(from),[x2,y2]=hole(to),cx=(x1+x2)/2,cy=(y1+y2)/2;
          return `<g class="breadboard-capacitor"><title>${escape(label)}</title><path d="M${x1} ${y1}L${x2} ${y2}" stroke="#aab2b8" stroke-width="2"/><ellipse cx="${cx}" cy="${cy}" rx="7" ry="6" fill="#d5a257" stroke="#7c5527"/><text x="${cx}" y="${Math.min(y1,y2)-10}" fill="#30484b" font-size="11" text-anchor="middle">${escape(label)}</text></g>`;
        },
        wire({from, to, via = [], color = '#3eac70', label = ''}) {
          const points = [hole(from), ...via, hole(to)];
          const d = points.map(([px,py],i)=>`${i?'L':'M'}${px} ${py}`).join(' ');
          return `<g class="jumper"><title>${escape(label)}</title><path d="${d}" fill="none" stroke="#0005" stroke-width="7" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>${[points[0],points.at(-1)].map(([px,py])=>`<circle cx="${px}" cy="${py}" r="3" fill="${color}"/>`).join('')}</g>`;
        }
      };
    }
  };
})();
