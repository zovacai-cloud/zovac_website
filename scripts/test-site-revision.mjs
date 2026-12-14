import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dayKey,monthDays,shiftMonth} from '../src/lib/meeting-calendar.ts';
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
check('homepage sequence follows the requested order without extra proof/booking sections',()=>{
 const app=readFileSync('src/App.tsx','utf8');
 const order=['<Hero />','<ServicePages />','<CaseStudies />','<Budget />','<Process />','<Founder />','<Questions />','<Contact />'];
 for(let i=1;i<order.length;i++)assert.ok(app.indexOf(order[i-1])<app.indexOf(order[i]));
 assert.ok(!app.includes('<Meeting />'));
 const services=readFileSync('src/sections/ServicePages.tsx','utf8');
 assert.ok(!services.includes('Product audits:'));assert.ok(!services.includes('From a real project'));
});
check('hero leads with automation and has no booking CTA; menu leads to contact',()=>{
 const hero=readFileSync('src/sections/Hero.tsx','utf8');assert.ok(hero.includes('Automate daily work.'));assert.ok(hero.includes('Solve internal challenges.'));
 assert.ok(hero.indexOf('Automate daily work.')<hero.indexOf('websites'));assert.ok(!hero.includes('<a '));assert.ok(!hero.includes('Show us one real example'));
 const header=readFileSync('src/sections/Header.tsx','utf8');assert.ok(header.includes("label: 'CONTACT US', id: 'contact'"));assert.ok(!header.includes('20-MIN CALL'));
});
check('media stays visible but has no enquiry choices or dedicated contact actions',()=>{
 for(const file of ['src/sections/ServicePages.tsx','src/sections/Footer.tsx','public/sitemap.xml'])assert.ok(readFileSync(file,'utf8').includes('media-production'));
 assert.ok(!readFileSync('src/sections/Contact.tsx','utf8').includes('media-production'));
 const media=readFileSync('media-production/index.html','utf8');for(const text of ['#contact','#process-booking','mailto:','wa.me/','class="cta"'])assert.ok(!media.includes(text));
});
console.log(`${checks} calendar/content checks passed.`);
