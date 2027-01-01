// Game-wide blocklist for names found on the installed maps. Keep it out of
// the reusable library and apply it to every pack, including test packs.
export const blockedNames = [
  // A person: by a title, or one of the names the maps are full of.
  ['a real person', /\b(?:mr|mrs|ms|dr|gen|adm|capt|col|sen|gov|rev)\.?\s+[A-Z]|\b(?:general|admiral|president|mayor|senator|governor|captain|colonel|reverend|king|queen|prince|princess|saint)\s+[A-Z][a-z]+|\bmac\s?arthur\b|\bchrysler\b|\bfarragut\b|\bwainwright\b|\bperry\b|\broper\b|\bboush\b|\bgranby\b|\bharry\s+bridges\b|\brudy\b|\bfolger\b|\bmatt(?:hew)?\b|\bmiller\b/i],
  // A brand, a company, or a venue that trades under its name.
  ['a brand', /\binc\b\.?|\bllc\b|\bltd\b\.?|\bcorp\b\.?|\b& co\b\.?|\bcompany\b|\bfranchise\b|\bcomfy\b|\bspro\b|\bnauticus\b|\bnorva\b|\bscope\b|\bwaterside\s+district\b|\bexploratorium\b|\bmarriott\b|\bwyndham\b|\bhilton\b|\bhyatt\b|\bsheraton\b|\bgreyhound\b|\bpopeyes\b|\bstarbucks\b|\bmc\s?donald'?s\b|\bsubway\b|\bwells\s+fargo\b|\bat\s?&\s?t\b|\bverizon\b|\bymca\b|\bgoogle\b|\bapple\b|\bamazon\b|\buber\b|\blyft\b|\btesla\b|\bcoca[\s-]?cola\b|\bpepsi\b|\bnike\b|\bdisney\b|\btwitch\b|\byoutube\b/i],
];
