#!/usr/bin/env python3
"""India news -> Hindi YouTube Shorts, on a free stack.
RSS feeds -> Gemini (free tier) -> Pillow frame -> edge-tts voice -> ffmpeg -> YouTube Data API.
All settings come from environment variables (see the workflow file)."""
import asyncio, datetime as dt, glob, hashlib, html, json, os, re, subprocess, sys, time
import urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).parent
OUT = ROOT / "out"
STATE = ROOT / "posted.json"

COUNT = int(os.getenv("VIDEO_COUNT", "4"))
SPACING_MIN = int(os.getenv("SPACING_MIN", "150"))          # 2.5 hours
START_DELAY_MIN = int(os.getenv("START_DELAY_MIN", "30"))
DRY_RUN = os.getenv("DRY_RUN") == "1"                        # build videos, skip upload
MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")        # check the current name in Google AI Studio
VOICE = os.getenv("TTS_VOICE", "hi-IN-MadhurNeural")
CHANNEL = os.getenv("CHANNEL_NAME", "")
FEEDS = [f.strip() for f in os.getenv("FEEDS", ",".join([
    "https://feeds.bbci.co.uk/hindi/rss.xml",
    "https://www.thehindu.com/news/national/feeder/default.rss",
    "https://news.google.com/rss?hl=hi&gl=IN&ceid=IN:hi",
])).split(",") if f.strip()]

W, H = 1080, 1920
RED, YELLOW, GREY = (200, 16, 30), (255, 221, 0), (236, 236, 236)


# ---------- helpers ----------
def http(url, data=None, headers=None, timeout=60):
    h = {"User-Agent": "Mozilla/5.0 (news-shorts-bot)"}
    h.update(headers or {})
    req = urllib.request.Request(url, data=data, headers=h)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def clean(t):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t or ""))).strip()


def load_state():
    try:
        return set(json.loads(STATE.read_text()))
    except Exception:
        return set()


def save_state(ids):
    STATE.write_text(json.dumps(sorted(ids)[-500:], indent=0))


# ---------- 1. fetch stories ----------
def fetch_stories():
    stories = []
    for url in FEEDS:
        try:
            root = ET.fromstring(http(url))
        except Exception as e:
            print(f"! feed failed, skipping: {url} ({e})")
            continue
        for item in root.iter("item"):
            title = clean(item.findtext("title"))
            if not title:
                continue
            stories.append({
                "id": hashlib.sha1(title.lower().encode()).hexdigest()[:16],
                "title": title,
                "text": clean(item.findtext("description"))[:500],
                "link": (item.findtext("link") or "").strip(),
                "source": urllib.parse.urlparse(url).netloc,
            })
    seen, uniq = set(), []
    for s in stories:
        if s["id"] not in seen:
            seen.add(s["id"])
            uniq.append(s)
    return uniq


# ---------- 2. Gemini picks + writes Hindi copy ----------
def gemini(prompt):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"
    body = json.dumps({"contents": [{"parts": [{"text": prompt}]}],
                       "generationConfig": {"responseMimeType": "application/json", "temperature": 0.3}}).encode()
    hdr = {"x-goog-api-key": os.environ["GEMINI_API_KEY"], "content-type": "application/json"}
    for attempt in range(3):
        try:
            data = json.loads(http(url, body, hdr, timeout=120))
            return json.loads(data["candidates"][0]["content"]["parts"][0]["text"])
        except Exception as e:
            print(f"! gemini attempt {attempt + 1} failed: {e}")
            time.sleep(20 * (attempt + 1))
    raise RuntimeError("Gemini failed 3 times (rate limit or wrong model name?)")


def curate(stories):
    pool = stories[: COUNT * 6]
    listing = "\n".join(f"{i}. {s['title']} | {s['text']}" for i, s in enumerate(pool))
    prompt = f"""You are a careful Hindi news editor. From the numbered stories below choose the {COUNT} most
important for an Indian audience (different events, no duplicates). Use ONLY facts present in the provided text;
never invent numbers, names, quotes or outcomes. Neutral tone, no communal or inflammatory framing. If the text is
thin, stay at headline-level facts. Return a JSON array of {COUNT} objects with keys:
index (int), headline_hi (Hindi, max 80 chars), summary_hi (Hindi, 3-4 short sentences, max 280 chars),
voiceover_hi (Hindi, 45-60 words, begins with the headline), image_query_en (2-4 English words for a generic neutral
stock photo, e.g. "parliament building"; never a specific person, religion or community).

STORIES:
{listing}"""
    picks = []
    for p in gemini(prompt):
        try:
            s = dict(pool[int(p["index"])])
            s.update({k: str(p[k]).strip() for k in ("headline_hi", "summary_hi", "voiceover_hi", "image_query_en")})
            picks.append(s)
        except Exception:
            continue
    return picks[:COUNT]


# ---------- 3. image frame ----------
def find_font():
    if os.getenv("FONT_PATH"):
        return os.environ["FONT_PATH"]
    for pat in ("/usr/share/fonts/**/NotoSansDevanagari-Bold.ttf", "/usr/share/fonts/**/NotoSansDevanagari*Bold*.ttf",
                "/usr/share/fonts/**/FreeSansBold.ttf"):
        hits = glob.glob(pat, recursive=True)
        if hits:
            return hits[0]
    raise RuntimeError("No Hindi font found: install fonts-noto-core")


def font(size):
    return ImageFont.truetype(find_font(), size, layout_engine=ImageFont.Layout.RAQM)


def wrap(text, f, max_w):
    lines, cur = [], ""
    for word in text.split():
        t = f"{cur} {word}".strip()
        if f.getlength(t) <= max_w or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = word
    return lines + [cur] if cur else lines


def fit(text, max_w, max_h, start, minimum, spacing=1.35):
    for size in range(start, minimum - 1, -2):
        f = font(size)
        lines = wrap(text, f, max_w)
        if len(lines) * size * spacing <= max_h:
            return f, lines, size
    f = font(minimum)
    return f, wrap(text, f, max_w), minimum


def draw_block(d, lines, f, size, cx, top, fill, spacing=1.35):
    y = top
    for ln in lines:
        d.text((cx - f.getlength(ln) / 2, y), ln, font=f, fill=fill)
        y += size * spacing
    return y


def top_image(query, height):
    key = os.getenv("PEXELS_API_KEY")
    if key and query:
        try:
            q = urllib.parse.urlencode({"query": query, "per_page": 1, "orientation": "landscape"})
            data = json.loads(http("https://api.pexels.com/v1/search?" + q, headers={"Authorization": key}))
            img = Image.open(BytesIO(http(data["photos"][0]["src"]["large"]))).convert("RGB")
            scale = max(W / img.width, height / img.height)
            img = img.resize((int(img.width * scale) + 1, int(img.height * scale) + 1))
            l, t = (img.width - W) // 2, (img.height - height) // 2
            return img.crop((l, t, l + W, t + height))
        except Exception as e:
            print(f"! stock image failed, using gradient: {e}")
    g = Image.new("RGB", (W, height))
    px = g.load()
    for y in range(height):
        for x in range(0, W):
            k = y / height
            px[x, y] = (int(15 + 40 * k), int(25 + 10 * k), int(60 + 50 * (1 - k)))
    return g


def render_frame(headline, summary, query, out_path):
    img = Image.new("RGB", (W, H), GREY)
    top_h = 760
    img.paste(top_image(query, top_h), (0, 0))
    d = ImageDraw.Draw(img)
    # breaking banner
    bf = ImageFont.truetype(find_font(), 46)
    d.polygon([(40, 60), (560, 60), (520, 135), (40, 135)], fill=RED)
    d.text((70, 72), "BREAKING NEWS", font=bf, fill="white")
    # white headline band
    d.rectangle([0, top_h, W, 1250], fill="white")
    f, lines, size = fit(headline, W - 100, 440, 84, 50)
    block_h = len(lines) * size * 1.35
    draw_block(d, lines, f, size, W // 2, top_h + (490 - block_h) / 2, RED)
    # yellow summary box
    d.rounded_rectangle([50, 1290, W - 50, 1780], radius=22, fill=YELLOW)
    f, lines, size = fit(summary, W - 160, 430, 56, 34)
    block_h = len(lines) * size * 1.35
    draw_block(d, lines, f, size, W // 2, 1290 + (490 - block_h) / 2, (0, 0, 0))
    if CHANNEL:
        cf = font(34)
        d.text((W / 2 - cf.getlength(CHANNEL) / 2, 1820), CHANNEL, font=cf, fill=(60, 60, 60))
    img.save(out_path)


# ---------- 4. voice + video ----------
async def _edge(text, path):
    import edge_tts
    await edge_tts.Communicate(text, VOICE, rate="+5%").save(str(path))


def speak(text, path):
    try:
        asyncio.run(_edge(text, path))
    except Exception as e:
        print(f"! edge-tts failed, falling back to gTTS: {e}")
        from gtts import gTTS
        gTTS(text, lang="hi").save(str(path))


def make_video(png, mp3, mp4):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-framerate", "30", "-i", str(png),
                    "-i", str(mp3), "-t", "59", "-c:v", "libx264", "-tune", "stillimage", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(mp4)], check=True)


# ---------- 5. YouTube ----------
def youtube():
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build
    creds = Credentials(None, refresh_token=os.environ["YT_REFRESH_TOKEN"],
                        token_uri="https://oauth2.googleapis.com/token",
                        client_id=os.environ["YT_CLIENT_ID"], client_secret=os.environ["YT_CLIENT_SECRET"],
                        scopes=["https://www.googleapis.com/auth/youtube.upload"])
    return build("youtube", "v3", credentials=creds)


def upload(yt, mp4, story, publish_at):
    from googleapiclient.http import MediaFileUpload
    desc = (f"{story['summary_hi']}\n\nस्रोत / Source: {story['source']} {story['link']}\n"
            "आवाज़ AI से बनाई गई है / Voice is AI-generated.\n\n#shorts #news #india #समाचार")
    body = {"snippet": {"title": f"{story['headline_hi']} #shorts"[:95], "description": desc[:4900],
                        "categoryId": "25", "defaultLanguage": "hi", "defaultAudioLanguage": "hi",
                        "tags": ["news", "india", "hindi news", "shorts"]},
            "status": {"privacyStatus": "private", "publishAt": publish_at, "selfDeclaredMadeForKids": False}}
    req = yt.videos().insert(part="snippet,status", body=body,
                             media_body=MediaFileUpload(str(mp4), mimetype="video/mp4", resumable=True))
    resp = None
    while resp is None:
        _, resp = req.next_chunk()
    return resp["id"]


# ---------- main ----------
def main():
    OUT.mkdir(exist_ok=True)
    posted = load_state()
    stories = [s for s in fetch_stories() if s["id"] not in posted]
    if not stories:
        sys.exit("No new stories found (all feeds failed or everything already posted).")
    picks = curate(stories)
    print(f"Selected {len(picks)} stories")
    yt = None if DRY_RUN else youtube()
    start = dt.datetime.now(dt.timezone.utc) + dt.timedelta(minutes=START_DELAY_MIN)
    for i, s in enumerate(picks):
        base = OUT / f"short_{i + 1}"
        render_frame(s["headline_hi"], s["summary_hi"], s["image_query_en"], f"{base}.png")
        speak(s["voiceover_hi"], f"{base}.mp3")
        make_video(f"{base}.png", f"{base}.mp3", f"{base}.mp4")
        when = (start + dt.timedelta(minutes=SPACING_MIN * i)).strftime("%Y-%m-%dT%H:%M:%SZ")
        if DRY_RUN:
            print(f"[dry run] built {base}.mp4 -> would publish {when}: {s['headline_hi']}")
            continue
        try:
            vid = upload(yt, f"{base}.mp4", s, when)
            print(f"Uploaded https://youtu.be/{vid} scheduled {when}")
            posted.add(s["id"])
        except Exception as e:
            print(f"! upload failed for '{s['title']}': {e}")
    if not DRY_RUN:
        save_state(posted)


if __name__ == "__main__":
    main()
    
