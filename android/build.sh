#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
sdk=${SDK_DIR:-/tmp/sdk}
export PATH="$sdk/android-15:$PATH"
jar="$sdk/android-35/android.jar"
out=$(mktemp -d)
mkdir "$out/classes"
npm run build
java -jar "$sdk/ecj.jar" -proc:none -8 -bootclasspath "$jar:$sdk/android-15/core-lambda-stubs.jar" -d "$out/classes" android/Kasir.java
d8 --min-api 26 --lib "$jar" --output "$out" "$out"/classes/id/kopikita/kasirkafe/*.class
aapt package -f -M android/AndroidManifest.xml -S android/res -A dist -I "$jar" -F "$out/base.apk"
(cd "$out"; aapt add base.apk classes.dex)
zipalign -f 4 "$out/base.apk" "$out/aligned.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --out ../KopiKita.apk "$out/aligned.apk"
apksigner verify --verbose --print-certs ../KopiKita.apk
aapt dump badging ../KopiKita.apk | head -10
