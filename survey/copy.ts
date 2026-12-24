/** Date of the privacy notice below; stored with each response. Bump when the notice changes. */
export const CONSENT_NOTICE_VERSION = '2026-12-20';

/**
 * Copy for the welcome, consent, resume, and thank-you screens. `**bold**`
 * marks the parts a resident should not miss. Each English line has its
 * Tagalog twin in COPY_FIL with the same phrases marked.
 */
export const COPY = {
  welcomeIntro:
    'This survey is part of a capstone study by **BSIT students of the University of Batangas, Lipa Campus**. The study looks at how online services could make everyday transactions easier for residents of Camella Homes Lipa, including residents who find it hard to visit the HOA office. The study team is exploring a possible collaboration with the Homeowners Association. This is a **student survey and is not an official HOA survey**.',
  welcomeTime: 'The survey takes **at least 15 minutes**. Your answers are anonymous.',
  alreadySent:
    'A response was already sent from this device. Continue only if you are a different person. This reminder cannot block a second response.',
  resume: 'Your answers so far are saved on this device. Starting the survey again erases them.',
  reconsent:
    'The data privacy notice was updated after you saved these answers. Please read it and confirm both statements again to continue. Your answers are kept.',
  welcomeSummary: 'This survey is a capstone study by fourth-year Information Technology students of the University of Batangas, Lipa Campus. It takes **at least 15 minutes** to complete.',
  welcomePoint1: 'Taking part is **voluntary**, and you may stop at any time before you send your answers.',
  welcomePoint2: 'The survey questions do not ask for your name or any contact details.',
  welcomePoint3: 'The survey does ask for your **age group** and whether you have a **disability**, which the law treats as sensitive information, and you may choose "Prefer not to say" for either one.',
  welcomePoint4: 'Only the research team and its adviser can see individual answers, and the results are reported as totals, which may be shared with the Homeowners Association.',
  welcomePoint5: 'Leaving contact details for a follow-up interview is **optional**, and they are kept separate from your answers.',
  consentAgree: 'I have read the summary above and agree to take part, in accordance with the Data Privacy Act of 2012 (Republic Act No. 10173).',
  consentEligible: 'I am at least 18 years old and live in a home in Camella Homes Lipa, owned or rented.',
  privacyMore: 'Read the full data privacy notice',
  privacyTitle: 'Data privacy notice',
  privacyPurpose: '**Why we ask.** This survey is for a capstone study by fourth-year Information Technology students. We use your answers only for this study, with your consent, under the Data Privacy Act of 2012 (Republic Act No. 10173).',
  privacyChoice: '**Your choice.** Taking part is voluntary. You may stop at any time before you send your answers. Questions with a red asterisk need an answer before you can continue.',
  privacyData: '**What the survey asks.** The survey questions do not ask for your name, address, email, or phone number. They do ask for your age group and any disability, which the law treats as sensitive information. You may choose "Prefer not to say" for both. We also record the date you sent your answers and whether you used a phone or a computer.',
  privacyInterview: '**If you want a follow-up interview.** This is optional. We will ask what name to call you, your email, how you would like to be addressed, and when and how you prefer to meet. These are saved separately from your survey answers and used only to arrange the interview.',
  privacyAnonymity: '**How results are shown.** Your survey answers are not saved with your name. We report them as totals and averages, and remove names from written comments before using them. Please do not write names in your answers. Because we cannot tell which answers are yours, we cannot change or delete them after you send them. Combined results may be shared with the Homeowners Association.',
  privacyStorage: '**Who can see it and when it is deleted.** Only the research team and its adviser can see your answers and contact details. Both are deleted by the end of the capstone study. Answers saved in this browser stay on your device until you send them. On a shared device, clear them when you are done.',
  privacyContact: 'Questions about your data? Contact us through the',
  privacyContactLink: 'inquiry form',

  thanksTitle: 'Thank you for answering.',
  thanksLead:
    'Your response was **submitted and saved**. Thank you for giving your time to this study. Every answer helps us understand what **Camella Homes Lipa residents** need most.',
  thanksInterview:
    'Your interview interest was **saved separately** from your survey answers. We will **email you ahead of time** before scheduling anything.',
  nextTitle: 'What happens next',
  next1Title: 'Your answers are combined',
  next1Body:
    'Your response is **anonymous**. It is added to everyone else\'s and reported only as **group totals**, such as percentages and averages.',
  next2Title: 'The study team reviews the results',
  next2Body:
    'The BSIT study team looks for the **most common needs and problems** among residents, and which online services could help most.',
  next3Title: 'Findings may be shared',
  next3Body:
    'Findings may be shared with the **Homeowners Association** as part of a possible collaboration. Shared findings are combined results and do not show which answers were yours.',
  goodTitle: 'Good to know',
  good1: '**You do not need to do anything else.** Your answers are already saved.',
  good2: 'Your saved draft was **cleared from this device** after you submitted.',
  shareTitle: 'Help us reach more residents',
  shareBody:
    'Know a neighbor who has not answered yet? **Share the survey link** with them. Each person answers once, for themselves.',
  linkLabel: 'Survey link',
  copyLink: 'Copy survey link',
  linkCopied: 'Link copied',
  backHome: 'Back to the homepage',
} as const;

export const COPY_FIL: Record<string, string> = {
  [COPY.linkLabel]: 'Link ng survey',
  [COPY.welcomeIntro]:
    'Ang survey na ito ay bahagi ng capstone study ng mga **mag-aaral ng BSIT ng University of Batangas, Lipa Campus**. Tinitingnan ng pag-aaral kung paano mapapadali ng mga online na serbisyo ang pang-araw-araw na transaksyon ng mga residente ng Camella Homes Lipa, kasama ang mga residenteng nahihirapang pumunta sa opisina ng HOA. Sinusuri ng grupo ang posibleng pakikipagtulungan sa Homeowners Association. Ito ay **survey ng mga mag-aaral at hindi opisyal na survey ng HOA**.',
  [COPY.welcomeTime]:
    'Tumatagal ang survey nang **hindi bababa sa 15 minuto**. Anonymous ang iyong mga sagot.',
  [COPY.alreadySent]:
    'May naipadala nang sagot mula sa device na ito. Magpatuloy lamang kung ibang tao ka. Hindi hinaharang ng paalalang ito ang pangalawang sagot.',
  [COPY.reconsent]:
    'Na-update ang paunawa sa pagkapribado ng datos matapos mong i-save ang mga sagot na ito. Pakibasa ito at kumpirmahing muli ang dalawang pahayag upang makapagpatuloy. Mananatili ang iyong mga sagot.',
  [COPY.resume]:
    'Ang mga sagot mo sa ngayon ay nase-save sa device na ito. Ang pagsisimulang muli ng survey ay magbubura sa mga ito.',
  [COPY.welcomeSummary]: 'Ang survey na ito ay capstone study ng mga fourth-year na estudyante ng Information Technology ng University of Batangas, Lipa Campus. Aabot ito ng **hindi bababa sa 15 minuto**.',
  [COPY.welcomePoint1]: '**Kusang-loob** ang pagsali, at puwede kayong huminto anumang oras bago ninyo ipadala ang inyong mga sagot.',
  [COPY.welcomePoint2]: 'Hindi hinihingi ng mga tanong ng survey ang inyong pangalan o anumang contact details.',
  [COPY.welcomePoint3]: 'Tinatanong ng survey ang inyong **age group** at kung mayroon kayong **kapansanan**, na itinuturing ng batas na sensitibong impormasyon, at maaari ninyong piliin ang "Mas gusto kong hindi sabihin" sa alinman sa dalawa.',
  [COPY.welcomePoint4]: 'Tanging ang research team at ang adviser nito ang makakakita ng bawat sagot, at iniuulat ang resulta bilang kabuuang bilang na maaaring ibahagi sa Homeowners Association.',
  [COPY.welcomePoint5]: '**Opsyonal** ang pag-iwan ng contact details para sa follow-up interview, at itinatabi ang mga ito nang hiwalay sa inyong mga sagot.',
  [COPY.consentAgree]: 'Nabasa ko ang buod sa itaas at sumasang-ayon akong sumali, ayon sa Data Privacy Act of 2012 (Republic Act No. 10173).',
  [COPY.consentEligible]: 'Ako ay hindi bababa sa 18 taong gulang at nakatira sa isang bahay sa Camella Homes Lipa, pagmamay-ari man o inuupahan.',
  [COPY.privacyMore]: 'Basahin ang buong data privacy notice',
  [COPY.privacyTitle]: 'Paunawa tungkol sa Data Privacy',
  [COPY.privacyPurpose]: '**Layunin at pahintulot.** Ang survey na ito ay bahagi ng capstone study ng mga fourth-year na estudyante ng Information Technology. Ang inyong mga sagot ay gagamitin lamang para sa pag-aaral na ito, nang may inyong pahintulot at alinsunod sa Data Privacy Act of 2012 (Republic Act No. 10173).',
  [COPY.privacyChoice]: '**Kusang-loob na pagsali.** Kusang-loob po ang pagsali sa survey, kaya maaari kayong huminto anumang oras bago ninyo ipadala ang inyong mga sagot. Ang mga tanong na may pulang asterisk ay kailangang sagutin bago kayo makapagpatuloy.',
  [COPY.privacyData]: '**Impormasyong hinihingi.** Hindi hinihingi ng survey ang inyong pangalan, address, email, o numero ng telepono. Kasama sa mga tanong ang inyong age group at kung mayroon kayong kapansanan, na itinuturing ng batas na sensitibong impormasyon, at maaari ninyong piliin ang "Mas gusto kong hindi sabihin" para sa dalawang ito. Itinatala rin ng research team ang petsa ng pagpapadala ng sagot at kung cellphone o computer ang ginamit ninyo.',
  [COPY.privacyInterview]: '**Follow-up interview.** Opsyonal po ang pagsali sa follow-up interview. Kung nais ninyong sumali, hihingin ng research team ang pangalang nais ninyong gamitin, ang inyong email, ang tawag na nais ninyo (halimbawa, Ma\'am o Sir), at ang petsa at paraan ng inyong nais na pakikipag-usap. Itinatabi ang mga impormasyong ito nang hiwalay sa inyong mga sagot sa survey at gagamitin lamang upang ayusin ang interview.',
  [COPY.privacyAnonymity]: '**Paglalahad ng resulta.** Hindi nakakabit ang inyong pangalan sa inyong mga sagot sa survey. Kabuuang bilang at average lamang ang iuulat ng research team, at tatanggalin ang mga pangalan sa mga komento bago gamitin ang mga ito, kaya hinihiling po namin na huwag maglagay ng pangalan sa inyong mga sagot. Dahil hindi matutukoy kung alin ang sagot ninyo, hindi na ito mababago o mabubura matapos maipadala. Maaaring ibahagi sa Homeowners Association ang pinagsamang resulta.',
  [COPY.privacyStorage]: '**Sino ang may access at hanggang kailan.** Tanging ang research team at ang adviser nito ang makakakita ng inyong mga sagot at contact details. Itatago ang mga sagot habang isinasagawa pa ang capstone study, at buburahin ang contact details nang hindi lalampas sa pagtatapos nito. Ang mga sagot na naka-save sa browser ay mananatili sa inyong device hanggang maipadala ninyo ang mga ito, kaya kung shared o hiram ang device, mangyaring i-clear ang mga ito pagkatapos.',
  [COPY.privacyContact]: 'Para sa anumang tanong tungkol sa inyong data, maaari kayong makipag-ugnayan sa amin sa pamamagitan ng',
  [COPY.privacyContactLink]: 'inquiry form',

  [COPY.thanksTitle]: 'Salamat sa pagsagot.',
  [COPY.thanksLead]:
    'Ang sagot mo ay **naisumite at nai-save na**. Salamat sa oras na inilaan mo sa pag-aaral na ito. Bawat sagot ay tumutulong sa amin na maunawaan kung ano ang pinakakailangan ng mga **residente ng Camella Homes Lipa**.',
  [COPY.thanksInterview]:
    'Ang iyong interes sa panayam ay **hiwalay na nai-save** sa iyong mga sagot sa survey. **Mag-eemail kami nang maaga** bago magtakda ng anumang iskedyul.',
  [COPY.nextTitle]: 'Ano ang susunod na mangyayari',
  [COPY.next1Title]: 'Pinagsasama ang mga sagot',
  [COPY.next1Body]:
    '**Anonymous** ang iyong sagot. Idinadagdag ito sa sagot ng iba at iuulat lamang bilang **kabuuan ng grupo**, tulad ng porsyento at average.',
  [COPY.next2Title]: 'Sinusuri ng grupo ang mga resulta',
  [COPY.next2Body]:
    'Hinahanap ng grupo ng BSIT ang **pinakakaraniwang pangangailangan at problema** ng mga residente, at kung aling mga online na serbisyo ang pinakamakakatulong.',
  [COPY.next3Title]: 'Maaaring ibahagi ang mga natuklasan',
  [COPY.next3Body]:
    'Maaaring ibahagi ang mga natuklasan sa **Homeowners Association** bilang bahagi ng posibleng pakikipagtulungan. Pinagsama-samang resulta ang ibinabahagi at hindi nito ipinapakita kung alin ang mga sagot mo.',
  [COPY.goodTitle]: 'Mabuting malaman',
  [COPY.good1]: '**Wala ka nang kailangang gawin.** Nai-save na ang iyong mga sagot.',
  [COPY.good2]: 'Ang na-save mong draft ay **binura na sa device na ito** pagkatapos mong magsumite.',
  [COPY.shareTitle]: 'Tulungan kaming maabot ang mas maraming residente',
  [COPY.shareBody]:
    'May kilala kang kapitbahay na hindi pa nakasasagot? **Ibahagi ang link ng survey** sa kanila. Isang beses lang sumasagot ang bawat tao, para sa sarili nila.',
  [COPY.copyLink]: 'Kopyahin ang link ng survey',
  [COPY.linkCopied]: 'Nakopya na ang link',
  [COPY.backHome]: 'Bumalik sa homepage',
};
