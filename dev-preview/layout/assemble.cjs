// DEV PREVIEW ONLY. Builds layout.json (the page list) from the agents' page splits.
// Questions removed in trim.json are stripped by the generator, so they can stay listed here.
const fs = require('fs');
const Q = require('./questions.json');
const p1 = require('./pages-1.json'), p2 = require('./pages-2.json'), p3 = require('./pages-3.json');
const all = [...p1, ...p2, ...p3];
const pick = (key) => { const p = all.find((x) => x.key === key); if (!p) throw new Error('no page ' + key); return p; };
const stepCodes = (step, re) => Q.filter((q) => q.step === step && (!re || re.test(q.code))).map((q) => q.code);
const merge = (key, title, subtitle, parts) => ({ key, title, subtitle, sections: parts.map(([t, codes]) => ({ title: t, codes })) });

const L = [
  merge('OPEN', 'About you and your household', 'A few quick questions about your home and how you deal with the HOA. Your answers decide which questions come next.', [['About your household', stepCodes('s1')], ['About you and how you use HOA services', stepCodes('s2')]]),
  { step: 's7', subtitle: 'How easy is it to reach the HOA today? Answer each question for your unit.' },
  { key: 'GATE', title: 'Visitors and security at the gate', subtitle: 'How visitors and deliveries get in, and how that goes.', codes: [...pick('P-1').codes, ...pick('P-2').codes] },
  merge('M-AMEN', 'Amenities', 'Booking the clubhouse, court or pool, paying for it, and what goes wrong.', [[pick('AM-1').title, pick('AM-1').codes], [pick('AM-2').title, pick('AM-2').codes]]),
  merge('DF-AV', 'Forms, printing, and the automatic form check', 'How you get, print and sign HOA forms, and whether a quick automatic check on your form would help.', [['Forms, printing, and signatures', stepCodes('s23')], ['Automatic form check', stepCodes('s24')]]),
  pick('AN-1'), pick('AN-2'), pick('AN-3'),
  merge('M-OWNER', 'Homeowner matters and renting out your unit', 'Questions for homeowners, and for owners who rent out their unit.', [['Homeowner matters', stepCodes('s11', /^H/)], ['Renting out your unit', stepCodes('s17')]]),
  merge('M-TENANT', 'Tenant matters and subdivision rules', 'Questions for tenants about living here and learning the rules.', [['Tenant matters', stepCodes('s11', /^T/)], [pick('TO-1').title, pick('TO-1').codes]]),
  pick('TO-2'),
  merge('M-CONCERN', 'Neighborhood concerns', 'What bothers you in the neighborhood and how complaints are handled.', [[pick('CC-1').title, pick('CC-1').codes], [pick('CC-2').title, pick('CC-2').codes]]),
  { step: 's15' },
  merge('M-DIGITAL', 'Digital access', 'Your devices and internet, and how comfortable you feel online.', [[pick('B-1').title, pick('B-1').codes], [pick('B-2').title, pick('B-2').codes]]),
  { step: 's26' },
  merge('FEAT', 'Feature interest', 'How much each possible online HOA service would matter to you, and what you would want first.', [
    ['How important is each feature?', ['FN1', 'FN2', 'FN3', 'FN4', 'FN6', 'FN8', 'FN9', 'FN10', 'FN11', 'FN12', 'FN13']],
    ['Your priorities', ['F7', 'F8', 'F9', 'FN14', 'FN15', 'FN16', 'F10']],
  ]),
  { step: 's25' },
  merge('M-PRIVACY', 'ID checks, registration and data privacy', 'How ID and registration would work, and how your data is protected.', [['ID checks and registration', pick('R-1').codes], ['Data privacy', pick('R-2').codes]]),
  merge('M-ACCESS', 'Accessibility needs', 'Needs in your household and the support that would help.', [[pick('AC-1').title, pick('AC-1').codes], [pick('AC-2').title, pick('AC-2').codes]]),
  { step: 's13' },
];
fs.writeFileSync(__dirname + '/layout.json', JSON.stringify(L, null, 1));
console.log(L.length + ' pages');
