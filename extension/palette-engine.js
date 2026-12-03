
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const clamp01=x=>clamp(x,0,1);
function hexRgb(hex){if(!/^#[\da-f]{6}$/i.test(hex))throw Error('HEX must be #RRGGBB');return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}
function srgbLin(x){return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}
function linSrgb(x){return x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055}
function rgbOklch(hex){let [r,g,b]=hexRgb(hex).map(srgbLin);let l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);let L=.2104542553*l+.793617785*m-.0040720468*s,a=1.9779984951*l-2.428592205*m+.4505937099*s,bv=.0259040371*l+.7827717662*m-.808675766*s;return {L,C:Math.hypot(a,bv),h:(Math.atan2(bv,a)*180/Math.PI+360)%360}}
function oklabRgb(L,C,h){let a=C*Math.cos(h*Math.PI/180),b=C*Math.sin(h*Math.PI/180);let l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(linSrgb)}
function oklchHex(L,C,h){L=clamp(L,0,1);let low=0,high=Math.max(C,0),v=oklabRgb(L,0,h);for(let i=0;i<24;i++){let mid=(low+high)/2,r=oklabRgb(L,mid,h);if(r.every(x=>x>=-0.000001&&x<=1.000001)){low=mid;v=r}else high=mid}return '#'+v.map(n=>Math.round(clamp01(n)*255).toString(16).padStart(2,'0')).join('').toUpperCase()}
function luminance(hex){let a=hexRgb(hex).map(srgbLin);return a[0]*.2126+a[1]*.7152+a[2]*.0722}
function contrast(a,b){let x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function harmonize(h,anchor,weight){let dif=((anchor-h+540)%360)-180;return (h+dif*weight+360)%360}
const MODES=[
{id:'neutral',name:'清新中性',label:'乾淨柔和、偏冷中性色',Lbg:.97,Cbg:.008,Lsurface:.997,Csurface:.004,Lside:.982,Cside:.011,Ltext:.22,Ctext:.021,La:.43,Ca:.12,Lsoft:.91,Csoft:.025,Lborder:.86,Cborder:.015,Lmuted:.40,Chue:1,hShift:0},
{id:'warm',name:'日系暖白',label:'溫暖米白、帶有主色細節',Lbg:.965,Cbg:.019,Lsurface:.99,Csurface:.009,Lside:.944,Cside:.025,Ltext:.26,Ctext:.023,La:.46,Ca:.105,Lsoft:.90,Csoft:.027,Lborder:.84,Cborder:.023,Lmuted:.43,Chue:.57,hShift:0},
{id:'dark',name:'深色沉穩',label:'深色底、柔和提亮主色',Lbg:.19,Cbg:.018,Lsurface:.315,Csurface:.019,Lside:.255,Cside:.023,Ltext:.96,Ctext:.008,La:.76,Ca:.087,Lsoft:.405,Csoft:.035,Lborder:.49,Cborder:.022,Lmuted:.84,Chue:1,hShift:0},
{id:'contrast',name:'撞色系列',label:'依主色建立層次，撞色聚焦局部',Lbg:.992,Cbg:.006,Lsurface:.951,Csurface:.020,Lside:.978,Cside:.012,Ltext:.155,Ctext:.030,La:.38,Ca:.151,Lsoft:.865,Csoft:.051,Lborder:.74,Cborder:.026,Lmuted:.33,Chue:1,hShift:0},
{id:'muted',name:'柔和莫蘭迪',label:'低彩度灰調色階',Lbg:.943,Cbg:.020,Lsurface:.985,Csurface:.010,Lside:.91,Cside:.028,Ltext:.29,Ctext:.025,La:.49,Ca:.061,Lsoft:.842,Csoft:.033,Lborder:.79,Cborder:.025,Lmuted:.43,Chue:1,hShift:0},
{id:'mono',name:'單色層次',label:'從主色延伸完整明暗階',Lbg:.955,Cbg:.036,Lsurface:.988,Csurface:.018,Lside:.913,Cside:.053,Ltext:.225,Ctext:.061,La:.42,Ca:.151,Lsoft:.835,Csoft:.066,Lborder:.78,Cborder:.042,Lmuted:.38,Chue:1,hShift:0}
];
function readable(fg,bg,min){if(contrast(fg,bg)>=min)return fg;let source=rgbOklch(fg),b=rgbOklch(bg),dark=b.L>=.53;let low=dark?.08:.70,high=dark?.45:.97;let selected=fg;for(let i=0;i<38;i++){let test=oklchHex(dark?high:low,source.C,source.h);if(contrast(test,bg)>=min){selected=test;break} if(dark)high-=.009;else low+=.007}return selected}
function generate(hex,mode,impact=65){const src=rgbOklch(hex),m=MODES.find(x=>x.id===mode);if(!m)throw Error('Unknown style');let power=clamp(impact,0,100)/100;let h=mode==='warm'?harmonize(src.h,75,.27):src.h;let bgH=mode==='warm'?harmonize(src.h,70,.53):src.h;
const C=(v,kind='surface')=>Math.min(v*(.35+.95*power),kind==='accent'?Math.max(.03,src.C*.95):Math.max(.014,src.C*.72));
const main=(L,chrom,hue=h,kind='surface')=>oklchHex(L,C(chrom,kind),hue);
let p={background:main(m.Lbg,m.Cbg,bgH),surface:main(m.Lsurface,m.Csurface,bgH),sidebar:main(m.Lside,m.Cside,bgH),text:main(m.Ltext,m.Ctext),muted:main(m.Lmuted,.028),accent:main(m.La,m.Ca,h,'accent'),soft:main(m.Lsoft,m.Csoft),border:main(m.Lborder,m.Cborder),hover:main(m.Lsoft-.032,m.Csoft+.017),selected:main(m.Lsoft-.055,m.Csoft+.024)};
p.text=readable(p.text,p.background,7);p.muted=readable(p.muted,p.background,4.5);p.buttonText=readable(main(m.id==='dark'?.15:.98,.008),p.accent,4.5);
let check={textOnBg:contrast(p.text,p.background),textOnCard:contrast(p.text,p.surface),mutedOnBg:contrast(p.muted,p.background),mutedOnCard:contrast(p.muted,p.surface),button:contrast(p.buttonText,p.accent)};
if(check.mutedOnCard<4.5){p.muted=readable(p.muted,p.surface,4.5);check.mutedOnBg=contrast(p.muted,p.background);check.mutedOnCard=contrast(p.muted,p.surface)}
return {mode,hex,impact,tokens:p,checks:check};}

function generateVariant(hex,mode,seed=0,impact=65,contrastMode='split',strength=40,coverage=15,saturation=50,brightness=50){
 const result=generate(hex,mode,impact),t=result.tokens,source=rgbOklch(hex);
 const v=Math.max(0,Math.floor(seed));if(!v&&mode!=='contrast'){ t.accent=hex.toUpperCase();t.buttonText=readable(t.buttonText,t.accent,4.5);result.checks.button=contrast(t.buttonText,t.accent);return result; }
 const phase=v%8, shifts=[0,.025,-.024,.042,-.041,.018,-.018,.032];
 const light=shifts[phase], angle=[0,11,-12,23,-24,7,-7,18][phase];
 const muted=mode==='dark', bg=rgbOklch(t.background), surface=rgbOklch(t.surface);
 const tweak=(original,L,C,h)=>oklchHex(clamp(L,.12,.995),Math.max(0,C),h);
 // Lightness moves are deliberately large enough to be perceptible.
 if(v){t.background=tweak(t.background,bg.L+(muted?light*.55:light),bg.C,bg.h+angle);
 t.surface=tweak(t.surface,surface.L+(muted?light*.7:-light*.65),surface.C,surface.h+angle);
 t.sidebar=oklchHex(clamp(rgbOklch(t.sidebar).L+light*.7,.15,.99),rgbOklch(t.sidebar).C,source.h+angle);
 t.soft=oklchHex(clamp(rgbOklch(t.soft).L-light*.9,.22,.96),rgbOklch(t.soft).C,source.h+angle);
 t.border=oklchHex(clamp(rgbOklch(t.border).L-light*.5,.25,.92),rgbOklch(t.border).C,source.h+angle);
 }
 if(mode==='contrast'){
   // V2.2.8.49: four distinct contrast directions. Legacy offset/triad ids map to new directions.
   const options={direct:[180,180],split:[150,210],vintage:[138,138],lightness:[200,200],offset:[138,138],triad:[200,200]};
   const directions=['direct','split','vintage','lightness'];
   const sf=clamp(strength,10,75)/75;
   const sat=clamp(saturation,0,100);
   const bright=clamp(brightness,0,100);
   const intensity=strength<=30?.65:strength>=53?1.35:1;
   const satFactor=.72+.56*sat/100;
   const sourceSat=clamp(source.C/.20,0,1);
   const rotation=(v%7-3)*2.2;
   const contrastBg=t.background;
   const compute=(kind)=>{
     const index=directions.indexOf(kind);
     const ix=Math.max(0,index);
     let h=source.h+[180,v%2?210:150,138,200][ix]+rotation;
     let L=ix===0?(source.L<.47?.73:.64):ix===1?(source.L<.5?.75:.72):ix===2?.66:(source.L>.63?.40:.79);
     let C=[.125,.083,.076,.105][ix]*intensity*satFactor*clamp(1.15-.49*sourceSat,.68,1.15);
     L=clamp(L+(bright-50)*.0011,.32,.85);
     C=clamp(C,.018,.215);
     const color=oklchHex(L,C,h);
     const actual=rgbOklch(color);
     const delta=Math.abs((((actual.h-source.h)+540)%360)-180);
     const onText=contrast('#FFFFFF',color)>=4.5?'#FFFFFF':'#182C37';
     const eligible=contrast(onText,color)>=4.5;
     const visualDiff=clamp((Math.abs(actual.L-source.L)*.65+Math.abs(actual.C-source.C)*1.5+delta/360)*1.35,0,1);
     const chroma=clamp(1-Math.abs(actual.C-clamp(source.C*.72,.035,.125))/.17,0,1);
     const visibility=clamp((contrast(color,contrastBg)-1.25)/3.4,0,1);
     const harmony=clamp(1-Math.abs(delta-[180,155,138,200][ix])/130,0,1);
     const penalty=Math.max(0,(source.C+actual.C-.32)*2);
     const score=eligible?clamp(.25*harmony+.30*chroma+.20*visibility+.25*visualDiff-penalty,0,1):0;
     return {kind,color,score:Math.round(score*100),eligible};
   };
   const candidateScores=directions.map(compute).sort((a,b)=>b.score-a.score);
   const normalizedMode=contrastMode==='offset'?'vintage':contrastMode==='triad'?'lightness':contrastMode;
   const actualMode=normalizedMode==='auto'?candidateScores[0].kind:(directions.includes(normalizedMode)?normalizedMode:'split');
   const chosen=compute(actualMode);
   const hue=rgbOklch(chosen.color).h;
   const primaryChroma=clamp(source.C*.70+.025,.032,.135);
   const contrastChroma=rgbOklch(chosen.color).C;
   const variantShift=light*.65;
   const baseHue=source.h;
   // Color identity follows the user base hue. The complementary hue is local UI decoration only.
   // Surfaces remain visually distinct and hue-aware; no hardcoded warm/neutral hue.
   const sourcePower=clamp(source.C/.18,.25,1);
   t.background=oklchHex(clamp(.975+variantShift*.24,.945,.993),clamp(.012+primaryChroma*.20*sourcePower,.012,.045),baseHue);
   t.surface=oklchHex(clamp(.995-variantShift*.10,.967,.998),clamp(.005+primaryChroma*.075,.005,.018),baseHue);
   t.sidebar=oklchHex(clamp(.925+variantShift*.43,.87,.955),clamp(.025+primaryChroma*.30*sourcePower,.020,.080),baseHue);
   t.soft=oklchHex(clamp(.875+variantShift*.26,.82,.94),clamp(.037+primaryChroma*.30,.03,.09),baseHue);
   t.border=oklchHex(clamp(.79+variantShift*.18,.72,.86),clamp(.020+primaryChroma*.17,.018,.045),baseHue);
   t.accent=oklchHex(clamp(.46+variantShift*.22,.38,.58),primaryChroma,baseHue);
   t.secondaryAccent=chosen.color;
   t.secondarySoft=oklchHex(.90,clamp(contrastChroma*.44,.016,.081),hue);
   t.secondaryBorder=oklchHex(.72,clamp(contrastChroma*.64,.026,.13),hue);
   // Use area via component placement (low / normal / high), not by changing surface colors.
   t.selected=t.soft;
   t.hover=oklchHex(.94,clamp(primaryChroma*.27,.015,.047),baseHue);
   t.contrastCoverage=coverage;
   t.contrastMode=actualMode;
   t.contrastScores=candidateScores;
 }

 t.text=readable(t.text,t.background,7);t.text=readable(t.text,t.surface,7);
 t.muted=readable(t.muted,t.background,4.5);t.muted=readable(t.muted,t.surface,4.5);
 t.buttonText=readable(t.buttonText,t.accent,4.5);
 // The exact user-selected HEX is the primary identity in ALL six modes.
 t.accent=hex.toUpperCase();
 t.buttonText=readable(t.buttonText,t.accent,4.5);
 result.checks={textOnBg:contrast(t.text,t.background),textOnCard:contrast(t.text,t.surface),mutedOnBg:contrast(t.muted,t.background),mutedOnCard:contrast(t.muted,t.surface),button:contrast(t.buttonText,t.accent)};
 return result;
}
root.PaletteEngine={MODES,generate,generateVariant,contrast,rgbOklch,oklchHex};if(typeof module!=='undefined')module.exports=root.PaletteEngine;
})(typeof window!=='undefined'?window:globalThis);

