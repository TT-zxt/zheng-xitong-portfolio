from pathlib import Path
import math
import subprocess

ASSETS = Path("assets").resolve()
LADDER = (
    ("360p", 640, 360, "210k", "270k", "270k", "56k"),
    ("480p", 854, 480, "400k", "530k", "530k", "64k"),
    ("720p", 1280, 720, "950k", "1400k", "1400k", "96k"),
)

def encode_variant(source, folder, width, height, bit_rate, max_rate, buffer, audio_rate):
    folder.mkdir(parents=True, exist_ok=True)
    subprocess.run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-y",
        "-i", str(source), "-map", "0:v:0", "-map", "0:a:0", "-map_metadata", "-1",
        "-vf", f"scale={width}:{height}:flags=lanczos,setsar=1,fps=30",
        "-c:v", "libx264", "-threads", "4", "-preset", "veryfast",
        "-profile:v", "main", "-level:v", "3.1", "-pix_fmt", "yuv420p",
        "-b:v", bit_rate, "-maxrate", max_rate, "-bufsize", buffer,
        "-g", "60", "-keyint_min", "60", "-sc_threshold", "0", "-flags", "+cgop",
        "-c:a", "aac", "-ar", "48000", "-ac", "2", "-b:a", audio_rate,
        "-f", "hls", "-hls_time", "2", "-hls_playlist_type", "vod",
        "-hls_segment_type", "fmp4", "-hls_fmp4_init_filename", "init.mp4",
        "-hls_flags", "independent_segments", "-hls_segment_filename", "part-%03d.mp4",
        "index.m3u8",
    ], cwd=folder, check=True)

def playlist_stats(playlist):
    sizes, durations = [], []
    for line in playlist.read_text(encoding="utf-8").splitlines():
        if line.startswith("#EXTINF:"):
            durations.append(float(line.split(":", 1)[1].split(",", 1)[0]))
        elif line and not line.startswith("#"):
            sizes.append((playlist.parent / line).stat().st_size)
    if not sizes or len(sizes) != len(durations):
        raise ValueError(f"Incomplete playlist: {playlist}")
    full_segments = [8 * size / duration for size, duration in zip(sizes, durations) if duration >= 1]
    average = math.ceil(8 * sum(sizes) / sum(durations))
    return math.ceil(max(full_segments or [average]) * 1.05), average

def avc_codec(init_segment):
    data = init_segment.read_bytes()
    offset = data.index(b"avcC") + 4
    if data[offset] != 1:
        raise ValueError(f"Invalid AVC configuration: {init_segment}")
    return "avc1." + data[offset + 1:offset + 4].hex()

def mp4_copy(playlist, destination):
    subprocess.run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-y",
        "-i", str(playlist), "-map", "0:v:0", "-map", "0:a:0",
        "-c", "copy", "-movflags", "+faststart", str(destination),
    ], check=True)

for project in ("ch32", "fpga"):
    stream = ASSETS / "streams" / project
    variants = ["#EXTM3U", "#EXT-X-VERSION:7", "#EXT-X-INDEPENDENT-SEGMENTS"]
    for name, width, height, *rates in LADDER:
        folder = stream / name
        encode_variant(ASSETS / f"{project}-demo.mp4", folder, width, height, *rates)
        playlist = folder / "index.m3u8"
        peak, average = playlist_stats(playlist)
        variants.extend([
            f'#EXT-X-STREAM-INF:BANDWIDTH={peak},AVERAGE-BANDWIDTH={average},RESOLUTION={width}x{height},FRAME-RATE=30.000,CODECS="{avc_codec(folder / "init.mp4")},mp4a.40.2"',
            f"{name}/index.m3u8",
        ])
    (stream / "index.m3u8").write_text("\n".join(variants) + "\n", encoding="utf-8")
    for name in ("360p", "720p"):
        mp4_copy(stream / name / "index.m3u8", ASSETS / f"{project}-demo-{name}.mp4")
