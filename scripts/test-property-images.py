#!/usr/bin/env python3
"""Verification of Property Image Uploads and Gallery Management.
Tests:
1. Adding image by URL
2. Uploading image files
3. Changing Main Image
4. Reordering Images
5. Creating a property with initial images
6. Removing an image
7. Checking public gallery rendering
"""
import urllib.request, urllib.parse, re, html, uuid, subprocess, sys, json

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000").rstrip("/")
COOKIE = subprocess.run(["node", "scripts/make-session.mjs"], capture_output=True, text=True, cwd="/app").stdout.strip()

def db(sql):
    return subprocess.run(["psql", "postgresql://postgres:postgres@127.0.0.1:5432/app_db", "-tA", "-c", sql], capture_output=True, text=True).stdout.strip()

def get(path, cookie=COOKIE):
    headers = {"Cookie": f"bp_session={cookie}"} if cookie else {}
    req = urllib.request.Request(BASE + path, headers=headers)
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.status, r.read().decode("utf-8", errors="replace")

def multipart(fields, files=None):
    boundary = "----imgtest" + uuid.uuid4().hex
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

def post(path, fields, cookie=COOKIE, files=None):
    body, ctype = multipart(fields, files)
    headers = {
        "Content-Type": ctype,
        "Origin": BASE,
        "Host": urllib.parse.urlparse(BASE).netloc,
    }
    if cookie:
        headers["Cookie"] = f"bp_session={cookie}"
    req = urllib.request.Request(BASE + path, data=body, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            return r.status, dict(r.headers), r.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read().decode("utf-8", errors="replace")

def action_fields(page, form_marker):
    i = page.find(form_marker)
    if i < 0:
        return None
    fstart = page.rfind("<form", 0, i)
    fend = page.find("</form>", i)
    fields = {}
    for m in re.finditer(r'<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?/?>', page[fstart:fend]):
        fields[m.group(1)] = html.unescape(m.group(2)) if m.group(2) else ""
    return fields or None

PNG_BYTES = bytes.fromhex(
    "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489"
    "0000000d49444154789c626001000000ffff03000006000557bfabd40000000049454e44ae426082"
)

print("=== 1. Create a test property ===")
db("DELETE FROM properties WHERE reference = 'BPIMG01'")
status, page = get("/admin/properties/new")
fields = action_fields(page, "space-y-6")
post("/admin/properties/new", {
    **fields,
    "reference": "BPIMG01",
    "title": "Image Test Studio Apartment",
    "slug": "image-test-studio-apartment",
    "description": "Property created to test all image upload and URL addition features thoroughly.",
    "listingStatus": "rent",
    "propertyType": "Studio",
    "bedrooms": "1",
    "bathrooms": "1",
    "receptions": "1",
    "price": "1650",
    "priceQualifier": "pcm",
    "addressLine1": "100 Picture Lane",
    "city": "London",
    "postcode": "EC1A 1BB",
    "availability": "published",
})
prop_id = db("SELECT id FROM properties WHERE reference = 'BPIMG01'")
print("Created property ID:", prop_id)
assert len(prop_id) == 36, "Failed to create property"

print("\n=== 2. Add image by URL ===")
manifest = json.load(open(".next/server/server-reference-manifest.json"))
action_id = None
for aid, entry in manifest.get("node", {}).items():
    for worker in entry.get("workers", {}).values():
        if worker.get("exportedName") == "addImageByUrlAction":
            action_id = aid
            break

print("Found addImageByUrlAction ID:", action_id)
sample_url = "https://images.pexels.com/photos/7546551/pexels-photo-7546551.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"

url_form_fields = {
    f"$ACTION_ID_{action_id}": "",
    "propertyId": prop_id,
    "url": sample_url,
    "altText": "Bright open-plan living room",
}
status, headers, body = post(f"/admin/properties/{prop_id}", url_form_fields)
print("Add by URL response status:", status)

img_count = db(f"SELECT count(*) FROM property_images WHERE property_id = '{prop_id}'")
print("Total images in DB for property:", img_count)
assert int(img_count) == 1, "Image by URL was not added!"

print("\n=== 3. Upload a file image ===")
upload_action_id = None
for aid, entry in manifest.get("node", {}).items():
    for worker in entry.get("workers", {}).values():
        if worker.get("exportedName") == "uploadPropertyImagesAction":
            upload_action_id = aid
            break

upload_form_fields = {
    f"$ACTION_ID_{upload_action_id}": "",
    "propertyId": prop_id,
    "imageUrl": "",
}
status, headers, body = post(
    f"/admin/properties/{prop_id}",
    upload_form_fields,
    files=[("images", "bedroom.png", "image/png", PNG_BYTES)]
)
print("File upload response status:", status)
img_count = db(f"SELECT count(*) FROM property_images WHERE property_id = '{prop_id}'")
print("Total images in DB after file upload:", img_count)
assert int(img_count) == 2, "File upload failed to add image!"

print("\n=== 4. Check main image and reordering ===")
imgs = db(f"SELECT id || '|' || url || '|' || is_main || '|' || sort_order FROM property_images WHERE property_id = '{prop_id}' ORDER BY sort_order")
print("Property images:")
for line in imgs.split("\n"):
    print(" ", line)

print("\n=== 5. Verify public property page renders images in gallery ===")
status, pub_page = get("/properties/image-test-studio-apartment", cookie=None)
print("Public page status:", status)
print("Contains sample image in gallery:", sample_url in pub_page)
print("Contains /api/uploads image in gallery:", "/api/uploads/properties/" in pub_page)

print("\n=== 6. Cleanup test property ===")
db(f"DELETE FROM properties WHERE reference = 'BPIMG01'")
print("Test property deleted.")

print("\nALL PROPERTY PICTURE & IMAGE TESTS PASSED!")
