#!/usr/bin/env python3
"""Generate short original notification tones for the Android application."""
import math
import os
import struct
import sys
import wave

OUTPUT = sys.argv[1] if len(sys.argv) > 1 else "android/app/src/main/res/raw"
os.makedirs(OUTPUT, exist_ok=True)

PATTERNS = {
    "focus_complete": [(0.00, 660), (0.16, 880), (0.32, 1046)],
    "task_complete": [(0.00, 784), (0.12, 988), (0.24, 1175), (0.38, 1568)],
    "reminder": [(0.00, 523), (0.17, 659), (0.34, 784)],
}
RATE = 8000
DURATION = 0.55

for name, notes in PATTERNS.items():
    path = os.path.join(OUTPUT, name + ".wav")
    with wave.open(path, "wb") as audio:
        audio.setnchannels(1)
        audio.setsampwidth(1)
        audio.setframerate(RATE)
        frames = bytearray()
        for index in range(int(RATE * DURATION)):
            t = index / RATE
            frequency = notes[0][1]
            for start, candidate in notes:
                if t >= start:
                    frequency = candidate
            envelope = min(1.0, t * 20) * min(1.0, (DURATION - t) * 12)
            sample = int(127 + 70 * envelope * math.sin(2 * math.pi * frequency * t))
            frames.append(max(0, min(255, sample)))
        audio.writeframes(bytes(frames))
    print("Generated", path)
