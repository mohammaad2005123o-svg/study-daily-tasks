#!/usr/bin/env python3
import os
import re
from decimal import Decimal

gradle_path = "android/app/build.gradle"
version = os.environ["APP_VERSION"]
version_code = int(Decimal(version) * 10)
text = open(gradle_path, encoding="utf-8").read()

text, count = re.subn(r'versionCode\\s+\\d+', f'versionCode {version_code}', text, count=1)
if count != 1:
    raise SystemExit("Could not find Android defaultConfig versionCode")
text, count = re.subn(r'versionName\\s+["\\'][^"\\']+["\\']', f'versionName "{version}"', text, count=1)
if count != 1:
    raise SystemExit("Could not find Android defaultConfig versionName")

if "signingConfigs {" not in text:
    marker = re.search(r'(?m)^\\s*buildTypes\\s*\\{', text)
    if not marker:
        raise SystemExit("Could not find Android buildTypes block")
    signing = """    signingConfigs {
        release {
            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias System.getenv("ANDROID_KEY_ALIAS")
            keyPassword System.getenv("ANDROID_KEY_PASSWORD")
        }
    }

"""
    text = text[:marker.start()] + signing + text[marker.start():]

release_block = re.search(r'(?m)^(\\s*)release\\s*\\{', text)
if not release_block:
    raise SystemExit("Could not find release build type")
start = release_block.end()
if "signingConfig signingConfigs.release" not in text[start:start+500]:
    indent = release_block.group(1) + "    "
    text = text[:start] + "\\n" + indent + "signingConfig signingConfigs.release" + text[start:]

open(gradle_path, "w", encoding="utf-8").write(text)
print(f"Configured signed Android release: versionName={version}, versionCode={version_code}")
