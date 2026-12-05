# Version correction build trigger: package 0.24.4 / Android code 1003244.
#!/usr/bin/env python3
"""Generate original, license-safe WAV cues for study_ByOrabi."""
import math
import os
import struct
import sys
import wave

OUT = sys.argv[1] if len(sys.argv) > 1 else "public/sounds"
os.makedirs(OUT, exist_ok=True)
RATE = 22050
CUES = {
    "ui_tap": (0.10, [(0.0, 0.075, 1320, 0.28), (0.0, 0.055, 1760, 0.10)]),
    "notification_signature": (2.10, [
        (0.00, 0.62, 698.46, 0.25), (0.34, 0.72, 880.00, 0.23),
        (0.82, 0.92, 1046.50, 0.22), (1.35, 0.68, 880.00, 0.15),
    ]),
    "task_complete": (2.45, [
        (0.00, 0.48, 784, 0.30), (0.18, 0.52, 988, 0.27),
        (0.38, 0.58, 1175, 0.25), (0.62, 1.05, 1568, 0.24),
        (0.92, 1.20, 1976, 0.16),
    ]),
    "reminder": (3.30, [
        (0.00, 0.72, 587, 0.25), (0.42, 0.78, 740, 0.24),
        (0.86, 0.95, 880, 0.22), (1.60, 0.80, 740, 0.16),
        (2.05, 0.95, 880, 0.15),
    ]),
    "focus_complete": (8.40, [
        (0.00, 1.10, 523.25, 0.22), (0.38, 1.15, 659.25, 0.21),
        (0.78, 1.25, 783.99, 0.20), (1.20, 1.55, 1046.50, 0.20),
        (2.00, 1.45, 1318.51, 0.17), (2.78, 1.55, 1567.98, 0.17),
        (3.55, 1.80, 1318.51, 0.16), (4.30, 1.85, 1046.50, 0.16),
        (5.10, 2.15, 783.99, 0.15), (5.85, 2.50, 1046.50, 0.14),
        (6.55, 2.65, 1318.51, 0.12),
    ]),
    "success_bright": (0.72, [(0.00, 0.28, 659.25, 0.24), (0.14, 0.34, 880.00, 0.22), (0.30, 0.42, 1174.66, 0.20)]),
    "success_marimba": (0.92, [(0.00, 0.35, 523.25, 0.26), (0.22, 0.38, 659.25, 0.23), (0.46, 0.44, 783.99, 0.20)]),
    "success_crystal": (0.95, [(0.00, 0.42, 783.99, 0.20), (0.20, 0.46, 987.77, 0.18), (0.42, 0.52, 1318.51, 0.17)]),
    "focus_bell": (1.25, [(0.00, 0.72, 523.25, 0.23), (0.30, 0.76, 659.25, 0.21), (0.62, 0.80, 783.99, 0.19)]),
    "focus_ascending": (1.05, [(0.00, 0.32, 440.00, 0.22), (0.22, 0.34, 554.37, 0.21), (0.44, 0.36, 659.25, 0.20), (0.66, 0.38, 880.00, 0.18)]),
    "focus_soft_bell": (1.30, [(0.00, 0.78, 392.00, 0.20), (0.34, 0.82, 493.88, 0.18), (0.68, 0.86, 587.33, 0.17)]),
    "reminder_soft_ping": (0.58, [(0.00, 0.52, 880.00, 0.20)]),
    "reminder_double_chime": (0.88, [(0.00, 0.42, 659.25, 0.22), (0.38, 0.48, 880.00, 0.20)]),
    "reminder_pulse": (0.90, [(0.00, 0.30, 440.00, 0.20), (0.28, 0.30, 659.25, 0.19), (0.56, 0.32, 440.00, 0.18)]),
}
for name, (duration, notes) in CUES.items():
    path = os.path.join(OUT, name + ".wav")
    with wave.open(path, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(RATE)
        frames = bytearray()
        for n in range(int(RATE * duration)):
            t = n / RATE
            sample = 0.0
            for start, length, freq, amp in notes:
                local = t - start
                if 0 <= local <= length:
                    attack = min(1.0, local / 0.025)
                    release = min(1.0, (length - local) / 0.30)
                    env = max(0.0, min(attack, release))
                    tone = (math.sin(2 * math.pi * freq * local)
                            + 0.22 * math.sin(2 * math.pi * freq * 2.01 * local)
                            + 0.08 * math.sin(2 * math.pi * freq * 3.97 * local))
                    sample += amp * env * tone / 1.30
            sample = math.tanh(sample * 1.35) * 0.72
            frames.extend(struct.pack("<h", int(sample * 32767)))
        wav.writeframes(frames)
    print(f"{path}: {duration:.2f}s")

# Compact-screen responsive workspace QA rebuild trigger.
