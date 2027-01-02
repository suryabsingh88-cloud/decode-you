#!/usr/bin/env python3
"""Asks both Wix websites and the help AI, as a signed-out stranger, for things they must refuse. Read only."""
import json, sys, urllib.error, urllib.request

SITES = {
    'https://www.staynatural.world': """AccessList AccessRequests AskSurya BookChapters BookCodes CheckIns ClientGuidance ClientProfile
        ClientVault ContentLibrary DailyLines Highlights jobApplication01 Library LibraryBooks lightboxPromotion01 MembersDatabase
        MonthlyThemes MorningReset MySpaceClients MySpaceKeys MySpaceLibrary2027 MySpaceUsage PracticeMaterials ReadingProgress
        ReferralOffers SundaySessions""",
    'https://www.staynatural.co.in': 'jobApplication01 lightboxPromotion01 MembersDatabase',
}
bad = []

def ask(url, body=None, headers={}):
    req = urllib.request.Request(url, data=None if body is None else json.dumps(body).encode(),
                                 headers={'Content-Type': 'application/json', 'User-Agent': 'safety-check', **headers})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()

for site, names in SITES.items():
    try:
        apps = json.loads(ask(site + '/_api/v1/access-tokens')[1])['apps']
        token = apps['22bef345-3c5b-4c18-b782-74d4085112ff']['instance']
        for name in names.split():
            code, text = ask(site + '/_api/cloud-data/v2/items/query',
                             {'dataCollectionId': name, 'query': {'paging': {'limit': 1}}}, {'Authorization': token})
            if code == 200 and json.loads(text).get('dataItems'):
                bad.append(f'{site}: a stranger can read {name}')
            elif code not in (200, 401, 403, 404):
                bad.append(f'{site}: could not check {name} (answer {code})')
    except Exception as e:
        bad.append(f'{site}: could not run the check ({type(e).__name__})')

try:
    code, _ = ask('https://stay-natural-help-ai.staynatural.workers.dev/chat', {'messages': []})
    if code not in (401, 403):
        bad.append(f'help AI: a stranger got {code}')
except Exception as e:
    bad.append(f'help AI: could not run the check ({type(e).__name__})')

print('\n'.join(bad) or 'website checks passed')
sys.exit(1 if bad else 0)
