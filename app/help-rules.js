// What a Help message is about. Order matters: the things a person must handle come first.
(function (root) {
  const R = [
    ['crisis', /suicid|kill(ing)? (myself|my ?self)|(end(ing)?|tak(e|ing)) (my (own )?life|it all)\b|self.?harm|(hurt(ing)?|harm(ing)?|cut(ting)?) (myself|my ?self)|(want|wish|going) (to die|i (was|were) dead)|better off (dead|without me)|(do ?n[o']?t|no longer) want to (live|be alive|be here any ?more)|no (reason|point) (to|in) (live|living)|can'?t go on( any ?more| like this|[.!]*$)|marna chaht|jeena nahi|aatm.?hatya|atmahatya|chest pain|can('|no)?t breathe|overdose/],
    ['nosend', /\b(don'?t|do not|no need to) send\b/],
    ['shot', /(attach\w*|upload\w*).{0,20}(photo|picture|image)|screen ?shot|send (a |my |the )?(photo|picture|image)/],
    ['send', /\bsend\b.*\bteam\b|\bsend (it|this|that)\b|\b(tell|ask|message|contact) (the |your )?team\b|\bpass (it|this|that) (on|to)\b/],
    ['bot', /\bare you (a |an )?(bot|robot|ai|real|human|person)\b/],
    ['money', /refund|charg(e|ed|ing)\b|payment|paid|money|invoice|receipt|price|cancel|unsubscribe|delete my|my data|extend|extra (time|days|weeks?|month)|free (days?|weeks?|months?|access)|(days?|weeks?|months?) free|upgrade|discount|coupon|voucher|credit/],
    ['person', /\b(human|(real|a) person|surya|(speak|talk) (to|with)(?! you\b)|call me|complain\w*|unhappy|angry)\b/],
    ['notify', /notif|remind|alert|no message|not (getting|receiving) (the )?(message|ping)/],
    ['signin', /sign(ing)?.?(in|on)|log(ging)?.?(in|on)|\bcode\b|password|face ?id|finger ?print|passkey|google|approve|otp|verification/],
    ['health', /\bpain|\bweight\b|slimming|obes|\bva?ja?n\b|\bsick\b|medic|doctor|pregnan|blood|diabet|anxi|depress|injur|symptom|diet|thyroid|surgery|headache|dizz/],
    ['left', /(session|class|consult\w*|day)s? .*(left|remain)|how (many|long).*(session|class|day)|expir|renew|when does .*(end|finish)/],
    ['booking', /\b(book|booking|appointment|schedule)\b.*\b(session|class|consult\w*|call)\b/],
    ['programme', /age(ing)?[ -](in )?revers|winter fire|30.?day|challenge|programme/],
    ['plan', /\bplan\b.*\b(not|wrong|missing|expired|show)|\b(check|show) my (plan|membership)|access|locked|not (showing|there|open)|missing|can('|no)?t (see|open|find)/],
    ['install', /install|home ?screen|download.{0,15}\bapp\b|add (the )?app|\bicon\b/],
    ['stuck', /blank|white screen|stuck|loading|freez|crash|slow|not working|does ?n('|o)?t (work|load|open)|error/],
    ['about', /\b(how|what) (can|do|will|could) (you|u|this) (help|do)|\bwhat( all)? (you|u) can (do|help)\b|\bwhat all (can|do|could|will) (you|u) (do|help)\b|\bwhat is this\b|\bwho are you\b|^(can you |please )?help( me)?( here| please)?[.?!]*$/],
    ['hello', /^(hi|hello|hey|namaste|good (morning|afternoon|evening)|thanks?|thank you)\b/]
  ];
  // In a long message only these still act at once; the rest is read as a whole.
  const KEEP = ['crisis', 'nosend', 'send', 'money', 'person', 'health'];
  const match = (text) => { const s = String(text || '').toLowerCase().replace(/[’‘]/g, "'"); const hit = R.find((r) => r[1].test(s)), long = s.trim().split(/\s+/).length > 30; return !hit || (long && !KEEP.includes(hit[0])) ? 'unknown' : hit[0]; };
  if (typeof module !== 'undefined') module.exports = match; else root.snHelpMatch = match;
})(this);
