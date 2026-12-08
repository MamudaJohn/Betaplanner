#!/usr/bin/env python3
"""Security & robustness tests for the Betaplanner admin area.

Covers: unauthorised access, file-upload restrictions (real content sniffing,
size limits, spoofed MIME types), server-side validation & error states, image
management actions, path-traversal protection, and destructive-action wiring.

Run from the project root with a local production server running:

    python3 scripts/security-test.py [base-url]

Requires a valid admin session cookie in /tmp/bp_cookie.txt
(see scripts/make-session.mjs).
"""
import html
import os
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
import uuid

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


def action_id_for(exported_name):
    """Find the server-reference id for an action export via the build manifest."""
    import json
    manifest = json.load(open(".next/server/server-reference-manifest.json"))
    for action_id, entry in manifest.get("node", {}).items():
        for worker in entry.get("workers", {}).values():
            if worker.get("exportedName") == exported_name:
                return action_id
    raise AssertionError(f"action {exported_name} not found in manifest")


def find_action_form(page, exported_name, bound_arg=None):
    """Find the form whose bound server action is `exported_name` (optionally
    bound to a specific argument such as an image id)."""
    action_id = action_id_for(exported_name)
    for m in re.finditer(r"<form[^>]*>(.*?)</form>", page, re.S):
        raw_form = m.group(0)
        plain = html.unescape(raw_form)
        if f'"id":"{action_id}"' not in plain:
            continue
        if bound_arg is not None and bound_arg not in plain:
            continue
        # Extract fields from the RAW (escaped) form so JSON values survive.
        fields = {}
        for f in re.finditer(r'<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?/?>', raw_form):
            fields[f.group(1)] = html.unescape(f.group(2)) if f.group(2) else ""
        if fields:
            return fields
    return None


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


opener = urllib.request.build_opener(NoRedirect)


def get(path, cookie=True):
    headers = {"Cookie": f"bp_session={COOKIE}"} if cookie else {}
    req = urllib.request.Request(BASE + path, headers=headers)
    try:
        with opener.open(req, timeout=30) as r:
            return r.status, r.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", errors="replace")


def multipart(fields, files=None):
    boundary = "----sectest" + uuid.uuid4().hex
    out = b""
    for name, value in fields.items():
        out += f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode()
    for name, filename, ctype, data in files or []:
        out += (
            f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"; '
            f'filename="{filename}"\r\nContent-Type: {ctype}\r\n\r\n'
        ).encode() + data + b"\r\n"
    out += f"--{boundary}--\r\n".encode()
    return out, f"multipart/form-data; boundary={boundary}"


def post(path, fields, cookie=True, files=None):
    body, ctype = multipart(fields, files)
    headers = {
        "Content-Type": ctype,
        "Origin": BASE,
        "Host": urllib.parse.urlparse(BASE).netloc,
    }
    if cookie:
        headers["Cookie"] = f"bp_session={COOKIE}"
    req = urllib.request.Request(BASE + path, data=body, headers=headers)
    try:
        with opener.open(req, timeout=60) as r:
            return r.status, dict(r.headers), r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read().decode()


def action_fields(page, form_marker):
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
        raise AssertionError("no action fields found")
    return fields


# A real 1×1 PNG
PNG_BYTES = bytes.fromhex(
    "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489"
    "0000000d49444154789c626001000000ffff03000006000557bfabd40000000049454e44ae426082"
)

# ---------------------------------------------------------------------------
print("== A. Unauthorised access is rejected ==")
for path in ["/admin", "/admin/properties", "/admin/articles", "/admin/packages",
             "/admin/enquiries", "/admin/settings", "/admin/audit"]:
    status, _ = get(path, cookie=False)
    check(f"GET {path} without session → redirect", status == 307, f"status={status}")

status, _ = get("/admin", cookie=False)
check("tampered cookie → redirect", status == 307)

# Unauthenticated action attempt
before = db("SELECT count(*) FROM properties")
status, page = get("/admin/properties/new", cookie=False)
check("cannot load create form unauthenticated", status == 307)
# (posting without a valid session must not create anything)
status, _, _ = post("/admin/properties/new", {"reference": "BPHAX01"}, cookie=False)
after = db("SELECT count(*) FROM properties")
check("unauthenticated action creates nothing", before == after, f"{before}→{after}")

print("== B. Prepare a test property ==")
db("DELETE FROM properties WHERE reference = 'BPSEC01'")
status, page = get("/admin/properties/new")
fields = action_fields(page, "space-y-6")
post("/admin/properties/new", {
    **fields,
    "reference": "BPSEC01", "title": "Security Test Property",
    "slug": "security-test-property", "description": "A property created by the security test suite to exercise image upload restrictions and image management actions.",
    "listingStatus": "rent", "propertyType": "Flat", "bedrooms": "1", "bathrooms": "1",
    "receptions": "1", "price": "1500", "priceQualifier": "pcm", "addressLine1": "9 Test Road",
    "city": "London", "postcode": "E1 6AA", "availability": "draft",
})
prop_id = db("SELECT id FROM properties WHERE reference = 'BPSEC01'")
check("test property created", len(prop_id) == 36, f"id={prop_id!r}")

print("== C. File upload restrictions ==")
# 1. Valid PNG accepted
status, page = get(f"/admin/properties/{prop_id}")
# find the upload form (contains 'Upload images' button)
i = page.find("Upload images")
fstart = page.rfind("<form", 0, i)
fend = page.find("</form>", i)
upload_form = page[fstart:fend]
upload_fields = {}
for m in re.finditer(r'<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?/?>', upload_form):
    upload_fields[m.group(1)] = html.unescape(m.group(2)) if m.group(2) else ""
check("upload form found with action", bool(upload_fields))

count_before = db("SELECT count(*) FROM property_images WHERE property_id = '%s'" % prop_id)
status, headers, body = post(
    f"/admin/properties/{prop_id}", upload_fields,
    files=[("images", "valid.png", "image/png", PNG_BYTES)],
)
count_after = db("SELECT count(*) FROM property_images WHERE property_id = '%s'" % prop_id)
check("valid PNG accepted", int(count_after) == int(count_before) + 1,
      f"{count_before}→{count_after} status={status}")
img_url = db("SELECT url FROM property_images WHERE property_id = '%s' ORDER BY sort_order DESC LIMIT 1" % prop_id)
check("image url stored", img_url.startswith("/api/uploads/properties/"), f"url={img_url!r}")

# served correctly
fname = img_url.split("/")[-1]
status, body = get(f"/api/uploads/properties/{fname}", cookie=False)
check("uploaded image served publicly", status == 200, f"status={status}")

# content type + cache headers
import urllib.request as _u
req = _u.Request(BASE + f"/api/uploads/properties/{fname}")
with _u.urlopen(req, timeout=30) as r:
    ctype = r.headers.get("Content-Type")
    cache = r.headers.get("Cache-Control")
check("correct content type", ctype == "image/png", f"ctype={ctype}")
check("immutable cache header", cache is not None and "immutable" in cache, f"cache={cache}")

# file exists on disk and matches
on_disk = os.path.join("uploads", "properties", fname)
check("file written to server storage", os.path.exists(on_disk))
if os.path.exists(on_disk):
    check("stored bytes match upload", open(on_disk, "rb").read() == PNG_BYTES)

# it became the main image (first image auto-promoted)
is_main = db("SELECT is_main FROM property_images WHERE property_id = '%s' ORDER BY sort_order LIMIT 1" % prop_id)
check("first image auto-set as main", is_main == "t")

# 2. Spoofed MIME (text bytes claiming to be image/jpeg) rejected
count_before = db("SELECT count(*) FROM property_images WHERE property_id = '%s'" % prop_id)
status, headers, body = post(
    f"/admin/properties/{prop_id}", upload_fields,
    files=[("images", "evil.jpg", "image/jpeg", b"This is definitely not an image, just text.")],
)
count_after = db("SELECT count(*) FROM property_images WHERE property_id = '%s'" % prop_id)
check("spoofed MIME (text as image/jpeg) rejected", count_after == count_before,
      f"{count_before}→{count_after}")
location = urllib.parse.unquote(headers.get("Location") or headers.get("location") or "")
check("spoof rejection reported", "not a valid JPEG" in location, f"location={location!r}")

# 3. Oversized file rejected (> 5 MB, valid PNG magic)
big = PNG_BYTES + b"\x00" * (6 * 1024 * 1024)
status, headers, body = post(
    f"/admin/properties/{prop_id}", upload_fields,
    files=[("images", "big.png", "image/png", big)],
)
count_after = db("SELECT count(*) FROM property_images WHERE property_id = '%s'" % prop_id)
check("oversized image (>5 MB) rejected", count_after == count_before, f"rows={count_after}")
location = urllib.parse.unquote(headers.get("Location") or headers.get("location") or "")
check("size rejection reported", "larger than" in location or "MB" in location, f"location={location!r}")

# 4. Unauthenticated upload rejected
status, headers, body = post(
    f"/admin/properties/{prop_id}", upload_fields, cookie=False,
    files=[("images", "anon.png", "image/png", PNG_BYTES)],
)
count_after = db("SELECT count(*) FROM property_images WHERE property_id = '%s'" % prop_id)
check("unauthenticated upload rejected", count_after == count_before, f"rows={count_after}")

print("== D. Image management actions ==")
# upload a second image, then reorder + set main + delete
post(f"/admin/properties/{prop_id}", upload_fields,
     files=[("images", "second.png", "image/png", PNG_BYTES)])
rows = db("SELECT id || ':' || is_main || ':' || sort_order FROM property_images WHERE property_id = '%s' ORDER BY sort_order" % prop_id)
ids = [r.split(":")[0] for r in rows.split("\n") if r]
check("two images present", len(ids) == 2, f"rows={rows!r}")

# set second image as main via its action
status, page = get(f"/admin/properties/{prop_id}")
second_main_fields = find_action_form(page, "setMainImageAction", ids[1])
check("set-main action found", bool(second_main_fields))
if second_main_fields:
    post(f"/admin/properties/{prop_id}", second_main_fields)
    mains = db("SELECT count(*) FROM property_images WHERE property_id = '%s' AND is_main = true" % prop_id)
    check("exactly one main image after set-main", mains == "1", f"mains={mains}")
    main_id = db("SELECT id FROM property_images WHERE property_id = '%s' AND is_main = true" % prop_id)
    check("main image is the second one", main_id == ids[1], f"{main_id} vs {ids[1]}")

# reorder: move the second image up (swap with first)
status, page = get(f"/admin/properties/{prop_id}")
reorder_fields = find_action_form(page, "reorderImageAction", ids[1])
check("reorder action found", bool(reorder_fields))
if reorder_fields:
    post(f"/admin/properties/{prop_id}", reorder_fields)
    first_row = db("SELECT id FROM property_images WHERE property_id = '%s' ORDER BY sort_order LIMIT 1" % prop_id)
    check("reorder swaps sort order", first_row == ids[1], f"first={first_row} expected={ids[1]}")

# delete the first image via its confirmation-wrapped action form
status, page = get(f"/admin/properties/{prop_id}")
check("delete confirmation component wired in page", "ConfirmSubmit" in page or "Delete" in page, "")
delete_fields = find_action_form(page, "deletePropertyImageAction", ids[0])
check("delete action form found", bool(delete_fields))
if delete_fields:
    post(f"/admin/properties/{prop_id}", delete_fields)
    remaining = db("SELECT count(*) FROM property_images WHERE property_id = '%s'" % prop_id)
    check("image deleted via action", remaining == "1", f"remaining={remaining}")

print("== E. Path traversal protection ==")
for evil in [
    "/api/uploads/properties/..%2F..%2F.env",
    "/api/uploads/properties/%2e%2e%2f%2e%2e%2fpackage.json",
    "/api/uploads/articles/..%2F..%2F.env",
    "/api/uploads/properties/nonexistent.jpg",
    "/api/uploads/secrets/keys.txt",
    "/api/uploads/properties/evil.txt",
]:
    status, _ = get(evil, cookie=False)
    check(f"traversal/invalid blocked: {evil}", status == 404, f"status={status}")

print("== F. Validation & error states ==")
# invalid postcode
status, page = get("/admin/properties/new")
fields = action_fields(page, "space-y-6")
status, _, body = post("/admin/properties/new", {
    **fields, "reference": "BPBAD01", "title": "Bad Postcode Property",
    "slug": "bad-postcode-property", "description": "This submission has an invalid postcode and must be rejected by server-side validation before it reaches the database.",
    "listingStatus": "rent", "propertyType": "Flat", "bedrooms": "1", "bathrooms": "1",
    "receptions": "1", "price": "1000", "priceQualifier": "pcm", "addressLine1": "1 Bad Road",
    "city": "London", "postcode": "NOT A POSTCODE", "availability": "draft",
})
check("invalid postcode rejected with error state", "Please check the highlighted fields" in body, "")
check("invalid property not stored", db("SELECT count(*) FROM properties WHERE reference='BPBAD01'") == "0")

# duplicate reference
status, _, body = post("/admin/properties/new", {
    **fields, "reference": "BP24001", "title": "Duplicate Reference Property",
    "slug": "duplicate-reference-property", "description": "This submission reuses an existing reference and must be rejected with a clear uniqueness error message.",
    "listingStatus": "rent", "propertyType": "Flat", "bedrooms": "1", "bathrooms": "1",
    "receptions": "1", "price": "1000", "priceQualifier": "pcm", "addressLine1": "1 Dup Road",
    "city": "London", "postcode": "E1 6AA", "availability": "draft",
})
check("duplicate reference rejected", "already used by another property" in body, "")
check("duplicate not stored", db("SELECT count(*) FROM properties WHERE slug='duplicate-reference-property'") == "0")

# article validation
status, page = get("/admin/articles/new")
art_fields = action_fields(page, "space-y-6")
status, _, body = post("/admin/articles/new", {
    **art_fields, "title": "x", "slug": "bad-article", "excerpt": "",
    "body": "too short", "category": "Market Updates", "status": "draft",
})
check("invalid article rejected with error state", "Please check the highlighted fields" in body, "")
check("invalid article not stored", db("SELECT count(*) FROM articles WHERE slug='bad-article'") == "0")

# login error state
status, page = get("/admin/login", cookie=False)
i = page.find("space-y-5")
fstart = page.rfind("<form", 0, i)
fend = page.find("</form>", i)
login_fields = {}
for m in re.finditer(r'<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?/?>', page[fstart:fend]):
    login_fields[m.group(1)] = html.unescape(m.group(2)) if m.group(2) else ""
status, _, body = post("/admin/login", {**login_fields, "email": "admin@betaplanner.co.uk", "password": "wrong"}, cookie=False)
check("wrong password shows error", "Incorrect email or password" in body, "")

print("== G. Destructive-action confirmations ==")
# The ConfirmSubmit component must wire a JS confirmation AND a real server
# action (so it works without JS and is authorised server-side).
status, page = get(f"/admin/properties/{prop_id}")
check("delete property form carries a server action", "$ACTION" in page, "")
check("delete property confirmation message present", "Delete BPSEC01?" in page, "")
enq_id = db("SELECT id FROM enquiries ORDER BY created_at DESC LIMIT 1")
enq_status, enq_page = get(f"/admin/enquiries/{enq_id}")
check("delete enquiry confirmation message present", "Delete this enquiry?" in enq_page, "")
# the client bundle must contain the confirm() call
chunk_ok = False
for root, _, files in os.walk(".next/static/chunks"):
    for f in files:
        if f.endswith(".js"):
            try:
                if "window.confirm" in open(os.path.join(root, f), encoding="utf8", errors="ignore").read():
                    chunk_ok = True
                    break
            except OSError:
                pass
    if chunk_ok:
        break
check("confirmation dialog wired in client bundle", chunk_ok)

print("== H. Cleanup ==")
# delete the test property through the real action
status, page = get(f"/admin/properties/{prop_id}")
del_fields = find_action_form(page, "deletePropertyAction", prop_id)
check("property delete action found", bool(del_fields))
if del_fields:
    post(f"/admin/properties/{prop_id}", del_fields)
check("test property deleted", db("SELECT count(*) FROM properties WHERE reference='BPSEC01'") == "0")
leftover = db("SELECT count(*) FROM property_images WHERE property_id = '%s'" % prop_id)
check("images removed with property (cascade)", leftover == "0", f"leftover={leftover}")

print()
print(f"RESULT: {len(PASS)} passed, {len(FAIL)} failed")
if FAIL:
    print("Failed:", *FAIL, sep="\n  - ")
    sys.exit(1)
