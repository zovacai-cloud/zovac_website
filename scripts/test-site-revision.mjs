import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dayKey,freeWeeks,monthDays,shiftMonth} from '../src/lib/meeting-calendar.ts';
let checks=0;
function check(name,fn){fn();checks++;console.log('✓ '+name);}
check('calendar handles Monday-first layout and leap-year dates',()=>{
 const feb=monthDays('2028-02');assert.equal(feb[0],null);assert.equal(feb[1],'2028-02-01');assert.equal(feb.at(-1),'2028-02-29');
 const dec=monthDays('2026-12');assert.equal(dec[0],null);assert.equal(dec[1],'2026-12-01');assert.equal(dec.at(-1),'2026-12-31');
});
check('date grouping uses meeting timezone at a UTC day boundary',()=>{
 assert.equal(dayKey('2026-12-14T21:00:00Z','Asia/Kolkata'),'2026-12-15');
 assert.equal(dayKey('2026-12-14T21:00:00Z','America/New_York'),'2026-12-14');
 assert.equal(shiftMonth('2026-12',1),'2027-01');assert.equal(shiftMonth('2027-01',-1),'2026-12');
});
check('calendar shows only whole weeks that contain free dates',()=>{
 const weeks=freeWeeks(['2027-01-05','2026-12-30']);assert.deepEqual([weeks.length,weeks[0][0],weeks[1][6]],[2,'2026-12-28','2027-01-10']);assert.deepEqual(freeWeeks([]),[]);
});
check('homepage sequence follows the requested order without extra proof/booking sections',()=>{
 const app=readFileSync('src/App.tsx','utf8');
 const order=['<Hero />','<NewService />','<ServicePages />','<CaseStudies />','<Budget />','<Process />','<Founder />','<Questions />','<Contact />'];
 for(let i=1;i<order.length;i++)assert.ok(app.indexOf(order[i-1])<app.indexOf(order[i]));
 assert.ok(!app.includes('<Meeting />'));
 const services=readFileSync('src/sections/ServicePages.tsx','utf8');
 assert.ok(!services.includes('Product audits:'));assert.ok(!services.includes('From a real project'));
});
check('hero leads with automation and its red banner opens that service; menu leads to contact',()=>{
 const hero=readFileSync('src/sections/Hero.tsx','utf8');assert.ok(hero.includes('Automate daily work.'));assert.ok(hero.includes('Solve internal challenges.'));
 assert.ok(hero.indexOf('Automate daily work.')<hero.indexOf('websites'));assert.ok(hero.includes('<a href="/workflow-automation/"'));assert.ok(!hero.includes('Show us one real example'));
 const header=readFileSync('src/sections/Header.tsx','utf8');assert.ok(header.includes("label: 'CONTACT US', id: 'contact'"));assert.ok(!header.includes('20-MIN CALL'));
});
check('demo video service is linked everywhere and its form works before and after the script is deployed',()=>{
 for(const file of ['src/sections/ServicePages.tsx','src/sections/NewService.tsx','src/sections/Footer.tsx','public/sitemap.xml','vite.config.ts','netlify.toml'])assert.ok(readFileSync(file,'utf8').includes('product-demo-videos'),file);
 const contact=readFileSync('src/sections/Contact.tsx','utf8'),script=readFileSync('apps-script/Code.gs','utf8');
 assert.ok(contact.includes("'product-demo-videos': servicesList[3]"));
 const [,name,older]=/service === '([^']+)' \? '([^']+)'/.exec(contact);for(const text of [name,older])assert.ok(script.includes(`'${text}'`));
 const page=readFileSync('product-demo-videos/index.html','utf8');
 for(const text of ['/?service=product-demo-videos#contact','mailto:','wa.me/','class="cta"','0jH2vjeskLQ','K56v_hRrSJ8','wioY8SwnIZo'])assert.ok(page.includes(text),text);
 assert.ok(page.indexOf('data-lead="0jH2vjeskLQ"')<page.indexOf('data-video="K56v_hRrSJ8"'));assert.ok(!/coming soon|\bluna\b|\bcrumb\b/i.test(page));
});
check('every indexed page has its own title, description, canonical address, valid data and a sitemap entry',()=>{
 const map=readFileSync('public/sitemap.xml','utf8'),titles=new Set();
 const pages=['','product-demo-videos/','workflow-automation/','software-web-development/','website-development/','guides/what-should-a-small-team-automate-first/','guides/how-to-make-a-product-demo-video/'];
 for(const page of pages){const html=readFileSync(page+'index.html','utf8'),url='https://zovac.netlify.app/'+page;
  assert.ok(map.includes(`<loc>${url}</loc>`),page);assert.ok(html.includes(`rel="canonical" href="${url}"`),page);assert.ok(/name="description" content="[^"]{60,}"/.test(html),page);assert.ok(!/noindex/.test(html),page);
  titles.add(/<title>(.*?)<\/title>/.exec(html)[1]);for(const [,data] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))JSON.parse(data);
  assert.ok(!/href="\/(?:media-production|product-demo-videos|workflow-automation|website-development|software-web-development)"/.test(html),page+' links without the final slash');}
 assert.equal(titles.size,pages.length);
});
console.log(`${checks} calendar/content checks passed.`);
