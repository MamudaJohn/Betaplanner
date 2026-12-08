#!/usr/bin/env python3
"""End-to-end tests for the Betaplanner admin + public server actions.

Drives the real HTTP server: extracts React server-action IDs from rendered
forms, posts them, and asserts on database state. Run from the project root:

    python3 scripts/e2e-test.py [base-url]

Requires a valid admin session cookie in /tmp/bp_cookie.txt (see
scripts/make-session.mjs).
"""
import html
import json
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000").rstrip("/")

def make_cookie(email="admin@betaplanner.co.uk"):
    out = subprocess.run(["node", "scripts/make-session.mjs", email], capture_output=True, text=True, cwd="/app")
    if out.returncode != 0:
        raise RuntimeError(f"make-session failed for {email}: {out.stderr}")
    return out.stdout.strip()

COOKIE = make_cookie()

PASS, FAIL = [], []


def check(label, ok, detail=""):
    (PASS if ok else FAIL).append(label)
    print(f"{'PASS' if ok else 'FAIL'}  {label}" + (f" — {detail}" if detail and not ok else ""))


def db(sql):
    out = subprocess.run(
        ["psql", "postgresql://postgres:postgres@127.0.0.1:5432/app_db", "-tA", "-c", sql],
        capture_output=True, text=True,
    )
    return out.stdout.strip()


def get(path, cookie=True):
    headers = {"Cookie": f"bp_session={COOKIE}"} if cookie else {}
    req = urllib.request.Request(BASE + path, headers=headers)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.status, resp.read().decode()


def _multipart(fields):
    import uuid
    boundary = "----e2etest" + uuid.uuid4().hex
    parts = []
    for name, value in fields.items():
        parts.append(
            f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'
        )
    parts.append(f"--{boundary}--\r\n")
    return "".join(parts).encode(), f"multipart/form-data; boundary={boundary}"


def post(path, data, cookie=True):
    """Invoke a server action the way a browser does without JavaScript:
    multipart form POST with the $ACTION fields plus an Origin header."""
    body, ctype = _multipart(data)
    headers = {
        "Content-Type": ctype,
        "Origin": BASE,
        "Host": urllib.parse.urlparse(BASE).netloc,
    }
    if cookie:
        headers["Cookie"] = f"bp_session={COOKIE}"
    req = urllib.request.Request(BASE + path, data=body, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.status, resp.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()


def action_fields(page, form_marker):
    """Extract hidden $ACTION_* fields from the form containing form_marker."""
    i = page.find(form_marker)
    if i < 0:
        raise AssertionError(f"form marker {form_marker!r} not found")
    fstart = page.rfind("<form", 0, i)
    fend = page.find("</form>", i)
    form = page[fstart:fend]
    fields = {}
    for m in re.finditer(r'<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?/?>', form):
        fields[m.group(1)] = html.unescape(m.group(2)) if m.group(2) else ""
    if not fields:
        raise AssertionError("no action fields found in form")
    return fields


def all_forms_action_fields(page):
    """Return a list of action-field dicts for every form on the page."""
    out = []
    for m in re.finditer(r"<form[^>]*>(.*?)</form>", page, re.S):
        form = m.group(1)
        fields = {}
        for f in re.finditer(r'<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?/?>', form):
            fields[f.group(1)] = html.unescape(f.group(2)) if f.group(2) else ""
        if fields:
            out.append(fields)
    return out


# ---------------------------------------------------------------------------
print("== 0. Clean slate ==")
db("DELETE FROM properties WHERE reference IN ('BPTEST01','BPTEST02')")
db("DELETE FROM articles WHERE slug = 'e2e-test-article-market-update'")
db("DELETE FROM enquiries WHERE email IN ('e2e.tester@example.com','spam@example.com')")
print("PASS  test data cleaned")

print("== 1. Create a property via the admin server action ==")
status, page = get("/admin/properties/new")
check("GET /admin/properties/new renders", status == 200)
fields = action_fields(page, "space-y-6")
new_prop = {
    **fields,
    "reference": "BPTEST01",
    "title": "End-to-End Test Flat in London",
    "slug": "e2e-test-flat-london-e1",
    "description": "A property created by the automated end-to-end test suite. It exercises the full create, edit, publish and delete lifecycle through the real server actions. This description is deliberately longer than forty characters.",
    "listingStatus": "rent",
    "propertyType": "Flat",
    "bedrooms": "2",
    "bathrooms": "1",
    "receptions": "1",
    "price": "1950",
    "priceQualifier": "pcm",
    "addressLine1": "1 Test Street",
    "addressLine2": "",
    "city": "London",
    "postcode": "E1 6AA",
    "availability": "draft",
    "keyFeatures": "Created by e2e test\nTwo bedrooms",
    "tenancyInfo": "",
    "feesInfo": "",
}
status, body = post("/admin/properties/new", new_prop)
row = db("SELECT availability || '|' || title FROM properties WHERE reference = 'BPTEST01'")
check("property created in database", row.startswith("draft|"), f"row={row!r} status={status}")
prop_id = db("SELECT id FROM properties WHERE reference = 'BPTEST01'")
check("property id returned", len(prop_id) == 36, f"id={prop_id!r}")
check("draft not publicly visible", db(
    "SELECT count(*) FROM properties WHERE reference='BPTEST01' AND availability='published'") == "0")

print("== 2. Validation rejects bad input ==")
bad = {**new_prop, "reference": "BPTEST02", "slug": "e2e-test-bad", "postcode": "not-a-postcode"}
post("/admin/properties/new", bad)
check("invalid postcode rejected", db("SELECT count(*) FROM properties WHERE reference='BPTEST02'") == "0")

print("== 3. Publish the property via the list-page action ==")
status, page = get("/admin/properties")
pub_fields = None
for f in all_forms_action_fields(page):
    if any('"published"' in v for v in f.values()) and prop_id and prop_id in json.dumps(f):
        pub_fields = f
        break
check("publish action found on list page", pub_fields is not None)
if pub_fields:
    status, body = post("/admin/properties", pub_fields)
    check("property now published", db(
        "SELECT availability FROM properties WHERE reference='BPTEST01'") == "published")

print("== 4. Public site shows the published property ==")
status, page = get("/properties/e2e-test-flat-london-e1", cookie=False)
check("published property publicly visible (200)", status == 200, f"status={status}")
check("public page shows price", "£1,950 pcm" in page)
status, page = get("/properties")
check("appears in public search", "BPTEST01" in page or "End-to-End Test Flat" in page)

print("== 5. Edit the property via the edit-page action ==")
status, page = get(f"/admin/properties/{prop_id}")
edit_fields = action_fields(page, "space-y-6")
status, body = post(f"/admin/properties/{prop_id}", {
    **edit_fields,
    "reference": "BPTEST01",
    "title": "End-to-End Test Flat (Renamed)",
    "slug": "e2e-test-flat-london-e1",
    "description": "Edited by the automated end-to-end test suite. The title and price have been updated to verify the edit action works correctly end to end.",
    "listingStatus": "rent",
    "propertyType": "Flat",
    "bedrooms": "3",
    "bathrooms": "1",
    "receptions": "1",
    "price": "2100",
    "priceQualifier": "pcm",
    "addressLine1": "1 Test Street",
    "addressLine2": "",
    "city": "London",
    "postcode": "E1 6AA",
    "availability": "published",
    "keyFeatures": "Created by e2e test\nNow three bedrooms",
    "tenancyInfo": "",
    "feesInfo": "",
})
check("property edited", db(
    "SELECT title || '|' || bedrooms || '|' || price FROM properties WHERE reference='BPTEST01'"
) == "End-to-End Test Flat (Renamed)|3|2100.00")

print("== 6. Create and publish a news article ==")
status, page = get("/admin/articles/new")
art_fields = action_fields(page, "space-y-6")
status, body = post("/admin/articles/new", {
    **art_fields,
    "title": "E2E Test Article: Market Update",
    "slug": "e2e-test-article-market-update",
    "excerpt": "An article created by the automated end-to-end test suite.",
    "body": "This article was created by the automated end-to-end test suite to verify article creation and publishing.\n\n## Why it matters\n\n- It proves the action works\n- It proves publishing works\n- It will be deleted afterwards.",
    "category": "Market Updates",
    "featuredImage": "",
    "status": "draft",
})
check("article created as draft", db(
    "SELECT status FROM articles WHERE slug='e2e-test-article-market-update'") == "draft")
art_id = db("SELECT id FROM articles WHERE slug='e2e-test-article-market-update'")
status, page = get("/admin/articles")
pub_fields = None
for f in all_forms_action_fields(page):
    if any('"published"' in v for v in f.values()) and art_id in json.dumps(f):
        pub_fields = f
        break
check("publish action found for article", pub_fields is not None)
if pub_fields:
    post("/admin/articles", pub_fields)
    check("article published", db(
        "SELECT status FROM articles WHERE slug='e2e-test-article-market-update'") == "published")
status, page = get("/news/e2e-test-article-market-update", cookie=False)
check("published article publicly visible (200)", status == 200, f"status={status}")

print("== 7. Public contact form submission ==")
status, page = get("/contact", cookie=False)
contact_fields = action_fields(page, "space-y-5")
status, body = post("/contact", {
    **contact_fields,
    "name": "E2E Contact Tester",
    "email": "e2e.tester@example.com",
    "phone": "07700 900999",
    "category": "landlord",
    "propertyReference": "",
    "message": "This is an automated end-to-end test of the public contact form. Please ignore.",
    "website": "",
}, cookie=False)
check("contact enquiry stored", db(
    "SELECT count(*) FROM enquiries WHERE email='e2e.tester@example.com'") == "1")

print("== 8. Honeypot spam is discarded ==")
before = db("SELECT count(*) FROM enquiries")
post("/contact", {
    **contact_fields,
    "name": "Spam Bot",
    "email": "spam@example.com",
    "phone": "07700 900000",
    "category": "general",
    "propertyReference": "",
    "message": "Buy my products now, this is spam content for the honeypot test.",
    "website": "http://spam.example",
}, cookie=False)
after = db("SELECT count(*) FROM enquiries")
check("honeypot submission discarded", before == after, f"before={before} after={after}")

print("== 9. Unauthenticated action is rejected ==")
before = db("SELECT count(*) FROM properties")
post("/admin/properties/new", new_prop, cookie=False)
after = db("SELECT count(*) FROM properties")
check("unauthenticated create rejected", before == after, f"before={before} after={after}")

print("== 10. Delete records (cleanup) ==")
# Delete via the edit page's delete form
status, page = get(f"/admin/properties/{prop_id}")
del_fields = None
for f in all_forms_action_fields(page):
    if any("deletePropertyAction" in v or True for v in f.values()) and prop_id in json.dumps(f):
        del_fields = f
        break
# The delete form on the edit page is a ConfirmSubmit (client) — its fields
# are rendered inside a nested form; find the form containing 'Delete property'
i = page.find("Delete property")
if i > 0:
    fstart = page.rfind("<form", 0, i)
    fend = page.find("</form>", i)
    form = page[fstart:fend]
    del_fields = {}
    for f in re.finditer(r'<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?/?>', form):
        del_fields[f.group(1)] = html.unescape(f.group(2)) if f.group(2) else ""
check("delete action found for property", bool(del_fields))
if del_fields:
    post(f"/admin/properties/{prop_id}", del_fields)
    check("property deleted", db("SELECT count(*) FROM properties WHERE reference='BPTEST01'") == "0")

status, page = get(f"/admin/articles/{art_id}")
i = page.find("Delete article")
del_fields = {}
if i > 0:
    fstart = page.rfind("<form", 0, i)
    fend = page.find("</form>", i)
    form = page[fstart:fend]
    for f in re.finditer(r'<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?/?>', form):
        del_fields[f.group(1)] = html.unescape(f.group(2)) if f.group(2) else ""
check("delete action found for article", bool(del_fields))
if del_fields:
    post(f"/admin/articles/{art_id}", del_fields)
    check("article deleted", db(
        "SELECT count(*) FROM articles WHERE slug='e2e-test-article-market-update'") == "0")

print("== 11. Audit log recorded the changes ==")
actions = db("SELECT string_agg(DISTINCT action, ', ') FROM audit_logs WHERE entity='property' OR entity='article'")
check("audit log has property/article actions",
      "property.create" in actions and "article.create" in actions, f"actions={actions!r}")

print()
print(f"RESULT: {len(PASS)} passed, {len(FAIL)} failed")
if FAIL:
    print("Failed:", *FAIL, sep="\n  - ")
    sys.exit(1)
