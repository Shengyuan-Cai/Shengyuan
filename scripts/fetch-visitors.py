#!/usr/bin/env python3
"""Save the visits per country from GoatCounter to static/visitors.json, for the visitor map.

Runs in .github/workflows/publish.yaml before every build. The access key comes from the
GitHub secret GOATCOUNTER_TOKEN and needs only the permission "Read statistics".
When GoatCounter does not answer, the numbers that are online now are kept.

Usage: GOATCOUNTER_TOKEN=... python3 scripts/fetch-visitors.py <site code>
"""
import datetime
import json
import os
import pathlib
import re
import sys
import time
import urllib.request

START = '2026-12-01T00:00:00Z'  # before the counter was added
ONLINE = 'https://shengyuan-cai.com/visitors.json'
FILE = pathlib.Path(__file__).parent.parent / 'static' / 'visitors.json'


def get(url, headers=None, tries=4):
    request = urllib.request.Request(url, headers={'User-Agent': 'visitor-map', **(headers or {})})
    for wait in range(tries - 1, -1, -1):
        try:
            with urllib.request.urlopen(request, timeout=20) as response:
                return json.load(response)
        except OSError:  # GoatCounter sometimes answers only at the second try
            if not wait:
                raise
            time.sleep(5)


def count(code, token):
    headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}
    end = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=1)
    url = f'https://{code}.goatcounter.com/api/v0/stats/locations?limit=100&start={START}&end={end:%Y-%m-%dT%H:00:00Z}'
    countries, total, offset = {}, 0, 0
    while True:
        page = get(f'{url}&offset={offset}', headers)
        for row in page['stats']:
            total += row['count']
            country = (row.get('id') or '')[:2].upper()
            if re.fullmatch('[A-Z]{2}', country):
                countries[country] = countries.get(country, 0) + row['count']
        offset += len(page['stats'])
        if not page.get('more') or not page['stats']:
            return {'total': total, 'countries': countries}
        time.sleep(0.5)


def main():
    code, token = sys.argv[1], os.environ.get('GOATCOUNTER_TOKEN')
    try:
        if not token:
            raise RuntimeError('the secret GOATCOUNTER_TOKEN is not set')
        visitors = count(code, token)
    except Exception as error:
        print(f'::warning::Visitor map not updated: {error}')
        try:
            visitors = get(ONLINE)
        except Exception:
            visitors = {'total': 0, 'countries': {}}
    FILE.parent.mkdir(exist_ok=True)
    FILE.write_text(json.dumps(visitors))
    print(f"{visitors['total']} visits from {len(visitors['countries'])} countries")


if __name__ == '__main__':
    main()
