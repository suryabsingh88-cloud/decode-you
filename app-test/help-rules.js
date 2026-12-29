// What a Help message is about. Order matters: the things a person must handle come first.
(function (root) {
  const R = [
    ['crisis', /suicid|kill(ing)? myself|end(ing)? my life|self.?harm|hurt(ing)? myself|want to die|chest pain|can('|no)?t breathe|overdose/],
    ['money', /refund|charg(e|ed|ing)\b|payment|paid|money|invoice|receipt|price|cancel|unsubscribe|delete my|my data|extend|extra (time|days|month)|discount|coupon|voucher|credit/],
    ['person', /\b(human|(real|a) person|surya|(speak|talk) (to|with)|call me|complain\w*|unhappy|angry)\b/],
    ['notify', /notif|remind|alert|no message|not (getting|receiving) (the )?(message|ping)/],
    ['signin', /sign(ing)?.?(in|on)|log(ging)?.?(in|on)|\bcode\b|password|face ?id|finger ?print|passkey|google|approve|otp|verification/],
    ['health', /\bpain|\bsick\b|medic|doctor|pregnan|blood|diabet|anxi|depress|injur|symptom|diet|thyroid|surgery|headache|dizz/],
    ['left', /(session|class|consult\w*|day)s? .*(left|remain)|how (many|long).*(session|class|day)|expir|renew|when does .*(end|finish)/],
    ['plan', /\bplan\b|member|access|locked|not (showing|there|open)|missing|can('|no)?t (see|open|find)|library|book|challenge|programme|video|audio|recording|report|sunday/],
    ['install', /install|home ?screen|download|add (the )?app|icon/],
    ['stuck', /blank|white screen|stuck|loading|freez|crash|slow|not working|does ?n('|o)?t (work|load|open)|error/],
    ['hello', /^(hi|hello|hey|namaste|good (morning|afternoon|evening)|thanks?|thank you)\b/]
  ];
  const match = (text) => { const s = String(text || '').toLowerCase().replace(/[’‘]/g, "'"); const hit = R.find((r) => r[1].test(s)); return hit ? hit[0] : 'unknown'; };
  if (typeof module !== 'undefined') module.exports = match; else root.snHelpMatch = match;
})(this);
