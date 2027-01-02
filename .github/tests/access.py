#!/usr/bin/env python3
"""Asks the live database, as a signed-out stranger, for things it must refuse. Read only: nothing is written.
Uses only the publishable key that the app itself ships. Add every new table to TABLES."""
import json, pathlib, re, sys, urllib.error, urllib.request
cfg = pathlib.Path('app/config.js').read_text()
URL = re.search(r"supabaseUrl: '([^']+)'", cfg).group(1)
KEY = re.search(r"supabaseKey: '([^']+)'", cfg).group(1)
TABLES = """access_list access_plans access_requests app_owner birth_sky book_chapters book_codes books check_ins
client_guidance client_profile consents content_audience content_sync course_breath course_cards course_classes
course_content course_daily course_health course_journal course_people course_posture course_practice course_progress
course_questions course_quiz course_results course_rules course_tasks course_weeks daily_lines hand_access help_ai
help_messages highlights launch library_items member_audience member_benefits member_reminders monthly_themes
morning_reset plan_checks plan_orders practice_materials programme_done programme_progress programme_scores
programme_steps push_keys push_subscriptions reading_progress referral_offers reminders report_drafts
report_rulebooks sign_approvals sky_key sky_partners sunday_sessions track_hits track_visits usage_log""".split()
bad = []

def ask(path, body=None):
    req = urllib.request.Request(URL + path, data=None if body is None else json.dumps(body).encode(),
                                 headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()

for t in TABLES:
    code, text = ask(f'/rest/v1/{t}?select=*&limit=1')
    if not (code in (401, 403) or (code == 200 and text.strip() == '[]')):
        bad.append(f'table {t}: a stranger got {code} {"with rows" if code == 200 else ""}')

for fn, body in [('replace_content', {'j': {}}), ('email_has_access', {'addr': 'nobody@example.com'}),
                 ('notify_recipients', {'a': {}}), ('audience_admin', {}), ('track_report', {'days': 1}), ('my_report', {})]:
    code, _ = ask('/rest/v1/rpc/' + fn, body)
    if code not in (401, 403, 404):
        bad.append(f'function {fn}: a stranger got {code}')

for fn, body, ok in [('push', {'action': 'send', 'title': 'x', 'message': 'x'}, (401, 403)),
                     ('help', {'action': 'inbox'}, (401, 403)), ('tutor', {'text': 'hello'}, (401, 403)),
                     ('ingest', {'url': 'https://example.com/x.txt'}, (403,))]:
    code, _ = ask('/functions/v1/' + fn, body)
    if code not in ok:
        bad.append(f'edge function {fn}: a stranger got {code}')

code, text = ask('/storage/v1/object/list/help-shots', {'prefix': ''})
if code == 200 and text.strip() != '[]':
    bad.append('help screenshots can be listed by a stranger')

code, text = ask('/auth/v1/settings')
s = json.loads(text)
if s.get('mailer_autoconfirm') or s.get('external', {}).get('anonymous_users'):
    bad.append('sign-in settings: email confirmation is off or anonymous users are on')

print('\n'.join(bad) or f'access checks passed ({len(TABLES)} tables closed to strangers)')
sys.exit(1 if bad else 0)
