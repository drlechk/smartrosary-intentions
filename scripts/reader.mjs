import { readFileSync } from 'node:fs';

// LVGL 8 glyph advances and pair adjustments, measured with the firmware fonts.
const fonts = JSON.parse(readFileSync(new URL('./font-widths.json',import.meta.url)));
export const displays = {
  'esp32-01': [240,240],
  'esp32-c3-01': [240,240],
  'esp32-s3-touch-amoled-1-75': [466,466],
  'esp32-s3-touch-amoled-1-8-portrait': [368,448],
  'esp32-s3-touch-amoled-1-8-landscape': [448,368],
};

function breakPoints(patterns) {
  return new Map(patterns.map(pattern => {
    const word = pattern.replaceAll('-', '');
    let at = 0;
    const offsets = pattern.split('-').map(t => at += t.length);
    return [word, offsets.filter(i => i >= 3 && i <= word.length - 3)];
  }));
}

const cuts = {
  de: breakPoints(['Arbeitsgelegen-heiten', 'christli-chen', 'missionari-scher', 'Evange-liums']),
  en: breakPoints(['Chris-tian']),
  fr: breakPoints(['communau-tés']),
  it: breakPoints(["dell'in-telli-genza"]),
  pt: breakPoints(['comunida-des', 'desenra-iza-mento']),
  pl: breakPoints([
    'uzdro-wienia', 'skoncentro-wanej', 'międzypo-koleniowa', 'zatrud-nienia', 'służ-bie', 'god-ności',
    'bu-do-wa-nia','to-wa-rzy-sze-nie','ludz-kie-go','po-trze-bu-ją','zna-leź-li','wspo-ma-ga-ła','mię-dzy-ludz-kich','ro-ze-zna-nia','umie-jęt-ność',
    'do-świad-czy-li','stwo-rze-nia-mi','sza-cun-ku','współ-pra-co-wa-li',
    'spra-wie-dli-wo-ści','bra-ter-stwa','wspól-no-tach','prze-ży-wa-ją-cych',
    'du-cho-we','ano-ni-mo-wo-ścią','wspól-no-ty','dusz-pa-ster-stwa',
    'po-ma-ga-ją-ce-go','prze-zwy-cię-żyć','styg-ma-ty-za-cję','psy-chicz-ny-mi',
    'dys-kry-mi-na-cję','cho-ro-ba-mi','mi-ło-ścią','nie-na-ro-dzo-ne-go',
    'na-zna-czo-nych','wza-jem-nej','wszyst-ki-mi','re-li-gij-nych',
  ]),
};

export function reader(id) {
  const [width,height] = displays[id];
  const d = Math.min(width,height);
  const u = n => Math.round(n*d/240);
  // DeviceMenu::showReader leaves room for both side pads and the scroll bar.
  const limit = width - 2*u(width===height ? 25 : 14) - u(6);
  const {advance,kerning} = fonts[d];
  function measure(line) {
    let length=0, previous='';
    for (const c of line) {
      if (!Object.hasOwn(advance,c)) throw Error('Unsupported glyph '+c+' on '+id);
      length += advance[c] + (kerning[previous+c] ?? 0);
      previous=c;
    }
    return length;
  }
  function wrap(text, language) {
    // Permit only reviewed syllable boundaries, and only when they
    // prevent an isolated word or an otherwise overflowing line.
    const options=[{at:0,skip:0}];
    for(const word of text.matchAll(/\S+/gu)) {
      if(word.index)options.push({at:word.index-1,skip:1});
      if(cuts[language]) {
        const stem=word[0].replace(/[,.]$/u,'');
        for(const offset of cuts[language].get(stem)??[]) options.push({at:word.index+offset,skip:0});
      }
    }
    options.push({at:text.length,skip:0});
    const costs=Array(options.length).fill(Infinity),lines=[];
    costs[options.length-1]=0;
    for(let i=options.length-2;i>=0;i--) {
      const start=options[i].at+options[i].skip;
      for(let j=i+1;j<options.length;j++) {
        const {at,skip}=options[j];
        const last=j===options.length-1, divided=!last && !skip;
        const line=text.slice(start,at)+(divided?'-':'');
        const pixels=measure(line);
        if(pixels>limit-2) continue;
        const space=(limit-pixels)/limit;
        let penalty=0.15+space*space*(last?0.65:1);
        if(!line.includes(' ') && text.includes(' '))penalty+=6;
        if(!last && language==='pl' && /(?:^| )(?:[aiouwz]|św\.)$/iu.test(line))penalty+=10;
        if(line.endsWith('–')||text[at+skip]==='–')penalty+=0.7;
        if(divided)penalty+=1.2;
        if(!last && /[.,!]$/u.test(line))penalty-=0.055;
        if(costs[j]+penalty<costs[i]) {
          costs[i]=costs[j]+penalty;
          lines[i]=[line,j];
        }
      }
    }
    const result=[];
    for(let i=0;i<options.length-1;) {
      if(!lines[i])throw Error('Text does not fit '+id+' '+text);
      result.push(lines[i][0]);
      i=lines[i][1];
    }
    return result.join('\n');
  }
  return {limit,measure,format:(text,language)=>text.split('\n').map(line=>wrap(line,language)).join('\n')};
}
