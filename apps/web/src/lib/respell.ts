/** Words as they sound. For the text about the blood test, in both versions. */
const SOUNDS: Record<string, string> = Object.fromEntries(
  `order ordur|to too|ensure enshoor|the thuh|reliability reelyubilitee|of uv|results reezults|
obtained obtaynd|patients payshunts|are ar|kindly kyndlee|requested reekwestid|refrain reefrayn|
from frum|consumption kunsumshun|food fuud|for fawr|a uh|period peereeud|no noh|less les|than thun|
twelve twelv|hours owurz|prior pryur|scheduled skejoold|collection kulekshun|sample sampul|
exception eksepshun|water wawtur|which wich|may mai|be bee|consumed kunsoomd|customary kustumeree|
quantities kwontiteez|whereas wairaz|beverages bevrijiz|as az|coffee kofee|juice joos|or awr|
avoided uvoydid|prescribed preeskrybd|medication medikayshun|should shud|continued kuntinyood|
unless unles|instructions instrukshunz|contrary kontreree|have hav|been bin|issued ishood|by bigh|
attending utending|physician fizishun|do doo|not nott|eat eet|drink drinck|only ohnlee|take tayk|
your yor|medicine medisin|always awlwayz|with widh|such sutch|
milk milck`
    .replaceAll('\n', '')
    .split('|')
    .map((entry) => entry.split(' ')),
);

export const respell = (text: string) =>
  text.replace(/\p{L}+/gu, (word) => {
    const sound = SOUNDS[word.toLowerCase()] ?? word;
    return /^\p{Lu}/u.test(word) ? sound.charAt(0).toUpperCase() + sound.slice(1) : sound;
  });

/** Changes every text inside. */
export function respellIn(element: Element) {
  const texts = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let node = texts.nextNode(); node; node = texts.nextNode())
    node.textContent = respell(node.textContent ?? '');
}
