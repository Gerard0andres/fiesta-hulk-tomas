"""Genera una invitación HTML autocontenida con los datos de evento.json."""
from argparse import ArgumentParser
from base64 import b64encode
from datetime import date, datetime, time, timedelta
import json
from pathlib import Path
import re
from shutil import copyfile
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
SANTIAGO = ZoneInfo("America/Santiago")


def data_url(filename, mime):
    content = (ROOT / "assets" / filename).read_bytes()
    return f"data:{mime};base64,{b64encode(content).decode('ascii')}"


def event_config(config):
    event = json.loads(config.read_text(encoding="utf-8"))
    day = date.fromisoformat(event["date"])
    next_day = day + timedelta(days=1)
    midnight = datetime.combine(next_day, time.min, SANTIAGO)
    start = time.fromisoformat(event["start_time"]) if event["start_time"] else time.min
    end = time.fromisoformat(event["end_time"]) if event["end_time"] else None
    if end and (not event["start_time"] or end <= start):
        raise ValueError("La hora de término debe ser posterior a la hora de inicio.")
    event["nextDate"] = next_day.isoformat()
    event["startsAt"] = datetime.combine(day, start, SANTIAGO).isoformat()
    event["endsAt"] = datetime.combine(day, end, SANTIAGO).isoformat() if end else ""
    event["dayAfter"] = midnight.isoformat()
    if event["google_form_url"]:
        url = urlparse(event["google_form_url"])
        if (url.scheme != "https" or url.netloc != "docs.google.com" or
                not re.fullmatch(r"/forms/d/(?:e/)?[\w-]+/viewform", url.path)):
            raise ValueError("Usa el enlace largo de Google Forms que termina en /viewform.")
    if event["maps_url"]:
        url = urlparse(event["maps_url"])
        is_map = (
            url.netloc in {"maps.app.goo.gl", "maps.google.com"}
            or url.netloc in {"www.google.com", "google.com", "www.google.cl", "google.cl"}
            and url.path.startswith("/maps")
        )
        if url.scheme != "https" or not is_map:
            raise ValueError("Usa un enlace HTTPS válido de Google Maps.")
    return event


def serialize(value):
    return json.dumps(value, ensure_ascii=False).replace("<", "\\u003c")


def build(output, config, web_origin=None):
    def media(filename, mime):
        if not web_origin:
            return data_url(filename, mime)
        target = output.parent / "assets" / filename
        target.parent.mkdir(parents=True, exist_ok=True)
        copyfile(ROOT / "assets" / filename, target)
        return "assets/" + filename

    def share_metadata(page_url, origin):
        return f'''<meta property="og:type" content="website">
  <meta property="og:title" content="Fiesta Hulk de Tomás Ignacio">
  <meta property="og:description" content="¡Estás invitado a celebrar con Tomás!">
  <meta property="og:url" content="{page_url}">
  <meta property="og:image" content="{origin}/assets/tomas-whatsapp-cuadrada.jpg">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="720">
  <meta property="og:image:height" content="720">
  <meta property="og:image:alt" content="Tomás Ignacio vestido de Hulk. Presiona acá para abrir la invitación">'''

    origin = web_origin.rstrip("/") if web_origin else None
    if origin:
        media("tomas-whatsapp-cuadrada.jpg", "image/jpeg")
    source = ROOT / "src"
    css = (source / "style.css").read_text(encoding="utf-8")
    fonts = {
        "BANGERS": "Bangers-Regular.woff",
        "COMICBODY": "ComicNeue-Regular.woff",
        "COMICBOLD": "ComicNeue-Bold.woff",
    }
    for key, filename in fonts.items():
        css = css.replace(f"@@{key}@@", media(filename, "font/woff"))
    html = (source / "index.html").read_text(encoding="utf-8")
    content = {
        "CSS": css,
        "JS": (source / "app.js").read_text(encoding="utf-8"),
        "MUSIC": media("musica.mp3", "audio/mpeg"),
        "HULK": media("hulk-sticker.webp", "image/webp"),
        "FAVICON": media("hulk-favicon-64.png", "image/png"),
        "COVER": media("tomas-hulk-portada.webp", "image/webp"),
        "JUMP": media("tomas-salto.webp", "image/webp"),
        "WAVE": media("tomas-saludo.webp", "image/webp"),
        "EVENT": serialize(event_config(config)),
        "PREVIEW": share_metadata(origin + "/", origin) if origin else "",
    }

    def write_page(path, values):
        markup = re.sub(r"@@([A-Z]+)@@", lambda match: values[match[1]], html)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(markup, encoding="utf-8")

    write_page(output, content)
    if origin:
        share_content = {
            **content,
            **{key: "../" + content[key] for key in ("MUSIC", "HULK", "FAVICON", "COVER", "JUMP", "WAVE")},
            "CSS": css.replace('url("assets/', 'url("../assets/'),
        }
        for route in ("compartir", "invitacion"):
            share_content["PREVIEW"] = share_metadata(f"{origin}/{route}/", origin)
            write_page(output.parent / route / "index.html", share_content)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, nargs="?", default=ROOT / "dist" / "index.html")
    parser.add_argument("--datos", type=Path, default=ROOT / "evento.json")
    parser.add_argument("--web-origin", help="Origen HTTPS para la versión publicada")
    parser.add_argument("--editor", type=Path, help="Genera el editor local en esta ruta")
    args = parser.parse_args()
    build(args.output, args.datos, args.web_origin)
    if args.editor:
        template = (ROOT / "src" / "editor.html").read_text(encoding="utf-8")
        state = serialize(json.loads(args.datos.read_text(encoding="utf-8")))
        args.editor.write_text(template.replace("@@EDITOR@@", state), encoding="utf-8")
