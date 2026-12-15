// Product Page Optimization (grundregel 13, Carl 12-14): A/B-test av skärmbilderna på produktsidan via ASC API v2.
// Apple visar originalet och upp till tre varianter för olika besökare och räknar nedladdningar per variant.
// Skärmbilder kräver inget nytt bygge; en ikonvariant kräver att ikonen ligger i bygget som alternativ ikon
// (CFBundleAlternateIcons / ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES) och anges som appIconName på varianten.
// Nyckeln (94H7H2CY53, App Manager) läses bara för att signera anropen – skrivs aldrig ut.
//
//   node app/tools/asc-ppo.mjs lage                   experimenten, varianterna och deras bilder
//   node app/tools/asc-ppo.mjs skapa                  experimentet + varianterna + ett språk per variant och språk
//   node app/tools/asc-ppo.mjs bilder [variant]       laddar upp app/store/ppo-<variant>/<språk>/ (rita-skarmbilder.mjs --variant)
//   node app/tools/asc-ppo.mjs skicka <version>       experimentet till App Review (en reviewSubmission med bara experimentet);
//                                                     stoppar om <version> inte är READY_FOR_SALE eller en nyare väntar
//   node app/tools/asc-ppo.mjs starta <version>       startar testet när Apple godkänt det (started: true), samma kontroll
//   ORDNING: 1.1 skickas in 15 dec – testet skickas in först när 1.1 är ute: skicka 1.1, sedan starta 1.1.
//   En ny version släppt under testet avbryter det; då: lage → skapa/bilder igen vid behov → skicka <ny version>.
//   node app/tools/asc-ppo.mjs stoppa                 avslutar testet (görs i ASC: välj vinnaren och «Apply treatment»)
//
// Testet «Skarmbilder: egen burgare eller kvallen (dec 2026)» (Burger Tycoon, 15 dec): originalet (dinern i full gång först) mot
//   design = burgarverkstaden först (egen burgare, smakprofil, betyg per kundgrupp)
//   kvall  = kvällen och affären först (resultat, anställa kock/servitör)
// Bilderna: PPO=design|kvall node tools/storebilder.mjs en|sv → app/store/ppo-<variant>/<en|sv>/ (övriga språk får en, som originalet).
// trafficProportion 66: två tredjedelar av besökarna ser en variant (delas lika), en tredjedel originalet.
//
// UTVÄRDERING: tidigast efter 14 dagar, gärna 4–6 veckor (Burger Tycoon har få besök per dag). Läs resultatet i
// App Store Connect → appen → Product Page Optimization → testet: konvertering per variant och «Improvement» med
// sannolikhet. API:t ger inte siffrorna. Byt bara om Apple visar en variant som «performing better» med hög
// sannolikhet (≈90 %). Annars: låt originalet vara kvar. Vinnaren görs till standard i ASC («Apply treatment») och
// testet avslutas, eller så kopieras variantens bilder till nästa version med asc-app.mjs bilder --om --mapp ppo-<variant>.
// Ett test i taget per app; testet slutar av sig självt efter 90 dagar. En ny version som släpps under testet avbryter det,
// så lägg testet mellan två versioner (eller vänta med nästa släpp tills resultatet är säkert).
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const APPDIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6846572060';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n - 60, exp: n + 1080, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
// tornets gemensamma paus (_lock/asc-paus.json) och högst ett anrop var 3:e sekund, som asc-gamecenter.mjs
let senast = 0;
async function call(method, p, body, forsok = 0) {
  for (;;) {
    let till = 0; try { till = JSON.parse(fs.readFileSync('D:/GamesProjects/_lock/asc-paus.json', 'utf8')).till || 0; } catch { /* ingen paus */ }
    if (Date.now() >= till) break;
    console.log(`ASC-paus (tornet) till ${new Date(till).toLocaleTimeString('sv-SE')} – väntar`);
    await new Promise((res) => setTimeout(res, Math.min(till - Date.now() + 1000, 60000)));
  }
  const vanta = senast + 3000 - Date.now(); if (vanta > 0) await new Promise((res) => setTimeout(res, vanta));
  senast = Date.now();
  let r;
  try { r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); }
  catch (e) { if (forsok < 5) { console.log(`nätfel (${e.cause?.code || e.message}) – försöker igen om 20 s`); await new Promise((ok) => setTimeout(ok, 20000)); return call(method, p, body, forsok + 1); } throw e; }
  if (r.status === 429 && forsok < 20) { await new Promise((ok) => setTimeout(ok, 60000)); return call(method, p, body, forsok + 1); }
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
const get = (p) => call('GET', p);
async function alla(p) { const out = []; let next = p; while (next) { const j = await get(next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const rel = (type, id) => ({ data: { type, id } });

export const TEST = { namn: 'Skarmbilder: egen burgare eller kvallen (dec 2026)', trafik: 66, varianter: { design: 'Egen burgare forst', kvall: 'Kvallen forst' } };
// ASC-språk → bildmapp (de 13 nya språken har engelska bilder, precis som originalet)
const MAPP = { 'en-US': 'en', sv: 'sv', 'de-DE': 'en', 'fr-FR': 'en', 'es-ES': 'en', it: 'en', 'pt-BR': 'en', 'nl-NL': 'en', no: 'en', da: 'en', fi: 'en', pl: 'en', tr: 'en', id: 'en', cs: 'en' };
const BILDSET = [{ typ: 'APP_IPHONE_67', prefix: 'iphone69-' }, { typ: 'APP_IPHONE_65', prefix: 'iphone65-' }, { typ: 'APP_IPAD_PRO_3GEN_129', prefix: 'ipad-' }];

const experiment = async () => (await alla(`/v1/apps/${APP}/appStoreVersionExperimentsV2?limit=50`)).find((e) => e.attributes.name === TEST.namn);
const varianter = (ex) => alla(`/v2/appStoreVersionExperiments/${ex.id}/appStoreVersionExperimentTreatments?limit=50`);
const sprakAv = (t) => alla(`/v1/appStoreVersionExperimentTreatments/${t.id}/appStoreVersionExperimentTreatmentLocalizations?limit=50`);

async function lage() {
  const ex = await alla(`/v1/apps/${APP}/appStoreVersionExperimentsV2?limit=50`);
  if (!ex.length) console.log('inga experiment');
  for (const e of ex) {
    const a = e.attributes;
    console.log(`${e.id} «${a.name}» ${a.state} trafik ${a.trafficProportion}% start ${a.startDate || '-'} slut ${a.endDate || '-'} ${a.reviewRequired ? '(granskning krävs)' : ''}`);
    for (const t of await varianter(e)) {
      const lok = await sprakAv(t);
      const n = {};
      for (const l of lok) for (const s of await alla(`/v1/appStoreVersionExperimentTreatmentLocalizations/${l.id}/appScreenshotSets?limit=10`)) {
        const b = await alla(`/v1/appScreenshotSets/${s.id}/appScreenshots?limit=20`);
        const k = `${s.attributes.screenshotDisplayType}=${b.length}${b.some((x) => x.attributes.assetDeliveryState?.state !== 'COMPLETE') ? '!' : ''}`;
        (n[k] ||= []).push(l.attributes.locale);
      }
      console.log(`  variant ${t.id} «${t.attributes.name}» ${lok.length} språk`);
      for (const [k, v] of Object.entries(n)) console.log(`    ${k}: ${v.length} (${v.join(' ')})`);
    }
  }
}

async function skapa() {
  let ex = await experiment();
  if (!ex) {
    ex = (await call('POST', '/v2/appStoreVersionExperiments', { data: { type: 'appStoreVersionExperiments', attributes: { name: TEST.namn, platform: 'IOS', trafficProportion: TEST.trafik }, relationships: { app: rel('apps', APP) } } })).data;
    console.log(`✓ experiment ${ex.id}`);
  } else console.log(`- experimentet finns: ${ex.id} ${ex.attributes.state}`);
  const har = await varianter(ex);
  for (const [id, namn] of Object.entries(TEST.varianter)) {
    let t = har.find((x) => x.attributes.name === namn);
    if (!t) {
      t = (await call('POST', '/v1/appStoreVersionExperimentTreatments', { data: { type: 'appStoreVersionExperimentTreatments', attributes: { name: namn }, relationships: { appStoreVersionExperimentV2: rel('appStoreVersionExperiments', ex.id) } } })).data;
      console.log(`✓ variant ${id} ${t.id}`);
    } else console.log(`- variant ${id} finns: ${t.id}`);
    const lok = await sprakAv(t);
    let nya = 0;
    for (const locale of Object.keys(MAPP)) {
      if (lok.some((l) => l.attributes.locale === locale)) continue;
      try {
        await call('POST', '/v1/appStoreVersionExperimentTreatmentLocalizations', { data: { type: 'appStoreVersionExperimentTreatmentLocalizations', attributes: { locale }, relationships: { appStoreVersionExperimentTreatment: rel('appStoreVersionExperimentTreatments', t.id) } } });
        nya++;
      } catch (e) {
        // testet följer versionen som är ute: ett språk den saknar (1.0 har bara en-US och sv) läggs till med skapa när 1.1 är ute
        if (e.status === 409 && /not configured in app version/.test(e.message)) { console.log(`  - ${locale}: inte i versionen som är ute än`); continue; }
        throw e;
      }
    }
    console.log(`  ${id}: ${nya} nya språk (${lok.length + nya} totalt)`);
  }
}

async function laddaUpp(setId, fil) {
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await call('POST', '/v1/appScreenshots', { data: { type: 'appScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { appScreenshotSet: rel('appScreenshotSets', setId) } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen av ${fileName}: ${u.status}`);
  }
  await call('PATCH', `/v1/appScreenshots/${r.data.id}`, { data: { type: 'appScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 40; i++) {
    await new Promise((ok) => setTimeout(ok, 3000));
    const st = (await get(`/v1/appScreenshots/${r.data.id}`)).data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') return 'COMPLETE';
    if (st?.state === 'FAILED') return `FAILED ${JSON.stringify(st.errors)}`;
  }
  return 'väntar fortfarande';
}

async function bilder(bara) {
  const ex = await experiment();
  if (!ex) throw new Error('experimentet finns inte – kör skapa först');
  const har = await varianter(ex);
  for (const [id, namn] of Object.entries(TEST.varianter)) {
    if (bara && bara !== id) continue;
    const t = har.find((x) => x.attributes.name === namn);
    if (!t) throw new Error(`variant ${id} saknas – kör skapa`);
    for (const l of await sprakAv(t)) {
      const mapp = path.join(APPDIR, 'store', `ppo-${id}`, MAPP[l.attributes.locale] || 'en');
      if (!fs.existsSync(mapp)) { console.log(`✗ ${id} ${l.attributes.locale}: ${mapp} saknas`); process.exitCode = 1; continue; }
      const sets = await alla(`/v1/appStoreVersionExperimentTreatmentLocalizations/${l.id}/appScreenshotSets?limit=10`);
      for (const B of BILDSET) {
        const filer = fs.readdirSync(mapp).filter((f) => f.startsWith(B.prefix) && f.endsWith('.png')).sort((a, b) => parseInt(a.split('-')[1]) - parseInt(b.split('-')[1])).slice(0, 10);
        if (!filer.length) continue;
        let set = sets.find((s) => s.attributes.screenshotDisplayType === B.typ);
        if (!set) set = (await call('POST', '/v1/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: B.typ }, relationships: { appStoreVersionExperimentTreatmentLocalization: rel('appStoreVersionExperimentTreatmentLocalizations', l.id) } } })).data;
        const gamla = await alla(`/v1/appScreenshotSets/${set.id}/appScreenshots?limit=20`);
        // Apple kopierar originalets bilder (samma filnamn) till en ny variant: hoppa bara över när md5 är variantens egna (--om byter ändå)
        if (!process.argv.includes('--om') && gamla.length === filer.length && gamla.every((g, i) => g.attributes.fileName === filer[i] && g.attributes.assetDeliveryState?.state === 'COMPLETE' && g.attributes.sourceFileChecksum === crypto.createHash('md5').update(fs.readFileSync(path.join(mapp, filer[i]))).digest('hex'))) { console.log(`- ${id} ${l.attributes.locale} ${B.typ}: redan uppladdade`); continue; }
        for (const g of gamla) await call('DELETE', `/v1/appScreenshots/${g.id}`);
        const res = [];
        for (const f of filer) res.push(await laddaUpp(set.id, path.join(mapp, f)));
        const fel = res.filter((x) => x !== 'COMPLETE');
        console.log(`${fel.length ? '✗' : '✓'} ${id} ${l.attributes.locale} ${B.typ}: ${filer.length} bilder${fel.length ? ' ' + fel.join(', ') : ''}`);
        if (fel.length) process.exitCode = 1;
      }
    }
  }
}

// Testet visas på den version som är ute. Släpps en ny version medan ett test går avbryts testet, så skicka/starta
// kräver versionen som argument och att den är READY_FOR_SALE (och att ingen nyare version väntar i granskningen).
async function kollaVersion(ver) {
  if (!/^\d+\.\d+(\.\d+)?$/.test(ver || '')) throw new Error('ange versionen som testet ska gå på, t.ex. 1.1');
  const v = await alla(`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=10`);
  const den = v.find((x) => x.attributes.versionString === ver);
  if (den?.attributes.appStoreState !== 'READY_FOR_SALE') throw new Error(`${ver} är ${den?.attributes.appStoreState || 'okänd'} – vänta tills den är READY_FOR_SALE`);
  const vantar = v.filter((x) => ['WAITING_FOR_REVIEW', 'IN_REVIEW', 'PENDING_DEVELOPER_RELEASE', 'PROCESSING_FOR_APP_STORE'].includes(x.attributes.appStoreState));
  if (vantar.length) throw new Error(`${vantar.map((x) => x.attributes.versionString).join(', ')} väntar på att släppas – testet skulle avbrytas; vänta`);
  console.log(`version ${ver} är ute – ok`);
}

async function skicka() {
  await kollaVersion(a1);
  const ex = await experiment();
  if (!ex) throw new Error('experimentet finns inte');
  // en egen reviewSubmission (ett pågående appversions-inskick får inte blandas in)
  const oppna = (await alla(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&limit=50`)).filter((s) => ['READY_FOR_REVIEW'].includes(s.attributes.state));
  let sub = null;
  for (const s of oppna) {
    const items = await alla(`/v1/reviewSubmissions/${s.id}/items?limit=50`);
    if (!items.length) { sub = s; break; }
  }
  sub ||= (await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: rel('apps', APP) } } })).data;
  await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', sub.id), appStoreVersionExperimentV2: rel('appStoreVersionExperiments', ex.id) } } });
  await call('PATCH', `/v1/reviewSubmissions/${sub.id}`, { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } });
  console.log(`✓ experimentet ${ex.id} inskickat (${sub.id})`);
}

async function satt(attributes, text) {
  const ex = await experiment();
  if (!ex) throw new Error('experimentet finns inte');
  await call('PATCH', `/v2/appStoreVersionExperiments/${ex.id}`, { data: { type: 'appStoreVersionExperiments', id: ex.id, attributes } });
  console.log(`✓ ${text} (${ex.id})`);
}

const [, , cmd = 'lage', a1] = process.argv.filter((x) => !x.startsWith('--'));
const K = { lage, skapa, bilder: () => bilder(a1), skicka, starta: async () => { await kollaVersion(a1); await satt({ started: true }, 'testet startat'); }, stoppa: () => satt({ started: false }, 'testet stoppat') };
if (!K[cmd]) { console.error(`okänt kommando ${cmd}: ${Object.keys(K).join(' | ')}`); process.exit(1); }
await K[cmd]();
