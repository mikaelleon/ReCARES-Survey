/** Date of the privacy notice below; stored with each response. Bump when the notice changes. */
export const CONSENT_NOTICE_VERSION = '2026-12-19';

/**
 * Copy for the welcome, consent, resume, and thank-you screens. `**bold**`
 * marks the parts a resident should not miss. Each English line has its
 * Tagalog twin in COPY_FIL with the same phrases marked.
 */
export const COPY = {
  welcomeIntro:
    'This survey is part of a capstone study by **BSIT students of the University of Batangas, Lipa Campus**. The study looks at how online services could make everyday transactions easier for residents of Camella Homes Tibig, including residents who find it hard to visit the HOA office. The study team is exploring a possible collaboration with the Homeowners Association. This is a **student survey and is not an official HOA survey**.',
  welcomeTime: 'The survey takes about **15 to 20 minutes**. Your answers are anonymous.',
  alreadySent:
    'A response was already sent from this device. Continue only if you are a different person. This reminder cannot block a second response.',
  resume: 'Your answers so far are saved on this device. Starting the survey again erases them.',
  reconsent:
    'The data privacy notice was updated after you saved these answers. Please read it and confirm both statements again to continue. Your answers are kept.',
  welcomeAbout:
    'This survey is conducted by a research team of fourth-year Information Technology students of the **University of Batangas Lipa City Campus**. It is part of a capstone study that assesses the needs of residents in the **Camella Homes Tibig** community, who are the target users of a proposed web-based system. The purpose is to identify **user requirements**, **accessibility needs**, and **access to devices and the internet**. We ask for your responses so that the system\'s features are based on actual user needs and not on assumptions. The results will guide which features are included and in what order of priority.',
  welcomeLength:
    'The survey contains about **{n} questions**, presented a few at a time, and most respondents finish in **15 to 20 minutes**. Your progress is **saved in this browser**, so you may stop at any point and resume later on the same device.',
  privacyTitle: 'Data privacy notice',
  privacyPurpose:
    '**Purpose and basis.** Your responses are collected solely for this academic study. They are processed on the basis of your consent, in accordance with the Data Privacy Act of 2012 (Republic Act No. 10173). Taking part is **voluntary**. Questions marked with a red asterisk need an answer to continue, and some offer "Prefer not to say". You may stop at any time before submitting, without consequence.',
  privacyData:
    '**Data collected.** The survey does not ask for your name, address, or contact details. It does ask for age and disability status, which are classified as sensitive personal information under the Act. You may select "Prefer not to say" for either item.',
  privacyAnonymity:
    '**Anonymity and reporting.** Responses are stored without direct identifiers and are reported only as aggregate figures, such as percentages and averages. Written comments are summarized with names and identifying details removed. Because responses are anonymous, an individual submission cannot be located afterward, so it cannot be retrieved or deleted once submitted. You may close the survey before submitting if you wish to withdraw.',
  privacyStorage:
    '**Storage, access, and retention.** Responses are accessible only to the research team and its adviser, and they are kept only for as long as the capstone project is in progress. Contact details you leave for an interview or an inquiry are deleted no later than the end of the capstone project. Progress saved in this browser stays on your device only; on a shared device, please clear it after you finish.',
  privacyInterview:
    'If you choose to leave contact details for a possible follow-up interview, including your name and how you would like to be addressed, they are stored separately from your survey answers and used only to contact and address you.',
  privacyContact: 'For questions or concerns about your data, contact us through our',
  privacyContactLink: 'inquiry form',
  consentHeading: 'To begin, please confirm both statements.',
  consentAgree: 'I have read the data privacy notice above and agree to participate in this survey.',
  consentEligible:
    'I am at least 18 years old and live in a home in Camella Homes Tibig, whether owned or rented.',

  thanksTitle: 'Thank you for taking part.',
  thanksLead:
    'Your response was **submitted and saved**. Thank you for giving your time to this study. Every answer helps us understand what **Camella Homes Tibig residents** need most.',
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
  copyLink: 'Copy survey link',
  linkCopied: 'Link copied',
  backHome: 'Back to the homepage',
} as const;

export const COPY_FIL: Record<string, string> = {
  [COPY.welcomeIntro]:
    'Ang survey na ito ay bahagi ng capstone study ng mga **mag-aaral ng BSIT ng University of Batangas, Lipa Campus**. Tinitingnan ng pag-aaral kung paano mapapadali ng mga online na serbisyo ang pang-araw-araw na transaksyon ng mga residente ng Camella Homes Tibig, kasama ang mga residenteng nahihirapang pumunta sa opisina ng HOA. Sinusuri ng grupo ang posibleng pakikipagtulungan sa Homeowners Association. Ito ay **survey ng mga mag-aaral at hindi opisyal na survey ng HOA**.',
  [COPY.welcomeTime]:
    'Tumatagal ang survey nang humigit-kumulang **15 hanggang 20 minuto**. Anonymous ang iyong mga sagot.',
  [COPY.alreadySent]:
    'May naipadala nang sagot mula sa device na ito. Magpatuloy lamang kung ibang tao ka. Hindi hinaharang ng paalalang ito ang pangalawang sagot.',
  [COPY.reconsent]:
    'Na-update ang paunawa sa pagkapribado ng datos matapos mong i-save ang mga sagot na ito. Pakibasa ito at kumpirmahing muli ang dalawang pahayag upang makapagpatuloy. Mananatili ang iyong mga sagot.',
  [COPY.resume]:
    'Ang mga sagot mo sa ngayon ay nase-save sa device na ito. Ang pagsisimulang muli ng survey ay magbubura sa mga ito.',
  [COPY.welcomeAbout]:
    'Ang survey na ito ay isinasagawa ng isang pangkat ng mga mananaliksik na binubuo ng mga mag-aaral sa ikaapat na taon ng Information Technology sa **University of Batangas Lipa City Campus**. Bahagi ito ng capstone study na sumusuri sa mga pangangailangan ng mga residente ng komunidad ng **Camella Homes Tibig**, na siyang target na gumagamit ng iminumungkahing web-based na sistema. Layunin nitong tukuyin ang **mga kinakailangan ng gumagamit**, **mga pangangailangan sa accessibility**, at **access sa mga device at internet**. Hinihingi namin ang iyong mga sagot upang ang mga tampok ng sistema ay nakabatay sa aktuwal na pangangailangan ng mga gumagamit at hindi sa mga palagay. Gagabayan ng mga resulta kung aling mga tampok ang isasama at sa anong pagkakasunod-sunod ng prayoridad.',
  [COPY.welcomeLength]:
    'May humigit-kumulang **{n} na tanong** ang survey, na ipinapakita nang kaunti-kaunti, at karamihan sa mga sumasagot ay natatapos sa loob ng **15 hanggang 20 minuto**. **Nase-save sa browser na ito** ang iyong progreso, kaya maaari kang huminto anumang oras at magpatuloy sa ibang pagkakataon sa parehong device.',
  [COPY.privacyTitle]: 'Paunawa sa pagkapribado ng datos',
  [COPY.privacyPurpose]:
    '**Layunin at batayan.** Kinokolekta ang iyong mga sagot para lamang sa akademikong pag-aaral na ito. Pinoproseso ang mga ito batay sa iyong pagsang-ayon, alinsunod sa Data Privacy Act of 2012 (Republic Act No. 10173). **Kusang-loob** ang pakikilahok. Ang mga tanong na may pulang asterisk ay kailangang sagutin upang makapagpatuloy, at may ilang may pagpipiliang "Mas gusto kong hindi sabihin". Maaari kang huminto anumang oras bago magsumite nang walang anumang kahihinatnan.',
  [COPY.privacyData]:
    '**Mga datos na kinokolekta.** Hindi hinihingi ng survey ang iyong pangalan, tirahan, o detalye sa pakikipag-ugnayan. Hinihingi nito ang edad at kalagayan ng kapansanan, na itinuturing na sensitibong personal na impormasyon sa ilalim ng Batas. Maaari mong piliin ang "Mas gusto kong hindi sabihin" sa alinman sa dalawa.',
  [COPY.privacyAnonymity]:
    '**Pagiging anonymous at pag-uulat.** Iniimbak ang mga sagot nang walang tuwirang pagkakakilanlan at iuulat lamang bilang pinagsama-samang bilang, tulad ng porsyento at average. Ang mga nakasulat na komento ay bubuurin nang walang pangalan at iba pang makakakilanlan. Dahil anonymous ang mga sagot, hindi na matutukoy ang isang indibidwal na pagsusumite pagkatapos nito, kaya hindi na ito maaaring kunin o burahin kapag naisumite na. Maaari mong isara ang survey bago magsumite kung nais mong umurong.',
  [COPY.privacyStorage]:
    '**Imbakan, access, at pag-iingat.** Ang pangkat ng pananaliksik at ang tagapayo nito lamang ang makaaabot sa mga sagot, at iniingatan lamang ang mga ito hangga\'t isinasagawa ang capstone project. Ang mga detalye sa pakikipag-ugnayan na iiwan mo para sa panayam o inquiry ay buburahin nang hindi lalampas sa pagtatapos ng capstone project. Nananatili lamang sa iyong device ang progresong nase-save sa browser na ito; sa pinagsasaluhang device, mangyaring burahin ito pagkatapos mong sumagot.',
  [COPY.privacyInterview]:
    'Kung pipiliin mong mag-iwan ng detalye sa pakikipag-ugnayan para sa posibleng follow-up na panayam, kasama ang iyong pangalan at kung paano mo gustong tawagin, itatabi ang mga ito nang hiwalay sa iyong mga sagot sa survey at gagamitin lamang upang makipag-ugnayan at tumawag sa iyo nang tama.',
  [COPY.privacyContact]: 'Para sa mga tanong o alalahanin tungkol sa iyong datos, makipag-ugnayan sa amin sa pamamagitan ng aming',
  [COPY.privacyContactLink]: 'inquiry form',
  [COPY.consentHeading]: 'Para magsimula, pakikumpirma ang dalawang pahayag.',
  [COPY.consentAgree]: 'Nabasa ko ang paunawa sa pagkapribado ng datos sa itaas at sumasang-ayon akong lumahok sa survey na ito.',
  [COPY.consentEligible]:
    'Ako ay hindi bababa sa 18 taong gulang at nakatira sa isang bahay sa Camella Homes Tibig, pagmamay-ari man o inuupahan.',

  [COPY.thanksTitle]: 'Salamat sa iyong pakikilahok.',
  [COPY.thanksLead]:
    'Ang sagot mo ay **naisumite at nai-save na**. Salamat sa oras na inilaan mo sa pag-aaral na ito. Bawat sagot ay tumutulong sa amin na maunawaan kung ano ang pinakakailangan ng mga **residente ng Camella Homes Tibig**.',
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
