// Собирает страницы всех языков: node build.mjs
// Источник: index.src.html (русский) и i18n.txt (переводы через |, по столбцу на язык).
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const BASE='https://itsdavid71.github.io/chat-raid/'; // поменяй при переезде на свой домен
const codes=['ru','en','es','pt','de'],hl={pt:'pt-BR'};
// суммы донатов 100/300/500, цена Pro в месяц, в год, ноль
const money={ru:['100 ₽','300 ₽','500 ₽','299 ₽','2 490 ₽','0 ₽'],en:['$1','$3','$5','$3.99','$33','$0'],es:['$1','$3','$5','$3.99','$33','$0'],pt:['R$ 5','R$ 15','R$ 25','R$ 19,90','R$ 167','R$ 0'],de:['1 €','3 €','5 €','3,99 €','33 €','0 €']};
const loc={ru:'ru_RU',en:'en_US',es:'es_ES',pt:'pt_BR',de:'de_DE'};
const src=readFileSync('index.src.html','utf8');
const rows=readFileSync('i18n.txt','utf8').trim().split('\n').map(l=>l.split('|'));
const bad=rows.filter(r=>r.length!==codes.length||r.some(c=>!c||/["'`<>{}]/.test(c)));
if(bad.length)throw Error('Ошибка в i18n.txt:\n'+bad.map(r=>r.join('|')).join('\n'));
const names=rows[0],url=c=>BASE+(c==='ru'?'':c+'/');
const alt=(tag='link')=>[...codes.map(c=>[hl[c]||c,url(c)]),['x-default',url('en')]].map(([h,u])=>`<${tag} rel="alternate" hreflang="${h}" href="${u}"${tag==='link'?'':'/'}>`);
codes.forEach((lang,i)=>{
 const rel=c=>(lang==='ru'?'./':'../')+(c==='ru'?'':c+'/');
 let s=src;
 const put=(a,b)=>{if(!s.includes(a))throw Error('Нет в шаблоне: '+a);s=s.replaceAll(a,()=>b)};
 if(lang!=='ru'){
  const m=money[lang],dict=new Map(rows.slice(1).map(r=>[r[0],r[i]])),miss=new Set;
  s=s.replace(/\/\*[^*]*[А-Яа-я][^*]*\*\/\n?/g,'').replace(/^\/\/.*\n/gm,'');
  put('${n} ₽',`\${({100:'${m[0]}',300:'${m[1]}',500:'${m[2]}'})[n]}`);
  put('<b>100 ₽</b>',`<b>${m[0]}</b>`);put('<b>300 ₽</b>',`<b>${m[1]}</b>`);put('<b>500 ₽</b>',`<b>${m[2]}</b>`);
  put('2 490 ₽',m[4]);put('299 ₽',m[3]);put('>0 ₽<',`>${m[5]}<`);
  put("['Twitch','Kick','VK']","['Twitch','Kick','YouTube']");put("VK:'#7ab8ff'","YouTube:'#ff9a94'");
  put('<html lang="ru">',`<html lang="${hl[lang]||lang}">`);
  s=s.replace(/[^<>"'`{}\n]*[А-Яа-яЁё][^<>"'`{}\n]*/g,t=>{const k=t.replace(/^[ $]+|[ $]+$/g,''),v=dict.get(k);if(!v){miss.add(k);return t}return t.replace(k,()=>v)});
  if(miss.size)throw Error(`${lang}: нет перевода\n`+[...miss].join('\n'));
  if(/₽/.test(s))throw Error(lang+': осталась сумма в рублях');
 }
 const txt=re=>s.match(re)[1],title=txt(/<title>(.*?)<\/title>/),desc=txt(/name="description" content="(.*?)"/),brand=rows.find(r=>r[0]==='Рейд чата')[i];
 const faq=[...s.matchAll(/<summary>(.*?)<\/summary><p>(.*?)<\/p>/g)].map(([,q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}));
 if(faq.length<3)throw Error('Не нашёл вопросы для разметки');
 const ld={'@context':'https://schema.org','@graph':[{'@type':'WebSite','@id':url(lang)+'#site',name:brand,url:url(lang),inLanguage:hl[lang]||lang,description:desc},{'@type':'FAQPage','@id':url(lang)+'#faq',inLanguage:hl[lang]||lang,mainEntity:faq}]};
 const img=`${BASE}og/${lang}.jpg`;
 put('<!--SEO-->',[`<link rel="canonical" href="${url(lang)}">`,...alt(),
  '<meta name="robots" content="index,follow,max-image-preview:large">',
  `<link rel="icon" type="image/png" href="${rel('ru')}icon.png">`,`<link rel="apple-touch-icon" href="${rel('ru')}icon.png">`,'<meta name="theme-color" content="#153f46">',
  '<meta property="og:type" content="website">',`<meta property="og:site_name" content="${brand}">`,`<meta property="og:title" content="${title}">`,`<meta property="og:description" content="${desc}">`,`<meta property="og:url" content="${url(lang)}">`,`<meta property="og:image" content="${img}">`,'<meta property="og:image:width" content="1200">','<meta property="og:image:height" content="630">',`<meta property="og:locale" content="${loc[lang]}">`,...codes.filter(c=>c!==lang).map(c=>`<meta property="og:locale:alternate" content="${loc[c]}">`),
  '<meta name="twitter:card" content="summary_large_image">',`<script type="application/ld+json">${JSON.stringify(ld)}</script>`].join('\n'));
 put('<!--LANGSELECT-->',`<select id="lang" aria-label="Language" autocomplete="off">${codes.map((c,j)=>`<option value="${rel(c)}"${c===lang?' selected':''}>${names[j]}</option>`).join('')}</select>`);
 put('<!--LANGLINKS-->',codes.map((c,j)=>c===lang?'':`<a href="${rel(c)}" lang="${hl[c]||c}">${names[j]}</a>`).join(''));
 if(lang!=='ru')mkdirSync(lang,{recursive:true});
 writeFileSync((lang==='ru'?'':lang+'/')+'index.html',s);
});
writeFileSync('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${codes.map(c=>`<url><loc>${url(c)}</loc>\n${alt('xhtml:link').join('\n')}\n</url>`).join('\n')}\n</urlset>\n`);
console.log('Готово:',codes.join(', '));
