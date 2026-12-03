"""Download one public video link onto disk."""

from __future__ import annotations

import ipaddress
import shutil
import socket
from pathlib import Path
from urllib.parse import urlparse

from app.media_tools import MediaError


def validate_video_url(url: str) -> str:
    """Accept a public http(s) address and reject local or private targets."""
    cleaned = url.strip()
    if len(cleaned) > 2000:
        raise MediaError("That link is too long.")
    parsed = urlparse(cleaned)
    host = (parsed.hostname or "").strip("[]").lower()
    if parsed.scheme not in {"http", "https"} or not host:
        raise MediaError("Use an http or https video link.")
    if host in {"localhost", "localhost.localdomain"} or host.endswith(".local"):
        raise MediaError("That link is not a public video address.")
    try:
        numeric = ipaddress.ip_address(host)
    except ValueError:
        numeric = None
    if numeric is not None and _blocked(numeric):
        raise MediaError("That link is not a public video address.")
    if numeric is None:
        try:
            infos = socket.getaddrinfo(host, parsed.port or 443)
        except socket.gaierror as exc:
            raise MediaError("Could not resolve that link.") from exc
        for info in infos:
            address = ipaddress.ip_address(info[4][0])
            if _blocked(address):
                raise MediaError("That link is not a public video address.")
    return cleaned


def download_video(url: str, folder: Path) -> tuple[Path, str]:
    """Save one video with yt-dlp and return the file plus a title."""
    import yt_dlp

    public = validate_video_url(url)
    incoming = folder / "_incoming"
    if incoming.exists():
        shutil.rmtree(incoming)
    incoming.mkdir(parents=True)
    options = {
        "format": "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
        "outtmpl": str(incoming / "source.%(ext)s"),
        "merge_output_format": "mp4",
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "socket_timeout": 30,
        "retries": 2,
    }
    try:
        with yt_dlp.YoutubeDL(options) as downloader:
            info = downloader.extract_info(public, download=True)
    except Exception as exc:
        shutil.rmtree(incoming, ignore_errors=True)
        raise MediaError(f"Could not download that video. {exc}".strip()) from exc

    files = [path for path in incoming.iterdir() if path.is_file()]
    if not files:
        shutil.rmtree(incoming, ignore_errors=True)
        raise MediaError("No video was downloaded from that link.")
    chosen = next((path for path in files if path.suffix.lower() == ".mp4"), files[0])
    suffix = chosen.suffix.lower() if chosen.suffix else ".mp4"
    if suffix not in {".mp4", ".webm", ".mkv", ".mov", ".m4v"}:
        suffix = ".mp4"
    target = folder / f"media{suffix}"
    if target.exists():
        target.unlink()
    chosen.replace(target)
    shutil.rmtree(incoming, ignore_errors=True)
    title = ""
    if isinstance(info, dict):
        title = str(info.get("title") or "").strip()
    return target, title[:120]


def _blocked(address: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    return bool(
        address.is_private
        or address.is_loopback
        or address.is_link_local
        or address.is_reserved
        or address.is_multicast
        or address.is_unspecified
    )
