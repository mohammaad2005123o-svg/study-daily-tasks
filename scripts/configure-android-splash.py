#!/usr/bin/env python3
"""Align Android's native launch splash with the in-app animated splash."""
import re
from pathlib import Path

res = Path("android/app/src/main/res")
values = res / "values"
values.mkdir(parents=True, exist_ok=True)

colors = values / "colors.xml"
if colors.exists():
    xml = colors.read_text(encoding="utf-8")
else:
    xml = '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n</resources>\n'
color = '<color name="splashBackground">#030711</color>'
color_pattern = r"""<color\s+name=["']splashBackground["'][^>]*>.*?</color>"""
if re.search(color_pattern, xml, re.S):
    xml = re.sub(color_pattern, color, xml, count=1, flags=re.S)
else:
    xml = xml.replace('</resources>', f'    {color}\n</resources>')
colors.write_text(xml, encoding="utf-8")

styles = values / "styles.xml"
if not styles.exists():
    raise SystemExit("Capacitor Android styles.xml was not generated")
xml = styles.read_text(encoding="utf-8")
style_pattern = r"""(<style\s+name=["']AppTheme\.NoActionBarLaunch["'][^>]*>)(.*?)(</style>)"""
match = re.search(style_pattern, xml, re.S)
if not match:
    raise SystemExit("Could not find AppTheme.NoActionBarLaunch in styles.xml")
block = match.group(2)
items = {
    "android:windowSplashScreenBackground": "@color/splashBackground",
    "android:windowSplashScreenAnimatedIcon": "@mipmap/ic_launcher",
    "android:windowSplashScreenIconBackgroundColor": "#030711",
    "android:windowSplashScreenAnimationDuration": "1000",
}
for name, value in items.items():
    pattern = rf"""<item\s+name=["']{re.escape(name)}["'][^>]*>.*?</item>"""
    item = f'<item name="{name}">{value}</item>'
    if re.search(pattern, block, re.S):
        block = re.sub(pattern, item, block, count=1, flags=re.S)
    else:
        block += f'\n        {item}'
xml = xml[:match.start(2)] + block + xml[match.end(2):]
styles.write_text(xml, encoding="utf-8")

# The splash theme is followed by AppTheme when Android hands control to the
# WebView. Give both windows the same opaque background to prevent a white
# frame while Chromium creates and paints its first surface.
def update_style(style_name, style_items):
    global xml
    pattern = rf"""(<style\\s+name=["']{re.escape(style_name)}["'][^>]*>)(.*?)(</style>)"""
    found = re.search(pattern, xml, re.S)
    if not found:
        raise SystemExit(f"Could not find {style_name} in styles.xml")
    block = found.group(2)
    for name, value in style_items.items():
        item_pattern = rf"""<item\\s+name=["']{re.escape(name)}["'][^>]*>.*?</item>"""
        item = f'<item name="{name}">{value}</item>'
        if re.search(item_pattern, block, re.S):
            block = re.sub(item_pattern, item, block, count=1, flags=re.S)
        else:
            block += f'\\n        {item}'
    xml = xml[:found.start(2)] + block + xml[found.end(2):]

update_style("AppTheme", {
    "android:windowBackground": "@color/splashBackground",
    "android:statusBarColor": "@color/splashBackground",
    "android:navigationBarColor": "@color/splashBackground",
    "android:windowLightStatusBar": "false",
    "android:windowLightNavigationBar": "false",
})
update_style("AppTheme.NoActionBarLaunch", {
    "android:windowBackground": "@color/splashBackground",
})

styles.write_text(xml, encoding="utf-8")
print("Configured Android native splash background #030711 and centered launcher icon.")
